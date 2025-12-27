import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { 
  Target, Activity, 
  Briefcase, CheckSquare, Calendar as CalendarIcon, 
  MoreHorizontal, ArrowRight, Clock, Plus, Layers, Bell, X, Download
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  CartesianGrid, PieChart, Pie, Cell, Legend 
} from 'recharts';
import { db } from '../services/db';
import { Card, Button, Badge, cn } from '../components/UI';
import { Lead, Project, Reminder } from '../types';
import { NotificationContext } from '../context';

export const Dashboard = () => {
  const { showNotification } = useContext(NotificationContext);
  const [stats, setStats] = useState({ 
    totalLeads: 0, 
    wonLeads: 0, 
    winRate: 0,
    activeProjectsCount: 0,
    tasksPending: 0
  });

  const [leads, setLeads] = useState<Lead[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [mentions, setMentions] = useState<Reminder[]>([]);
  const [leadStatusData, setLeadStatusData] = useState<any[]>([]);
  const [projectStatusData, setProjectStatusData] = useState<any[]>([]);
  
  // PWA Install Prompt State
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  // Semantic Colors for Leads
  const STATUS_COLORS: Record<string, string> = {
    'New': '#8b5cf6',         // Violet
    'Contacted': '#3b82f6',   // Blue
    'Follow-up': '#06b6d4',   // Cyan
    'Proposal Sent': '#f59e0b', // Amber
    'Confirmed': '#10b981',   // Emerald
    'Lost': '#ef4444',        // Red
  };
  const DEFAULT_COLOR = '#9ca3af';

  // Semantic Colors for Projects
  const PROJECT_COLORS: Record<string, string> = {
    'Planning': '#f59e0b',    // Amber
    'Active': '#3b82f6',      // Blue
    'Completed': '#10b981',   // Green
    'On Hold': '#6b7280'      // Gray
  };

  useEffect(() => {
    // 1. Data Loading
    const loadData = async () => {
      const [fetchedLeads, fetchedProjects, fetchedReminders] = await Promise.all([
        db.getLeads(),
        db.getProjects(),
        db.getReminders()
      ]);

      setLeads(fetchedLeads);
      setProjects(fetchedProjects.filter(p => p.status === 'Active' || p.status === 'Planning').slice(0, 4)); // Top 4 active
      
      // Filter Reminders
      const activeReminders = fetchedReminders.filter(r => !r.isCompleted);
      setReminders(activeReminders.sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()).slice(0, 5));

      // Check for Mentions (Login Notification)
      const myMentions = activeReminders.filter(r => r.title.startsWith('🔴 Mentioned'));
      setMentions(myMentions);

      const wonLeads = fetchedLeads.filter(l => l.status === 'Confirmed');
      const winRate = fetchedLeads.length > 0 ? Math.round((wonLeads.length / fetchedLeads.length) * 100) : 0;
      
      // Calculate pending tasks across all projects
      let pendingTasks = 0;
      fetchedProjects.forEach(p => {
          pendingTasks += (p.tasksTotal - p.tasksCompleted);
      });

      setStats({
        totalLeads: fetchedLeads.length,
        wonLeads: wonLeads.length,
        winRate,
        activeProjectsCount: fetchedProjects.filter(p => p.status === 'Active').length,
        tasksPending: pendingTasks
      });

      // Prepare Lead Pie Chart Data
      const statusCounts = fetchedLeads.reduce((acc, lead) => {
        acc[lead.status] = (acc[lead.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const pieData = Object.keys(statusCounts).map(status => ({
        name: status,
        value: statusCounts[status]
      }));
      setLeadStatusData(pieData);

      // Prepare Project Status Data
      const projCounts = fetchedProjects.reduce((acc, proj) => {
        acc[proj.status] = (acc[proj.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const projPieData = Object.keys(projCounts).map(status => ({
        name: status,
        value: projCounts[status]
      }));
      setProjectStatusData(projPieData);
    };
    loadData();

    // 2. PWA Install Event Listener
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault(); // Prevent chrome 67+ auto banner
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const dismissMention = async (id: string) => {
      await db.toggleReminder(id);
      setMentions(prev => prev.filter(m => m.id !== id));
      showNotification('Notification marked as read', 'info');
  };

  const dismissAllMentions = async () => {
      await Promise.all(mentions.map(m => db.toggleReminder(m.id)));
      setMentions([]);
      showNotification('All notifications cleared', 'success');
  };

  const handleInstallApp = () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      installPrompt.userChoice.then((choiceResult: any) => {
          if (choiceResult.outcome === 'accepted') {
              setInstallPrompt(null);
          }
      });
  };

  // Mini Calendar Component
  const MiniCalendar = () => {
    const today = new Date();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const startDay = new Date(today.getFullYear(), today.getMonth(), 1).getDay(); // 0 is Sunday
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const blanks = Array.from({ length: startDay }, (_, i) => i);

    return (
      <div className="w-full">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold dark:text-white">{today.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
          <Button size="sm" variant="ghost"><MoreHorizontal size={16}/></Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2 text-gray-400">
          {['S','M','T','W','T','F','S'].map(d => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 text-sm">
          {blanks.map(b => <div key={`blank-${b}`} />)}
          {days.map(d => {
             const isToday = d === today.getDate();
             return (
               <div key={d} className={cn(
                 "aspect-square flex items-center justify-center rounded-full cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors",
                 isToday ? "bg-primary-600 text-white font-bold hover:bg-primary-700 shadow-md" : "dark:text-gray-300"
               )}>
                 {d}
               </div>
             )
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* PWA Install Banner (Visible only when installable) */}
      {installPrompt && (
          <div className="bg-gray-900 dark:bg-black text-white p-4 rounded-xl flex items-center justify-between shadow-xl border border-gray-800 relative overflow-hidden group mb-6 animate-in slide-in-from-top-4">
              <div className="absolute inset-0 bg-gradient-to-r from-violet-600/20 to-indigo-600/20 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-center gap-4 relative z-10">
                  <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shrink-0">
                      <Download size={24} className="text-white" />
                  </div>
                  <div>
                      <h3 className="font-bold text-lg">Install App</h3>
                      <p className="text-sm text-gray-400">Add Fizmo CRM to your home screen</p>
                  </div>
              </div>
              <Button onClick={handleInstallApp} size="sm" className="relative z-10 bg-white text-gray-900 hover:bg-gray-100 border-none font-bold px-6 shadow-md">
                  Install
              </Button>
          </div>
      )}

      {/* Mentions Notification Banner */}
      {mentions.length > 0 && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-xl p-4 flex flex-col md:flex-row items-start gap-4 animate-in slide-in-from-top-2 shadow-sm">
              <div className="p-2 bg-red-100 dark:bg-red-800 rounded-full text-red-600 dark:text-red-200 shrink-0">
                  <Bell size={24} className="animate-pulse" />
              </div>
              <div className="flex-1 w-full">
                  <div className="flex justify-between items-start">
                      <div>
                          <h3 className="font-bold text-red-900 dark:text-red-200 text-lg">You have {mentions.length} new mention{mentions.length > 1 ? 's' : ''}</h3>
                          <p className="text-sm text-red-700 dark:text-red-300 mb-3">You were tagged in the following conversations:</p>
                      </div>
                      <button onClick={dismissAllMentions} className="text-xs font-bold text-red-500 hover:text-red-700 underline">
                          Clear All
                      </button>
                  </div>
                  <div className="grid gap-2">
                      {mentions.map(m => (
                          <div key={m.id} className="text-sm flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg border border-red-100 dark:border-red-900/50 shadow-sm">
                              <span className="truncate font-medium dark:text-gray-200">{m.title}</span>
                              <div className="flex items-center gap-3 shrink-0 ml-2">
                                  <Link to={`/leads/${m.referenceId}`} onClick={() => dismissMention(m.id)} className="text-xs font-bold text-white bg-red-500 hover:bg-red-600 px-3 py-1 rounded-full transition-colors">
                                      View
                                  </Link>
                                  <button onClick={() => dismissMention(m.id)} className="text-gray-400 hover:text-gray-600"><X size={16}/></button>
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          </div>
      )}

      {/* 1. Header & Quick Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Leads Card */}
        <Card className="p-5 border-none bg-gradient-to-r from-blue-500 to-cyan-500 text-white relative overflow-hidden shadow-lg shadow-blue-500/20 group hover:scale-[1.02] transition-transform duration-300">
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
               <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm"><Target size={20} /></div>
               <Badge color="blue" className="bg-white/20 text-white border-none">All Time</Badge>
            </div>
            <p className="text-blue-100 text-sm font-medium">Total Leads</p>
            <h3 className="text-2xl font-bold mt-1">{stats.totalLeads}</h3>
          </div>
          <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:opacity-20 transition-opacity rotate-12">
            <Activity size={120} />
          </div>
        </Card>

         {/* Projects Card */}
         <Card className="p-5 border-none bg-gradient-to-r from-amber-500 to-orange-500 text-white relative overflow-hidden shadow-lg shadow-orange-500/20 group hover:scale-[1.02] transition-transform duration-300">
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
               <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm"><Briefcase size={20} /></div>
            </div>
            <p className="text-orange-100 text-sm font-medium">Active Projects</p>
            <h3 className="text-2xl font-bold mt-1">{stats.activeProjectsCount}</h3>
          </div>
           <div className="absolute right-0 top-0 opacity-10 group-hover:opacity-20 transition-opacity">
            <Briefcase size={100} />
          </div>
        </Card>

        {/* Pending Tasks Card */}
        <Card className="p-5 border-none bg-gradient-to-r from-violet-600 to-indigo-600 text-white relative overflow-hidden shadow-lg shadow-indigo-500/20 group hover:scale-[1.02] transition-transform duration-300">
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
               <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm"><CheckSquare size={20} /></div>
            </div>
            <p className="text-indigo-100 text-sm font-medium">Pending Tasks</p>
            <h3 className="text-2xl font-bold mt-1">{stats.tasksPending}</h3>
          </div>
          <div className="absolute right-0 bottom-0 opacity-10 group-hover:opacity-20 transition-opacity">
            <Layers size={100} />
          </div>
        </Card>

        {/* Win Rate Card */}
        <Card className="p-5 border-none bg-gradient-to-r from-emerald-500 to-teal-500 text-white relative overflow-hidden shadow-lg shadow-emerald-500/20 group hover:scale-[1.02] transition-transform duration-300">
          <div className="relative z-10">
             <div className="flex justify-between items-start mb-4">
               <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm"><Target size={20} /></div>
               <div className="text-xs font-bold bg-white/20 px-2 py-1 rounded text-white">{stats.wonLeads} Won</div>
            </div>
            <p className="text-emerald-100 text-sm font-medium">Win Rate</p>
            <h3 className="text-2xl font-bold mt-1">{stats.winRate}%</h3>
          </div>
          <div className="absolute -bottom-6 -left-6 opacity-10 group-hover:opacity-20 transition-opacity">
             <div className="w-32 h-32 rounded-full border-8 border-white"></div>
          </div>
        </Card>
      </div>

      {/* 2. Charts Section */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Lead Status Pie Chart */}
        <Card className="p-6 min-h-[350px] flex flex-col">
           <h3 className="text-lg font-bold dark:text-white mb-2">Lead Status</h3>
           <p className="text-sm text-gray-500 mb-6">Distribution of current leads</p>
           <div className="flex-1">
             <ResponsiveContainer width="100%" height="100%">
               <PieChart>
                 <Pie
                   data={leadStatusData}
                   cx="50%"
                   cy="50%"
                   innerRadius={60}
                   outerRadius={80}
                   paddingAngle={5}
                   dataKey="value"
                 >
                   {leadStatusData.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name] || DEFAULT_COLOR} />
                   ))}
                 </Pie>
                 <Tooltip />
                 <Legend verticalAlign="bottom" height={36}/>
               </PieChart>
             </ResponsiveContainer>
           </div>
        </Card>

         {/* Project Status Bar Chart */}
         <Card className="p-6 min-h-[350px] flex flex-col">
           <h3 className="text-lg font-bold dark:text-white mb-2">Project Overview</h3>
           <p className="text-sm text-gray-500 mb-6">Current project stages</p>
           <div className="flex-1">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={projectStatusData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} allowDecimals={false} />
                  <Tooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '8px', border:'none', boxShadow:'0 4px 6px -1px rgba(0,0,0,0.1)'}} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {projectStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PROJECT_COLORS[entry.name] || DEFAULT_COLOR} />
                    ))}
                  </Bar>
               </BarChart>
             </ResponsiveContainer>
           </div>
        </Card>
      </div>

      {/* 3. Operational Widgets Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Project Progress Widget */}
        <Card className="p-0 overflow-hidden flex flex-col">
           <div className="p-5 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 flex justify-between items-center">
             <div className="flex items-center gap-2">
               <Briefcase size={18} className="text-orange-500" />
               <h3 className="font-bold dark:text-white">Project Progress</h3>
             </div>
             <Link to="/projects"><ArrowRight size={16} className="text-gray-400 hover:text-primary-600"/></Link>
           </div>
           <div className="p-5 space-y-5 flex-1 overflow-y-auto max-h-[300px]">
             {projects.length === 0 && <p className="text-sm text-gray-500 text-center py-4">No active projects</p>}
             {projects.map(p => {
               const progress = p.tasksTotal > 0 ? Math.round((p.tasksCompleted / p.tasksTotal) * 100) : 0;
               return (
                 <div key={p.id}>
                    <div className="flex justify-between items-center mb-1">
                      <h4 className="font-medium text-sm dark:text-white truncate w-32">{p.name}</h4>
                      <span className="text-xs text-gray-500">{progress}%</span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                       <div className="bg-gradient-to-r from-orange-400 to-pink-500 h-2 rounded-full" style={{width: `${progress}%`}}></div>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1 text-right">Deadline: {new Date(p.deadline).toLocaleDateString()}</p>
                 </div>
               )
             })}
           </div>
        </Card>

        {/* Reminders Widget */}
        <Card className="p-0 overflow-hidden flex flex-col">
           <div className="p-5 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 flex justify-between items-center">
             <div className="flex items-center gap-2">
               <CheckSquare size={18} className="text-green-500" />
               <h3 className="font-bold dark:text-white">Reminders</h3>
             </div>
             <Link to="/reminders"><Plus size={16} className="text-gray-400 hover:text-green-600"/></Link>
           </div>
           <div className="p-0 flex-1 overflow-y-auto max-h-[300px]">
              {reminders.length === 0 && (
                <div className="text-center py-8 text-gray-400 text-sm">All caught up!</div>
              )}
              {reminders.map(r => (
                <div key={r.id} className="p-4 border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors flex items-start gap-3">
                   <div className="mt-1 w-2 h-2 rounded-full bg-green-500 shrink-0" />
                   <div className="min-w-0">
                      <p className="text-sm font-medium dark:text-gray-200 truncate">{r.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock size={10} className="text-gray-400" />
                        <span className="text-xs text-gray-400">{new Date(r.dueDate).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                        {r.type === 'Lead' && <Badge color="blue" className="py-0 px-1 text-[10px]">Lead</Badge>}
                      </div>
                   </div>
                </div>
              ))}
           </div>
        </Card>

        {/* Calendar Widget */}
        <Card className="p-6 flex flex-col items-center">
           <div className="flex items-center gap-2 mb-2 w-full">
             <CalendarIcon size={18} className="text-primary-600" />
             <h3 className="font-bold dark:text-white">Calendar</h3>
           </div>
           <div className="w-full mt-2">
             <MiniCalendar />
           </div>
           <div className="w-full mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
             <p className="text-xs font-bold text-gray-500 uppercase mb-2">Upcoming Events</p>
             <div className="space-y-2">
               <div className="flex items-center gap-3 text-sm p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                 <div className="w-1 h-8 bg-blue-500 rounded-full"></div>
                 <div>
                   <p className="font-medium dark:text-gray-200">Team Meeting</p>
                   <p className="text-xs text-gray-400">Today, 2:00 PM</p>
                 </div>
               </div>
               <div className="flex items-center gap-3 text-sm p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                 <div className="w-1 h-8 bg-purple-500 rounded-full"></div>
                 <div>
                   <p className="font-medium dark:text-gray-200">Project Review</p>
                   <p className="text-xs text-gray-400">Tomorrow, 10:00 AM</p>
                 </div>
               </div>
             </div>
           </div>
        </Card>

      </div>
    </div>
  );
};
