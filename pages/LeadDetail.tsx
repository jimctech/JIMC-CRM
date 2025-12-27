import React, { useState, useEffect, useContext } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { 
    ChevronRight, Pencil, Mail, Phone, User as UserIcon, Send, MessageSquare, 
    MapPin, Globe, Calendar, Briefcase, Building2, Clock, Trash2, 
    Flag, Hash, AlertCircle, ChevronDown, Layers, Check, PenTool
} from 'lucide-react';
import { db } from '../services/db';
import { Lead, LeadStatus, User, Note, Corporate } from '../types';
import { Card, Button, Input, cn, Badge } from '../components/UI';
import { AuthContext, NotificationContext } from '../context';

export const LeadDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);
  
  const [lead, setLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [corporate, setCorporate] = useState<Corporate | undefined>(undefined);
  const [isSending, setIsSending] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);

  // Mention System State
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);

  // Define colorful styles for each status
  const STATUS_CONFIG: Record<string, { bg: string, text: string, border: string, dot: string }> = {
    'New': { 
        bg: 'bg-purple-50 dark:bg-purple-900/20', 
        text: 'text-purple-700 dark:text-purple-300', 
        border: 'border-purple-200 dark:border-purple-800',
        dot: 'bg-purple-600'
    },
    'Contacted': { 
        bg: 'bg-blue-50 dark:bg-blue-900/20', 
        text: 'text-blue-700 dark:text-blue-300', 
        border: 'border-blue-200 dark:border-blue-800',
        dot: 'bg-blue-600'
    },
    'Follow-up': { 
        bg: 'bg-cyan-50 dark:bg-cyan-900/20', 
        text: 'text-cyan-700 dark:text-cyan-300', 
        border: 'border-cyan-200 dark:border-cyan-800',
        dot: 'bg-cyan-600'
    },
    'Proposal Sent': { 
        bg: 'bg-amber-50 dark:bg-amber-900/20', 
        text: 'text-amber-700 dark:text-amber-300', 
        border: 'border-amber-200 dark:border-amber-800',
        dot: 'bg-amber-600'
    },
    'Confirmed': { 
        bg: 'bg-emerald-50 dark:bg-emerald-900/20', 
        text: 'text-emerald-700 dark:text-emerald-300', 
        border: 'border-emerald-200 dark:border-emerald-800',
        dot: 'bg-emerald-600'
    },
    'Lost': { 
        bg: 'bg-red-50 dark:bg-red-900/20', 
        text: 'text-red-700 dark:text-red-300', 
        border: 'border-red-200 dark:border-red-800',
        dot: 'bg-red-600'
    },
  };

  useEffect(() => {
    if (id) {
      db.getLead(id).then(l => {
          setLead(l || null);
          if (l?.corporateId) {
              db.getCorporate(l.corporateId).then(setCorporate);
          }
      });
      db.getLeadNotes(id).then(setNotes);
      db.getUsers().then(setUsers);
    }
  }, [id]);

  const handleStatusChange = async (s: string) => {
    if (lead) {
      const newStatus = s as LeadStatus;
      const updated = { ...lead, status: newStatus };
      setLead(updated); // Optimistic update
      await db.updateLead(updated);
      showNotification(`Status updated to ${newStatus}`, 'success');
    }
  };
  
  const handleDelete = async () => {
      if (!lead) return;
      if (confirm('Are you sure you want to delete this lead?')) {
          await db.deleteLead(lead.id);
          showNotification('Lead deleted successfully', 'success');
          navigate('/leads');
      }
  };

  const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      setNewNote(val);
      
      const cursor = e.target.selectionStart;
      const textBeforeCursor = val.slice(0, cursor);
      const lastAt = textBeforeCursor.lastIndexOf('@');
      
      // Check if valid mention context (start of line or preceded by space)
      const isValidStart = lastAt === 0 || /\s/.test(textBeforeCursor[lastAt - 1]);
      
      // Check if there are no spaces between @ and cursor (simple mention logic)
      const textAfterAt = textBeforeCursor.slice(lastAt + 1);
      const hasSpace = /\s/.test(textAfterAt);

      if (lastAt !== -1 && isValidStart && !hasSpace) {
          setMentionQuery(textAfterAt);
      } else {
          setMentionQuery(null);
      }
  };

  const handleMentionSelect = (userName: string) => {
      const textarea = document.getElementById('chat-textarea') as HTMLTextAreaElement;
      if (!textarea) return;
      
      const cursor = textarea.selectionStart;
      const text = newNote;
      const textBeforeCursor = text.slice(0, cursor);
      const lastAt = textBeforeCursor.lastIndexOf('@');
      
      const prefix = text.slice(0, lastAt);
      const suffix = text.slice(cursor);
      // Compact name to match regex (remove spaces)
      const safeName = userName.replace(/\s/g, ''); 
      
      const newValue = `${prefix}@${safeName} ${suffix}`;
      setNewNote(newValue);
      setMentionQuery(null);
      
      // Re-focus and set cursor position
      setTimeout(() => {
          textarea.focus();
          const newCursorPos = prefix.length + safeName.length + 2; // +2 for @ and space
          textarea.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
  };

  const handleSendMessage = async () => {
    if (!newNote.trim() || !lead || isSending) return;
    setIsSending(true);

    try {
      // 1. Add Note/Message
      const note = await db.addNote({ 
        leadId: lead.id, 
        content: newNote, 
        authorId: user?.id || 'unknown' 
      });
      setNotes([note, ...notes]);

      // 2. Handle Tagging Notifications (@User)
      const mentions = newNote.match(/@(\w+)/g);
      if (mentions) {
          for (const m of mentions) {
              const username = m.substring(1); // remove @
              // Find user (simple loose matching)
              const targetUser = users.find(u => 
                  u.name.toLowerCase().includes(username.toLowerCase()) || 
                  u.name.replace(/\s/g, '').toLowerCase().includes(username.toLowerCase())
              );
              
              if (targetUser) {
                  // A. Create Dashboard Notification (Legacy - Dashboard widget)
                  await db.addReminder({
                      title: `🔴 Mentioned by ${user?.name || 'someone'} in ${lead.name}`,
                      dueDate: new Date().toISOString(), // Due now
                      type: 'Lead',
                      referenceId: lead.id
                  });

                  // B. Create System Notification (Bell Icon)
                  await db.addNotification({
                      userId: targetUser.id,
                      type: 'Message',
                      title: 'You were mentioned',
                      message: `${user?.name} tagged you in a note on lead "${lead.name}"`,
                      link: `/leads/${lead.id}`
                  });
                  
                  // For feedback in UI
                  showNotification(`Notification sent to ${targetUser.name}`, 'info');
              }
          }
      }

      setNewNote('');
      setMentionQuery(null);
    } catch (e) {
      console.error(e);
      showNotification('Failed to add note', 'error');
    } finally {
      setIsSending(false);
    }
  };

  // Filter users based on query
  const filteredUsers = mentionQuery !== null 
      ? users.filter(u => u.name.toLowerCase().includes(mentionQuery.toLowerCase()) || u.name.replace(/\s/g,'').toLowerCase().includes(mentionQuery.toLowerCase()))
      : [];

  if (!lead) return <div className="p-8 text-center text-gray-500">Loading lead details...</div>;

  const creatorName = users.find(u => u.id === lead.ownerId)?.name || 'Unknown User';
  const isAdmin = user?.role === 'Admin';
  
  const DetailItem = ({ 
    icon: Icon, 
    label, 
    value, 
    href, 
    variant = "gray" 
  }: any) => {
    
    // Increased intensity (100 instead of 50) for "different color" look
    const variants: Record<string, { card: string, iconBg: string, iconText: string }> = {
        blue: { 
            card: 'bg-blue-100 dark:bg-blue-900/40 border-blue-200 dark:border-blue-700', 
            iconBg: 'bg-white dark:bg-blue-800', 
            iconText: 'text-blue-600 dark:text-blue-300' 
        },
        green: { 
            card: 'bg-green-100 dark:bg-green-900/40 border-green-200 dark:border-green-700', 
            iconBg: 'bg-white dark:bg-green-800', 
            iconText: 'text-green-600 dark:text-green-300' 
        },
        purple: { 
            card: 'bg-purple-100 dark:bg-purple-900/40 border-purple-200 dark:border-purple-700', 
            iconBg: 'bg-white dark:bg-purple-800', 
            iconText: 'text-purple-600 dark:text-purple-300' 
        },
        amber: { 
            card: 'bg-amber-100 dark:bg-amber-900/40 border-amber-200 dark:border-amber-700', 
            iconBg: 'bg-white dark:bg-amber-800', 
            iconText: 'text-amber-600 dark:text-amber-300' 
        },
        red: { 
            card: 'bg-red-100 dark:bg-red-900/40 border-red-200 dark:border-red-700', 
            iconBg: 'bg-white dark:bg-red-800', 
            iconText: 'text-red-600 dark:text-red-300' 
        },
        cyan: { 
            card: 'bg-cyan-100 dark:bg-cyan-900/40 border-cyan-200 dark:border-cyan-700', 
            iconBg: 'bg-white dark:bg-cyan-800', 
            iconText: 'text-cyan-600 dark:text-cyan-300' 
        },
        pink: { 
            card: 'bg-pink-100 dark:bg-pink-900/40 border-pink-200 dark:border-pink-700', 
            iconBg: 'bg-white dark:bg-pink-800', 
            iconText: 'text-pink-600 dark:text-pink-300' 
        },
        gray: { 
            card: 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700', 
            iconBg: 'bg-white dark:bg-gray-700', 
            iconText: 'text-gray-600 dark:text-gray-400' 
        },
    };

    const theme = variants[variant] || variants.gray;

    return (
      <div className={cn("flex items-center gap-4 p-4 rounded-2xl border transition-all hover:shadow-md", theme.card)}>
          <div className={cn("w-12 h-12 rounded-xl shrink-0 flex items-center justify-center shadow-sm", theme.iconBg, theme.iconText)}>
              <Icon size={20} strokeWidth={2.5} />
          </div>
          <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold opacity-70 uppercase tracking-wider mb-0.5 text-gray-900 dark:text-gray-200">{label}</p>
              {href ? (
                  <a href={href} className="text-sm font-bold text-gray-900 dark:text-white hover:underline truncate block">{value || '-'}</a>
              ) : (
                  <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{value || '-'}</p>
              )}
          </div>
      </div>
    );
  };

  const currentStatusStyle = STATUS_CONFIG[lead.status] || { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200', dot: 'bg-gray-500' };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/leads" className="hover:text-primary-600">Leads</Link>
        <ChevronRight size={14} />
        <span>{lead.name}</span>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        
        {/* LEFT COLUMN: MAIN CARD (Consolidated Info) */}
        <div className="lg:col-span-2 space-y-6">
           <Card className="p-0 overflow-hidden border-t-4 border-t-primary-600">
             <div className="p-6 md:p-8">
                
                {/* Header Row: Name & Actions */}
                <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-8">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3 mb-2">
                        <h1 className="text-3xl font-bold dark:text-white break-words">{lead.name}</h1>
                        <Badge color={lead.leadType === 'Corporate' ? 'blue' : 'gray'}>{lead.leadType || 'Individual'}</Badge>
                    </div>
                    
                    {/* Display Objective instead of Company */}
                    {lead.leadObjective ? (
                        <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-medium text-lg">
                            <PenTool size={20} />
                            <span>{lead.leadObjective}</span>
                            {lead.leadObjectiveDetails && (
                                <span className="text-gray-500 dark:text-gray-500 text-sm font-normal">
                                    - {lead.leadObjectiveDetails}
                                </span>
                            )}
                        </div>
                    ) : (
                         /* Fallback for legacy leads without objective */
                         lead.company && (
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 font-medium text-lg">
                                <Briefcase size={20} />
                                <span>{lead.company}</span>
                            </div>
                         )
                    )}

                    {lead.leadType === 'Corporate' && corporate && (
                        <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 text-sm mt-1">
                            <Building2 size={14} />
                            <span>{corporate.name}</span>
                        </div>
                    )}
                  </div>
                  
                  <div className="flex gap-2 w-full md:w-auto">
                    {isAdmin && (
                        <Button variant="danger" size="sm" onClick={handleDelete} title="Delete Lead">
                            <Trash2 size={16} />
                        </Button>
                    )}
                    <Button 
                        className="bg-amber-500 hover:bg-amber-600 text-white" 
                        size="sm"
                        onClick={() => navigate(`/leads/${lead.id}/edit`)}
                    >
                        <Pencil size={16} className="mr-2"/> Edit
                    </Button>
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white" size="sm" onClick={() => window.location.href = `mailto:${lead.email}`}>
                        <Mail size={16} className="mr-2"/> Email
                    </Button>
                    <Button className="bg-green-600 hover:bg-green-700 text-white" size="sm" onClick={() => window.location.href = `tel:${lead.phone}`}>
                        <Phone size={16} className="mr-2"/> Call
                    </Button>
                  </div>
                </div>

                {/* Toolbar: Status & Value */}
                <div className="bg-gray-50 dark:bg-gray-900/40 rounded-xl p-4 md:p-6 mb-8 border border-gray-100 dark:border-gray-700 flex flex-col md:flex-row gap-6 md:items-center">
                    <div className="flex-1">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Lead Status</label>
                        
                        {/* Custom Colorful Dropdown */}
                        <div className="relative">
                             {/* Backdrop for closing */}
                             {isStatusOpen && (
                                 <div className="fixed inset-0 z-30" onClick={() => setIsStatusOpen(false)}></div>
                             )}
                             
                             <button 
                                onClick={() => setIsStatusOpen(!isStatusOpen)}
                                className={cn(
                                    "relative z-30 w-full flex items-center justify-between px-4 py-2.5 rounded-lg border transition-all shadow-sm active:scale-[0.98]",
                                    currentStatusStyle.bg,
                                    currentStatusStyle.border,
                                    currentStatusStyle.text
                                )}
                             >
                                <div className="flex items-center gap-2">
                                     <span className={cn("w-2.5 h-2.5 rounded-full shadow-sm", currentStatusStyle.dot)}></span>
                                     <span className="font-bold text-sm">{lead.status}</span>
                                </div>
                                <ChevronDown size={16} className="opacity-70" />
                             </button>

                             {isStatusOpen && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 z-40 overflow-hidden py-1.5 animate-in fade-in zoom-in-95 duration-200">
                                    {Object.keys(STATUS_CONFIG).map((status) => {
                                        const style = STATUS_CONFIG[status];
                                        const isSelected = lead.status === status;
                                        return (
                                            <button
                                                key={status}
                                                onClick={() => {
                                                    handleStatusChange(status);
                                                    setIsStatusOpen(false);
                                                }}
                                                className={cn(
                                                    "w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors",
                                                    isSelected ? "bg-gray-50 dark:bg-gray-700/50" : "hover:bg-gray-50 dark:hover:bg-gray-700/30"
                                                )}
                                            >
                                                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center border", style.bg, style.border)}>
                                                    <div className={cn("w-2.5 h-2.5 rounded-full", style.dot)}></div>
                                                </div>
                                                <span className={cn("text-sm font-bold", isSelected ? "text-gray-900 dark:text-white" : "text-gray-600 dark:text-gray-400")}>
                                                    {status}
                                                </span>
                                                {isSelected && <Check size={16} className="ml-auto text-primary-600" />}
                                            </button>
                                        )
                                    })}
                                </div>
                             )}
                        </div>
                    </div>
                    
                    <div className="w-px bg-gray-200 dark:bg-gray-700 hidden md:block self-stretch"></div>
                    
                    <div className="flex-1">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Potential Value</label>
                        <div className="text-2xl font-mono font-bold text-green-600 dark:text-green-400 tracking-tight">
                            <span className="text-lg text-gray-400 mr-1">OMR</span>
                            {lead.value.toLocaleString()}
                        </div>
                    </div>

                    <div className="w-px bg-gray-200 dark:bg-gray-700 hidden md:block self-stretch"></div>

                    <div className="flex-1">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Created By</label>
                        <div className="flex items-center gap-2">
                             <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold shadow-sm">
                                 {creatorName.charAt(0)}
                             </div>
                             <span className="font-medium dark:text-gray-200">{creatorName}</span>
                        </div>
                    </div>
                </div>

                {/* Consolidated Details Grid */}
                <div className="mt-8 pt-8 border-t border-gray-100 dark:border-gray-800">
                    <h3 className="font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                        <Layers size={20} className="text-gray-400" />
                        Full Details
                    </h3>
                    
                    {/* Removed bg-slate-50 wrapper to make colorful cards pop on white */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        <DetailItem icon={Mail} label="Email Address" value={lead.email} href={`mailto:${lead.email}`} variant="blue" />
                        <DetailItem icon={Phone} label="Phone Number" value={lead.phone} href={`tel:${lead.phone}`} variant="green" />
                        <DetailItem icon={MapPin} label="Location" value={lead.location} variant="purple" />
                        
                        <DetailItem icon={Globe} label="Source" value={lead.source} variant="cyan" />
                        <DetailItem 
                            icon={Flag} 
                            label="Priority" 
                            value={lead.priority} 
                            variant={lead.priority === 'High' ? 'red' : lead.priority === 'Medium' ? 'amber' : 'green'} 
                        />
                        <DetailItem icon={Calendar} label="Created Date" value={new Date(lead.createdAt).toLocaleDateString()} variant="gray" />
                        
                        {lead.nextFollowUp && (
                            <DetailItem 
                                icon={Clock} 
                                label="Next Follow Up" 
                                value={new Date(lead.nextFollowUp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} 
                                variant="amber"
                            />
                        )}

                        {lead.status === 'Lost' && (
                            <DetailItem 
                                icon={AlertCircle} 
                                label="Lost Reason" 
                                value={lead.lostReason} 
                                variant="red"
                            />
                        )}
                    </div>
                </div>
             </div>
           </Card>
        </div>

        {/* RIGHT COLUMN: CHAT WINDOW */}
        <div className="lg:col-span-1">
           <Card className="flex flex-col h-[600px] p-0 shadow-lg border-t-4 border-t-purple-500">
              {/* Chat Header */}
              <div className="p-4 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center shrink-0">
                 <div>
                    <h3 className="font-bold flex items-center gap-2 dark:text-white">
                      <MessageSquare size={18} className="text-purple-500" />
                      Team Chat
                    </h3>
                    <p className="text-xs text-gray-500">Discuss this lead with your team</p>
                 </div>
                 <Badge color="gray" className="rounded-full px-2">{notes.length}</Badge>
              </div>
              
              {/* Messages Area */}
              <div className="flex-1 p-4 space-y-4 overflow-y-auto bg-gray-50/50 dark:bg-gray-900/50 scroll-smooth">
                {notes.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 text-center space-y-2 opacity-60">
                    <MessageSquare size={48} />
                    <p className="text-sm">No messages yet.<br/>Start the conversation!</p>
                  </div>
                )}
                
                {notes.map(note => {
                    const author = users.find(u => u.id === note.authorId);
                    const isMe = user?.id === note.authorId;
                    return (
                      <div key={note.id} className={cn("flex gap-2 max-w-[90%]", isMe ? "ml-auto flex-row-reverse" : "")}>
                        <div className="w-8 h-8 rounded-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 flex-shrink-0 overflow-hidden shadow-sm mt-1">
                             {author?.avatarUrl ? (
                                 <img src={author.avatarUrl} alt="" className="w-full h-full object-cover" />
                             ) : (
                                 <div className="w-full h-full flex items-center justify-center text-xs font-bold text-gray-500">
                                     {author?.name?.charAt(0) || '?'}
                                 </div>
                             )}
                        </div>
                        <div className={cn(
                          "rounded-2xl p-3 text-sm shadow-sm relative group",
                          isMe 
                            ? "bg-purple-600 text-white rounded-tr-none" 
                            : "bg-white dark:bg-gray-800 dark:text-gray-200 border border-gray-100 dark:border-gray-700 rounded-tl-none"
                        )}>
                          <p className="whitespace-pre-wrap leading-relaxed">{note.content}</p>
                          <div className={cn(
                              "text-[10px] mt-1 opacity-70 flex items-center gap-1",
                              isMe ? "text-purple-100 justify-end" : "text-gray-400"
                          )}>
                             <span className="font-semibold">{isMe ? 'You' : author?.name}</span>
                             <span>•</span>
                             <span>{new Date(note.createdAt).toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' })}</span>
                          </div>
                        </div>
                      </div>
                    )
                })}
              </div>

              {/* Chat Input */}
              <div className="p-3 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 shrink-0">
                <div className="relative flex items-end gap-2">
                  <div className="relative flex-1">
                      {/* Mentions Dropdown */}
                      {mentionQuery !== null && filteredUsers.length > 0 && (
                          <div className="absolute bottom-full left-0 mb-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2">
                              <div className="p-2 text-xs font-bold text-gray-400 uppercase bg-gray-50 dark:bg-gray-900/50">Suggested Team Members</div>
                              {filteredUsers.map(u => (
                                  <button
                                      key={u.id}
                                      className="w-full flex items-center gap-2 p-2 hover:bg-purple-50 dark:hover:bg-purple-900/20 text-left transition-colors"
                                      onMouseDown={(e) => {
                                          e.preventDefault();
                                          handleMentionSelect(u.name);
                                      }}
                                  >
                                      <div className="w-6 h-6 rounded-full overflow-hidden bg-gray-200">
                                          <img src={u.avatarUrl} className="w-full h-full object-cover" alt="" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                          <div className="text-sm font-medium dark:text-gray-200 truncate">{u.name}</div>
                                          <div className="text-xs text-gray-400 truncate">@{u.name.replace(/\s/g,'')}</div>
                                      </div>
                                  </button>
                              ))}
                          </div>
                      )}
                      
                      <textarea 
                        id="chat-textarea"
                        value={newNote}
                        onChange={handleNoteChange}
                        placeholder="Type a message... (@ to mention)"
                        className="w-full pl-3 pr-10 py-3 bg-gray-100 dark:bg-gray-900 border-0 rounded-xl text-sm dark:text-white focus:ring-2 focus:ring-purple-500 resize-none min-h-[44px] max-h-32"
                        rows={1}
                        style={{ height: 'auto', minHeight: '44px' }}
                        onKeyDown={e => {
                            if(e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                            }
                        }}
                      />
                  </div>
                  <button 
                    onClick={handleSendMessage}
                    disabled={!newNote.trim() || isSending}
                    className="p-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:hover:bg-purple-600 transition-all shadow-md hover:shadow-lg active:scale-95"
                  >
                    <Send size={18} />
                  </button>
                </div>
                <p className="text-[10px] text-gray-400 mt-2 text-center">
                   <strong>Tip:</strong> Mention team members with <span className="text-purple-500 font-mono bg-purple-50 dark:bg-purple-900/20 px-1 rounded">@Name</span>
                </p>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
};