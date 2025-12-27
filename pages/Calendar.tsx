
import React, { useState, useEffect, useContext, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { db } from '../services/db';
import { Card, Button, Badge, cn, Input } from '../components/UI';
import { 
  Calendar as CalendarIcon, Clock, ArrowRight, 
  ChevronLeft, ChevronRight, Plus, Search, User as UserIcon, X, Save, List, Grid3X3, RefreshCw, Briefcase
} from 'lucide-react';
import { NotificationContext, AuthContext } from '../context';
import { Lead } from '../types';

const EventItem: React.FC<{ e: any }> = ({ e }) => (
    <div className="flex gap-3 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-all group h-full">
      <div className={cn(
          "w-1.5 rounded-full self-stretch",
          e.cat === 'Deadline' ? "bg-amber-500" : "bg-pink-500"
      )}/>
      <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-1">
            <h4 className={cn("text-sm font-bold truncate dark:text-white", e.isCompleted && "line-through text-gray-400")}>
                {e.title}
            </h4>
            <Badge color={e.cat === 'Deadline' ? 'yellow' : e.type === 'Lead' ? 'blue' : 'gray'} className="text-[9px] px-1.5 py-0">
                {e.cat === 'Deadline' ? 'Project' : e.type || 'Event'}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <div className="flex items-center gap-1 text-xs text-gray-500">
                  <CalendarIcon size={12} className="text-gray-400" />
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                      {new Date(e.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Clock size={12} className="text-gray-400" />
                  <span>{new Date(e.date).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
              </div>
          </div>
          {e.description && <p className="text-xs text-gray-400 mt-2 line-clamp-1">{e.description}</p>}
      </div>
  </div>
);

export const Calendar = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<'Month' | 'Upcoming'>('Upcoming');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Quick Add State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [newDescription, setNewDescription] = useState('');
  const [linkedLeadId, setLinkedLeadId] = useState('');
  const [leadSearch, setLeadSearch] = useState('');
  const [showLeadResults, setShowLeadResults] = useState(false);
  const leadDropdownRef = useRef<HTMLDivElement>(null);
  
  const { user } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);
  const location = useLocation();

  useEffect(() => {
    loadEvents();
    db.getLeads().then(setLeads);
    
    const handleClickOutside = (e: MouseEvent) => {
        if (leadDropdownRef.current && !leadDropdownRef.current.contains(e.target as Node)) {
            setShowLeadResults(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [location]);

  const loadEvents = async () => {
      try {
        const [rems, projs] = await Promise.all([db.getReminders(), db.getProjects()]);
        const remEvents = rems.map(r => ({ ...r, date: new Date(r.dueDate), cat: 'Reminder' }));
        const projEvents = projs.map(p => ({ 
            id: p.id, title: `Deadline: ${p.name}`, date: new Date(p.deadline), cat: 'Deadline', description: p.description
        }));
        setEvents([...remEvents, ...projEvents].sort((a,b) => a.date.getTime() - b.date.getTime()));
      } catch (err) {
        console.error("Failed to load events:", err);
      }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newTitle.trim()) return;
      if (!user) {
          showNotification('You must be logged in to add events.', 'error');
          return;
      }

      setIsSubmitting(true);
      try {
          const year = selectedDate.getFullYear();
          const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
          const day = String(selectedDate.getDate()).padStart(2, '0');
          const dateTime = new Date(`${year}-${month}-${day}T${newTime}`);

          await db.addReminder({
              title: newTitle,
              description: newDescription,
              dueDate: dateTime.toISOString(),
              type: linkedLeadId ? 'Lead' : 'General',
              referenceId: linkedLeadId || undefined,
              ownerId: user.id
          });

          showNotification('Reminder added successfully', 'success');
          resetModal();
          await loadEvents();
      } catch (err: any) {
          const errorMessage = typeof err === 'string' ? err : err?.message || 'Failed to save event.';
          showNotification(errorMessage, 'error');
      } finally {
          setIsSubmitting(false);
      }
  };

  const resetModal = () => {
      setNewTitle('');
      setNewDescription('');
      setNewTime('09:00');
      setLinkedLeadId('');
      setLeadSearch('');
      setIsModalOpen(false);
  };

  const days = ((date) => {
    const year = date.getFullYear(), month = date.getMonth();
    const first = new Date(year, month, 1), last = new Date(year, month + 1, 0), d = [];
    for (let i = 0; i < first.getDay(); i++) d.push(null);
    for (let i = 1; i <= last.getDate(); i++) d.push(new Date(year, month, i));
    return d;
  })(currentDate);

  const getEventsForDay = (date: Date) => events.filter(e => e.date.toDateString() === date.toDateString());

  const getUpcomingAgenda = () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const upcoming = events.filter(e => e.date >= today);
      const grouped: Record<string, any[]> = {};
      
      upcoming.forEach(e => {
          const dateStr = e.date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
          if (!grouped[dateStr]) grouped[dateStr] = [];
          grouped[dateStr].push(e);
      });
      
      return grouped;
  };

  const filteredLeads = leads.filter(l => 
    l.name.toLowerCase().includes(leadSearch.toLowerCase()) || 
    (l.company && l.company.toLowerCase().includes(leadSearch.toLowerCase()))
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-center sm:text-left">
             <h1 className="text-2xl font-bold dark:text-white">Calendar</h1>
             <p className="text-gray-500 text-sm">Organize your schedule</p>
          </div>
          <div className="flex gap-2">
            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                <button 
                    onClick={() => setViewMode('Month')} 
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all", 
                        viewMode === 'Month' ? "bg-white shadow text-violet-600" : "text-gray-400"
                    )}
                >
                    <Grid3X3 size={16} /> <span className="hidden sm:inline">Month</span>
                </button>
                <button 
                    onClick={() => setViewMode('Upcoming')} 
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all", 
                        viewMode === 'Upcoming' ? "bg-white shadow text-violet-600" : "text-gray-400"
                    )}
                >
                    <List size={16} /> <span className="hidden sm:inline">Upcoming</span>
                </button>
            </div>
          </div>
      </div>

      {viewMode === 'Upcoming' ? (
          <div className="space-y-12 max-w-4xl mx-auto py-4">
              {/* Header Banner */}
              <div className="bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-[2rem] p-8 md:p-12 text-white shadow-2xl shadow-violet-500/20 relative overflow-hidden">
                  <div className="relative z-10">
                      <h2 className="text-3xl md:text-4xl font-black mb-2 tracking-tight">Upcoming Agenda</h2>
                      <p className="text-violet-100 font-medium">Your schedule for the upcoming days.</p>
                  </div>
                  <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
                  <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-40 h-40 bg-fuchsia-400/20 rounded-full blur-2xl" />
              </div>

              {/* Timeline List */}
              <div className="relative ml-4 md:ml-8 border-l-2 border-gray-100 dark:border-gray-800 space-y-10 pl-6 md:pl-12">
                  {Object.entries(getUpcomingAgenda()).length === 0 ? (
                      <div className="py-20 text-center">
                          <p className="text-gray-400 font-medium">No upcoming events scheduled.</p>
                          <Button variant="ghost" onClick={() => setIsModalOpen(true)} className="mt-4">
                              <Plus size={16} className="mr-2" /> Add your first event
                          </Button>
                      </div>
                  ) : (
                      Object.entries(getUpcomingAgenda()).map(([dateStr, dayEvents]) => (
                          <div key={dateStr} className="relative">
                              {/* Day Circle */}
                              <div className="absolute -left-[31px] md:-left-[55px] top-1.5 w-4 h-4 rounded-full bg-violet-500 border-4 border-white dark:border-gray-900 shadow-md ring-4 ring-violet-500/10 z-10" />
                              
                              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
                                  {dateStr}
                                  {dateStr.includes(new Date().toLocaleDateString(undefined, { day: 'numeric' })) && (
                                      <Badge color="purple" className="text-[10px] uppercase">Today</Badge>
                                  )}
                              </h3>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {dayEvents.map(e => (
                                      <div key={e.id} className="h-full">
                                          <EventItem e={e} />
                                      </div>
                                  ))}
                              </div>
                          </div>
                      ))
                  )}
              </div>
          </div>
      ) : (
          <div className="animate-in fade-in duration-300">
            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl overflow-hidden border border-gray-100 dark:border-gray-700">
                <div className="p-6 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white flex justify-between items-center">
                    <h2 className="text-xl md:text-2xl font-bold">{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
                    <div className="flex items-center gap-2">
                        <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="p-2 hover:bg-white/20 rounded-lg"><ChevronLeft size={20}/></button>
                        <button onClick={loadEvents} className="p-2 hover:bg-white/20 rounded-lg"><RefreshCw size={18} /></button>
                        <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="p-2 hover:bg-white/20 rounded-lg"><ChevronRight size={20}/></button>
                    </div>
                </div>

                {/* Grid Headers - Only Desktop */}
                <div className="hidden md:grid grid-cols-7 border-b border-gray-100 dark:border-gray-700">
                    {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d} className="py-3 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">{d}</div>)}
                </div>

                {/* Days Display */}
                <div className="grid grid-cols-7 auto-rows-[minmax(100px,auto)] hidden md:grid">
                    {days.map((day, idx) => {
                        if (!day) return <div key={idx} className="bg-gray-50/20 dark:bg-gray-800/20 border-r border-b border-gray-100 dark:border-gray-700/50" />;
                        const dayEvents = getEventsForDay(day);
                        const isSelected = day.toDateString() === selectedDate.toDateString();
                        const isToday = day.toDateString() === new Date().toDateString();

                        return (
                            <div 
                                key={idx} 
                                onClick={() => { setSelectedDate(day); setIsModalOpen(true); }} 
                                className={cn("p-2 border-r border-b border-gray-100 dark:border-gray-700 cursor-pointer transition-colors relative group", isSelected ? "bg-violet-50 dark:bg-violet-900/10" : "hover:bg-gray-50 dark:hover:bg-gray-700/30")}
                            >
                                <div className="flex justify-between items-start">
                                    <span className={cn("text-sm font-bold", isToday ? "bg-fuchsia-600 text-white w-7 h-7 flex items-center justify-center rounded-full shadow-md" : "dark:text-gray-300")}>{day.getDate()}</span>
                                    <div className="opacity-0 group-hover:opacity-100 p-1 text-primary-600 transition-all">
                                        <Plus size={14} />
                                    </div>
                                </div>
                                <div className="mt-2 space-y-1">
                                    {dayEvents.slice(0, 2).map((e, i) => (
                                        <div key={i} className={cn("text-[9px] px-1.5 py-0.5 rounded-md truncate font-bold", e.cat === 'Deadline' ? "bg-amber-100 text-amber-700" : "bg-violet-100 text-violet-700")}>{e.title}</div>
                                    ))}
                                    {dayEvents.length > 2 && <div className="text-[9px] text-gray-400 pl-1">+{dayEvents.length - 2} more</div>}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {/* Mobile View: Row based list for "Month" view */}
                <div className="flex flex-col md:hidden divide-y divide-gray-50 dark:divide-gray-800">
                    {days.filter(d => d !== null).map((day, idx) => {
                        const dayEvents = getEventsForDay(day!);
                        const isToday = day!.toDateString() === new Date().toDateString();
                        const isSelected = day!.toDateString() === selectedDate.toDateString();

                        return (
                            <div 
                                key={idx}
                                onClick={() => { setSelectedDate(day!); setIsModalOpen(true); }}
                                className={cn(
                                    "flex items-center gap-4 p-4 transition-colors active:bg-gray-50 dark:active:bg-gray-700/50",
                                    isSelected ? "bg-violet-50/50 dark:bg-violet-900/10" : ""
                                )}
                            >
                                <div className={cn(
                                    "w-10 h-10 shrink-0 rounded-full flex flex-col items-center justify-center border transition-all",
                                    isToday ? "bg-fuchsia-600 border-fuchsia-500 text-white shadow-lg scale-110" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 dark:text-gray-400"
                                )}>
                                    <span className="text-xs font-bold leading-none">{day!.getDate()}</span>
                                    <span className="text-[8px] uppercase font-bold opacity-70">
                                        {day!.toLocaleDateString(undefined, { weekday: 'short' })}
                                    </span>
                                </div>
                                
                                <div className="flex-1 min-w-0">
                                    {dayEvents.length > 0 ? (
                                        <div className="flex flex-wrap gap-1">
                                            {dayEvents.map((e, i) => (
                                                <div key={i} className={cn(
                                                    "px-2 py-0.5 rounded-full text-[10px] font-bold truncate max-w-[120px]",
                                                    e.cat === 'Deadline' ? "bg-amber-100 text-amber-700" : "bg-violet-100 text-violet-700"
                                                )}>
                                                    {e.title}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-xs text-gray-300 italic">No events</span>
                                    )}
                                </div>
                                <Plus size={16} className="text-gray-300 shrink-0" />
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Selected Day Details Panel */}
            <Card className="p-6 border-t-4 border-t-fuchsia-500 shadow-xl mt-6">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-xl font-bold dark:text-white">{selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
                        <Badge color="purple" className="mt-1">{getEventsForDay(selectedDate).length} Events</Badge>
                    </div>
                    <Button onClick={() => setIsModalOpen(true)} size="sm">
                        <Plus size={16} /> Add Event
                    </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {getEventsForDay(selectedDate).map((e, i) => <EventItem key={i} e={e} />)}
                    {getEventsForDay(selectedDate).length === 0 && <p className="text-sm text-gray-500 italic col-span-full py-8 text-center">No events scheduled for this day.</p>}
                </div>
            </Card>
          </div>
      )}

      {/* Quick Add Modal */}
      {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
              <Card className="w-full max-w-sm p-0 rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                  <div className="p-6 pb-2 flex justify-between items-center bg-white dark:bg-gray-800">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">New Reminder</h3>
                      <button onClick={resetModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                        <X size={24}/>
                      </button>
                  </div>

                  <form onSubmit={handleQuickAdd} className="p-6 pt-0 space-y-5 bg-white dark:bg-gray-800">
                      <div>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Date</label>
                          <div className="flex items-center gap-2 p-3 bg-violet-50 dark:bg-violet-900/20 rounded-xl border border-violet-100 dark:border-violet-800 text-violet-700 dark:text-violet-300">
                             <CalendarIcon size={18} />
                             <span className="font-bold text-sm">
                                {selectedDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                             </span>
                          </div>
                      </div>

                      <div className="flex gap-4">
                          <div className="flex-1">
                              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Title <span className="text-red-500">*</span></label>
                              <Input 
                                autoFocus
                                placeholder="e.g. Call Client" 
                                value={newTitle}
                                onChange={e => setNewTitle(e.target.value)}
                                className="h-11 rounded-xl border-gray-200 dark:border-gray-700"
                                required
                              />
                          </div>
                          <div className="w-28">
                              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Time</label>
                              <div className="relative">
                                <Input 
                                    type="time"
                                    value={newTime}
                                    onChange={e => setNewTime(e.target.value)}
                                    className="h-11 rounded-xl pr-9 border-gray-200 dark:border-gray-700"
                                />
                                <Clock size={16} className="absolute right-3 top-3.5 text-gray-400 pointer-events-none" />
                              </div>
                          </div>
                      </div>

                      <div>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Description</label>
                          <textarea 
                             rows={2}
                             placeholder="Add details..."
                             className="w-full px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 min-h-[80px]"
                             value={newDescription}
                             onChange={e => setNewDescription(e.target.value)}
                          />
                      </div>

                      <div className="relative" ref={leadDropdownRef}>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Link to Lead (Optional)</label>
                          <div className="relative">
                             <UserIcon size={16} className="absolute left-3.5 top-3 text-gray-400" />
                             <Input 
                                placeholder="Search lead..."
                                className="h-11 pl-10 rounded-xl border-gray-200 dark:border-gray-700"
                                value={leadSearch}
                                onChange={(e) => {
                                    setLeadSearch(e.target.value);
                                    setShowLeadResults(true);
                                }}
                                onFocus={() => setShowLeadResults(true)}
                             />
                          </div>
                          
                          {showLeadResults && (
                              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 max-h-40 overflow-y-auto">
                                  {filteredLeads.map(l => (
                                      <div 
                                        key={l.id}
                                        onClick={() => {
                                            setLinkedLeadId(l.id);
                                            setLeadSearch(l.name);
                                            setShowLeadResults(false);
                                        }}
                                        className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm border-b border-gray-50 dark:border-gray-700/50 last:border-none"
                                      >
                                          <div className="font-bold dark:text-white">{l.name}</div>
                                          <div className="text-xs text-gray-400">{l.company}</div>
                                      </div>
                                  ))}
                                  {filteredLeads.length === 0 && <div className="p-4 text-center text-xs text-gray-400">No leads found</div>}
                              </div>
                          )}
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-2">
                          <button 
                            type="button" 
                            onClick={resetModal} 
                            disabled={isSubmitting}
                            className="px-5 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-700 transition-colors"
                          >
                            Cancel
                          </button>
                          <button 
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-primary-600 hover:bg-primary-700 text-white font-bold py-2.5 px-6 rounded-xl shadow-lg shadow-primary-500/20 flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                          >
                             {isSubmitting ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
                             {isSubmitting ? 'Saving...' : 'Save Event'}
                          </button>
                      </div>
                  </form>
              </Card>
          </div>
      )}
    </div>
  );
};
