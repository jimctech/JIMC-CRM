import React, { useContext, useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Users, CheckSquare, Calendar as CalendarIcon, 
  Settings, Briefcase, Plus, Bell, Sun, Moon, LogOut, X, UserPlus, Building2, Shield, ClipboardList,
  MessageSquare, FileText, CheckCircle
} from 'lucide-react';
import { AuthContext, ThemeContext } from '../context';
import { cn, Button } from './UI';
import { db } from '../services/db';
import { SystemNotification } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const { isDark, toggle } = useContext(ThemeContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [isFabOpen, setIsFabOpen] = useState(false);
  
  // Notification State
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.role === 'Admin';

  // Poll for notifications
  useEffect(() => {
    if (!user) return;
    
    const fetchNotifications = async () => {
        try {
            const data = await db.getNotifications(user.id);
            setNotifications(data);
        } catch (e) {
            console.error("Failed to fetch notifications");
        }
    };

    fetchNotifications();
    // Poll every 15 seconds
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [user, location.pathname]); // Also refresh on route change

  // Close dropdown when clicking outside
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
              setShowNotifications(false);
          }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = async (n: SystemNotification) => {
      if (!n.isRead) {
          await db.markNotificationRead(n.id);
          setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, isRead: true } : item));
      }
      if (n.link) {
          setShowNotifications(false);
          navigate(n.link);
      }
  };

  const markAllRead = async () => {
      if (user) {
          await db.markAllNotificationsRead(user.id);
          setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const navItems = [
    { 
      icon: LayoutDashboard, 
      label: 'Dashboard', 
      path: '/dashboard', 
      color: 'text-blue-600 dark:text-blue-400', 
      bg: 'bg-blue-100 dark:bg-blue-900/30' 
    },
    { 
      icon: Users, 
      label: 'Leads', 
      path: '/leads', 
      color: 'text-purple-600 dark:text-purple-400', 
      bg: 'bg-purple-100 dark:bg-purple-900/30' 
    },
    {
      icon: Building2, 
      label: 'Corporates', 
      path: '/corporates',
      color: 'text-cyan-600 dark:text-cyan-400', 
      bg: 'bg-cyan-100 dark:bg-cyan-900/30'
    },
    { 
      icon: Briefcase, 
      label: 'Projects', 
      path: '/projects', 
      color: 'text-orange-600 dark:text-orange-400', 
      bg: 'bg-orange-100 dark:bg-orange-900/30' 
    },
    { 
      icon: CalendarIcon, 
      label: 'Calendar', 
      path: '/calendar', 
      color: 'text-pink-600 dark:text-pink-400', 
      bg: 'bg-pink-100 dark:bg-pink-900/30' 
    },
    { 
      icon: ClipboardList, 
      label: 'Daily Reports', 
      path: '/reports', 
      color: 'text-teal-600 dark:text-teal-400', 
      bg: 'bg-teal-100 dark:bg-teal-900/30' 
    },
    { 
      icon: Users, 
      label: 'Team', 
      path: '/users', 
      color: 'text-indigo-600 dark:text-indigo-400', 
      bg: 'bg-indigo-100 dark:bg-indigo-900/30' 
    },
  ];

  if (isAdmin) {
      navItems.push({
          icon: Shield,
          label: 'Permissions',
          path: '/users/permissions',
          color: 'text-green-600 dark:text-green-400',
          bg: 'bg-green-100 dark:bg-green-900/30'
      });
  }

  navItems.push({ 
      icon: Settings, 
      label: 'Settings', 
      path: '/settings', 
      color: 'text-gray-600 dark:text-gray-400', 
      bg: 'bg-gray-100 dark:bg-gray-800' 
  });

  const fabItems = [
    { label: 'New Lead', icon: UserPlus, path: '/leads/new', color: 'bg-blue-500' },
    { label: 'New Project', icon: Briefcase, path: '/projects', state: { openAdd: true }, color: 'bg-purple-500' },
    { label: 'Add Corporate', icon: Building2, path: '/corporates/new', color: 'bg-cyan-500' },
    { label: 'Add Reminder', icon: CheckSquare, path: '/calendar', state: { focusAdd: true }, color: 'bg-green-500' },
  ];

  return (
    <div className={cn("min-h-screen flex flex-col md:flex-row", isDark ? 'dark' : '')}>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
        <div className="p-6 flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold">F</div>
          <span className="text-xl font-bold dark:text-white">Fizmo CRM</span>
        </div>
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto no-scrollbar">
          {navItems.map(item => (
            <Link key={item.path} to={item.path} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
              location.pathname.startsWith(item.path) 
                ? "bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400" 
                : "text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700"
            )}>
              <item.icon size={20} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4 px-2">
            <img src={user?.avatarUrl} alt="" className="w-8 h-8 rounded-full bg-gray-200" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate dark:text-white">{user?.name}</p>
              <p className="text-xs text-gray-500 truncate">{user?.role}</p>
            </div>
          </div>
          <Button variant="outline" className="w-full justify-start" onClick={logout}>
            <LogOut size={16} /> Logout
          </Button>
        </div>
      </aside>

      {/* Mobile Header & Bottom Nav */}
      <div className="flex-1 flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Top Bar */}
        <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 md:hidden">
             <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold">F</div>
             <span className="font-bold text-lg dark:text-white">Fizmo</span>
          </div>
          
          <div className="hidden md:flex items-center text-xl font-semibold text-gray-800 dark:text-white">
            {navItems.find(i => location.pathname.startsWith(i.path))?.label || 'Dashboard'}
          </div>

          <div className="flex items-center gap-3">
            <button onClick={toggle} className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
                <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full relative transition-colors"
                >
                  <Bell size={20} />
                  {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-gray-800"></span>
                  )}
                </button>

                {/* Dropdown */}
                {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-700">
                            <h3 className="font-bold dark:text-white">Notifications</h3>
                            {unreadCount > 0 && (
                                <button onClick={markAllRead} className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                                    Mark all read
                                </button>
                            )}
                        </div>
                        <div className="max-h-[400px] overflow-y-auto">
                            {notifications.length === 0 ? (
                                <div className="p-8 text-center text-gray-400 text-sm">
                                    <Bell size={32} className="mx-auto mb-2 opacity-20" />
                                    No notifications yet
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                                    {notifications.map(n => (
                                        <div 
                                            key={n.id} 
                                            onClick={() => handleNotificationClick(n)}
                                            className={cn(
                                                "p-4 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer flex gap-3",
                                                !n.isRead ? "bg-blue-50/50 dark:bg-blue-900/10" : ""
                                            )}
                                        >
                                            <div className={cn(
                                                "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                                                n.type === 'Task' ? "bg-purple-100 text-purple-600" :
                                                n.type === 'Project' ? "bg-orange-100 text-orange-600" :
                                                n.type === 'Message' ? "bg-blue-100 text-blue-600" :
                                                n.type === 'Alert' ? "bg-red-100 text-red-600" :
                                                "bg-gray-100 text-gray-600"
                                            )}>
                                                {n.type === 'Task' && <CheckSquare size={14} />}
                                                {n.type === 'Project' && <Briefcase size={14} />}
                                                {n.type === 'Message' && <MessageSquare size={14} />}
                                                {n.type === 'Reminder' && <CalendarIcon size={14} />}
                                                {n.type === 'Alert' && <FileText size={14} />}
                                            </div>
                                            <div className="flex-1">
                                                <p className={cn("text-sm font-medium dark:text-gray-200", !n.isRead && "font-bold text-gray-900 dark:text-white")}>
                                                    {n.title}
                                                </p>
                                                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                                                <span className="text-[10px] text-gray-400 mt-1 block">
                                                    {new Date(n.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', month:'short', day:'numeric'})}
                                                </span>
                                            </div>
                                            {!n.isRead && <div className="w-2 h-2 rounded-full bg-blue-500 mt-2"></div>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto pb-24 md:pb-8">
          {children}
        </main>

        {/* Mobile Bottom Nav */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex justify-around items-center p-2 z-30 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          {/* Slice to 5 items to fit screen */}
          {navItems.slice(0, 5).map(item => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link key={item.path} to={item.path} className="flex flex-col items-center gap-0.5 w-16">
                <div className={cn(
                  "p-2 rounded-2xl transition-all duration-300",
                  isActive 
                    ? cn(item.bg, item.color, "shadow-sm scale-110")
                    : "text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                )}>
                  <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className={cn(
                  "text-[10px] font-medium transition-colors",
                  isActive ? cn(item.color.split(' ')[0], "font-bold") : "text-gray-400"
                )}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Expandable FAB Menu */}
      <div className="fixed bottom-20 md:bottom-8 right-4 md:right-8 z-40 flex flex-col items-end gap-3">
         {/* Overlay to close when clicking outside */}
         {isFabOpen && (
             <div className="flex flex-col items-end gap-3 animate-in slide-in-from-bottom-5 duration-200 fade-in">
                 {fabItems.map((item, idx) => (
                     <Link 
                        key={idx} 
                        to={item.path} 
                        state={item.state}
                        onClick={() => setIsFabOpen(false)}
                        className="flex items-center gap-3 group"
                     >
                        <span className="bg-white dark:bg-gray-800 px-3 py-1.5 rounded-lg shadow-md text-sm font-medium dark:text-gray-200 border border-gray-100 dark:border-gray-700">
                            {item.label}
                        </span>
                        <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg", item.color)}>
                            <item.icon size={20} />
                        </div>
                     </Link>
                 ))}
             </div>
         )}
         
         <button 
           onClick={() => setIsFabOpen(!isFabOpen)}
           className={cn(
             "w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 z-50",
             isFabOpen ? "bg-gray-600 rotate-45" : "bg-primary-600 hover:bg-primary-700 hover:scale-105"
           )}
         >
            <Plus size={28} className="text-white" />
         </button>
      </div>
    </div>
  );
};