import React, { useState, useEffect, useContext, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckSquare, Plus, Pencil, X, Save, Calendar, Clock, User as UserIcon, AlignLeft, Search } from 'lucide-react';
import { db } from '../services/db';
import { Reminder, Lead } from '../types';
import { Card, Button, Badge, cn, Input } from '../components/UI';
import { NotificationContext, AuthContext } from '../context';

export const Reminders = () => {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [view, setView] = useState<'Upcoming' | 'Overdue' | 'Today'>('Today');
  const { showNotification } = useContext(NotificationContext);
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === 'Admin';
  
  // Modal State (Used for both Add and Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [editingId, setEditingId] = useState<string | null>(null); // null means adding new
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formLeadId, setFormLeadId] = useState('');
  
  // Custom Searchable Dropdown State
  const [leadSearchQuery, setLeadSearchQuery] = useState('');
  const [isLeadDropdownOpen, setIsLeadDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const location = useLocation();

  const refresh = () => {
      db.getReminders().then(setReminders);
      db.getLeads().then(setLeads);
  };

  useEffect(() => { 
      refresh();
      if (location.state?.focusAdd) {
          openAddModal();
      }
  }, [location]);

  // Click outside to close lead dropdown
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
              setIsLeadDropdownOpen(false);
          }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggle = async (id: string) => {
    await db.toggleReminder(id);
    refresh();
  };

  const snooze = async (id: string, mins: number) => {
    await db.snoozeReminder(id, mins);
    refresh();
  }
  
  const openAddModal = () => {
      setEditingId(null);
      setFormTitle('');
      setFormDescription('');
      // Default to now
      const now = new Date();
      now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      setFormDate(now.toISOString().slice(0, 16));
      setFormLeadId('');
      setLeadSearchQuery('');
      setIsModalOpen(true);
  };

  const openEditModal = (r: Reminder) => {
      setEditingId(r.id);
      setFormTitle(r.title);
      setFormDescription(r.description || '');
      
      const d = new Date(r.dueDate);
      // Adjust for local input
      const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      setFormDate(localIso);
      
      // If it's linked to a lead
      const linkedLeadId = (r.type === 'Lead' && r.referenceId) ? r.referenceId : '';
      setFormLeadId(linkedLeadId);
      
      // Pre-fill search query with lead name
      if (linkedLeadId) {
          const l = leads.find(lead => lead.id === linkedLeadId);
          setLeadSearchQuery(l ? l.name : '');
      } else {
          setLeadSearchQuery('');
      }
      
      setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formTitle.trim() || !formDate) return;

      const dueDateIso = new Date(formDate).toISOString();

      try {
          if (editingId) {
              // Updating
              await db.updateReminder(editingId, {
                  title: formTitle,
                  description: formDescription,
                  dueDate: dueDateIso
              });
              showNotification('Reminder updated', 'success');
          } else {
              // Creating
              await db.addReminder({
                  title: formTitle,
                  description: formDescription,
                  dueDate: dueDateIso,
                  type: formLeadId ? 'Lead' : 'General',
                  referenceId: formLeadId || undefined
              });
              showNotification('Reminder added', 'success');
          }
          setIsModalOpen(false);
          refresh();
      } catch (err: any) {
          showNotification('Failed to save reminder', 'error');
      }
  };

  // Filtering Logic for Reminders List
  const bucketedReminders = reminders.filter(r => {
      if (r.isCompleted) return false;
      const d = new Date(r.dueDate);
      const todayStart = new Date(); todayStart.setHours(0,0,0,0);
      const tomorrowStart = new Date(); tomorrowStart.setDate(todayStart.getDate() + 1); tomorrowStart.setHours(0,0,0,0);

      if (view === 'Overdue') return d < todayStart;
      if (view === 'Today') return d >= todayStart && d < tomorrowStart;
      if (view === 'Upcoming') return d >= tomorrowStart;
      return false;
  });

  // Filter leads for the dropdown
  const filteredLeads = leads.filter(l => 
    l.name.toLowerCase().includes(leadSearchQuery.toLowerCase()) || 
    l.company.toLowerCase().includes(leadSearchQuery.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <h1 className="text-2xl font-bold dark:text-white">Reminders</h1>
            <p className="text-sm text-gray-500">Manage your tasks and follow-ups</p>
        </div>
        <div className="flex gap-2">
            <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
            {['Overdue', 'Today', 'Upcoming'].map(v => (
                <button 
                key={v}
                onClick={() => setView(v as any)}
                className={cn(
                    "px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                    view === v ? "bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white" : "text-gray-500 dark:text-gray-400"
                )}
                >
                {v}
                </button>
            ))}
            </div>
            <Button onClick={openAddModal} className="hidden sm:flex">
                <Plus size={18} /> Add
            </Button>
        </div>
      </div>
      
      {/* Mobile Add Button */}
      <div className="sm:hidden">
          <Button onClick={openAddModal} className="w-full">
                <Plus size={18} /> Add Reminder
          </Button>
      </div>

      <div className="space-y-3">
        {bucketedReminders.length === 0 && (
          <div className="text-center py-12 text-gray-500 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
            <CheckSquare size={48} className="mx-auto mb-3 opacity-20" />
            <p>No {view.toLowerCase()} reminders.</p>
          </div>
        )}
        {bucketedReminders.map(r => (
          <Card key={r.id} className={cn("p-4 transition-all hover:shadow-md", r.id.startsWith('lead_') ? "border-l-4 border-l-blue-500" : "")}>
            <div className="flex items-start gap-4">
                <button 
                  onClick={() => toggle(r.id)}
                  className="mt-1 w-6 h-6 rounded-full border-2 border-gray-300 dark:border-gray-600 hover:border-primary-500 flex items-center justify-center transition-colors shrink-0"
                  title="Mark Complete"
                >
                  {r.isCompleted && <div className="w-3 h-3 bg-primary-600 rounded-full" />}
                </button>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                          <p className={cn("font-medium dark:text-gray-200 truncate", r.isCompleted && "line-through text-gray-400")}>
                              {r.title}
                          </p>
                          {r.description && (
                              <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{r.description}</p>
                          )}
                          
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                             <Badge color={r.type === 'Lead' ? 'blue' : r.type === 'Project' ? 'purple' : 'gray'} className="text-[10px] py-0">{r.type}</Badge>
                             <span className={cn("text-xs flex items-center gap-1", new Date(r.dueDate) < new Date() ? "text-red-500 font-bold" : "text-gray-400")}>
                               <Clock size={10} />
                               {new Date(r.dueDate).toLocaleDateString()} {new Date(r.dueDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                             </span>
                             {r.type === 'Lead' && r.referenceId && (
                                 <span className="text-[10px] text-blue-500 bg-blue-50 dark:bg-blue-900/20 px-1.5 py-0.5 rounded flex items-center gap-1">
                                     <UserIcon size={10} /> Linked Lead
                                 </span>
                             )}
                          </div>
                      </div>
                      
                      {isAdmin && (
                          <button 
                            onClick={() => openEditModal(r)} 
                            className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors shrink-0"
                            title="Edit Reminder"
                          >
                              <Pencil size={16} />
                          </button>
                      )}
                  </div>
                </div>
            </div>
            
            <div className="flex gap-2 mt-3 pl-10">
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => snooze(r.id, 60)}>+1h</Button>
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => snooze(r.id, 1440)}>+1d</Button>
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => snooze(r.id, 10080)}>+1w</Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <Card className="w-full max-w-md p-6 relative animate-in zoom-in-95 duration-200 overflow-visible">
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-bold dark:text-white">{editingId ? 'Edit Reminder' : 'New Reminder'}</h3>
                      <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
                  </div>
                  
                  <form onSubmit={handleSave} className="space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Title <span className="text-red-500">*</span></label>
                          <Input 
                              value={formTitle} 
                              onChange={e => setFormTitle(e.target.value)}
                              disabled={!!(editingId && editingId.startsWith('lead_'))} // Lock title for auto-generated lead reminders
                              placeholder="e.g. Call Client"
                              required
                          />
                          {editingId && editingId.startsWith('lead_') && <p className="text-[10px] text-gray-400 mt-1">Title is managed by Lead settings.</p>}
                      </div>

                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Description</label>
                          <textarea 
                              className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
                              rows={3}
                              value={formDescription}
                              onChange={e => setFormDescription(e.target.value)}
                              placeholder="Add details..."
                          />
                      </div>

                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Date & Time <span className="text-red-500">*</span></label>
                          <Input 
                              type="datetime-local" 
                              value={formDate} 
                              onChange={e => setFormDate(e.target.value)}
                              required
                          />
                      </div>

                      {/* Searchable Lead Dropdown */}
                      {(!editingId || !editingId.startsWith('lead_')) && (
                          <div className="relative" ref={dropdownRef}>
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Link to Lead (Optional)</label>
                              <div className="relative">
                                  <UserIcon size={16} className="absolute left-3 top-2.5 text-gray-400 pointer-events-none z-10" />
                                  <Input
                                      value={leadSearchQuery}
                                      onChange={(e) => {
                                          setLeadSearchQuery(e.target.value);
                                          setIsLeadDropdownOpen(true);
                                          if (e.target.value === '') setFormLeadId(''); // Clear selection on manual clear
                                      }}
                                      onFocus={() => setIsLeadDropdownOpen(true)}
                                      placeholder="Search lead..."
                                      className="pl-9"
                                  />
                                  {isLeadDropdownOpen && (
                                      <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                                           <div 
                                              className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm text-gray-500 italic border-b border-gray-100 dark:border-gray-700"
                                              onClick={() => {
                                                  setFormLeadId('');
                                                  setLeadSearchQuery('');
                                                  setIsLeadDropdownOpen(false);
                                              }}
                                           >
                                              No Lead Linked
                                           </div>
                                           {filteredLeads.length > 0 ? (
                                               filteredLeads.map(lead => (
                                                  <div
                                                      key={lead.id}
                                                      className="px-4 py-2 hover:bg-purple-50 dark:hover:bg-gray-700 cursor-pointer text-sm border-b border-gray-50 dark:border-gray-700/50 last:border-none"
                                                      onClick={() => {
                                                          setFormLeadId(lead.id);
                                                          setLeadSearchQuery(lead.name);
                                                          setIsLeadDropdownOpen(false);
                                                      }}
                                                  >
                                                      <div className="font-medium dark:text-gray-200">{lead.name}</div>
                                                      {lead.company && <div className="text-xs text-gray-500 truncate">{lead.company}</div>}
                                                  </div>
                                               ))
                                           ) : (
                                               <div className="px-4 py-3 text-sm text-gray-400 text-center">No leads found</div>
                                           )}
                                      </div>
                                  )}
                              </div>
                          </div>
                      )}

                      <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-700">
                          <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                          <Button type="submit">
                              <Save size={16} /> {editingId ? 'Update' : 'Save Reminder'}
                          </Button>
                      </div>
                  </form>
              </Card>
          </div>
      )}
    </div>
  );
};
