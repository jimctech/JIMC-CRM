
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'; 
import { User } from './types';
import { db } from './services/db';
import { authService } from './services/auth';
import { AuthContext, ThemeContext, NotificationContext } from './context';
import { cn } from './components/UI';

// Components
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';

// Pages
import { Dashboard } from './pages/Dashboard';
import { LeadsList } from './pages/LeadsList';
import { LeadDetail } from './pages/LeadDetail';
import { NewLead } from './pages/NewLead';
import { ProjectsList } from './pages/ProjectsList';
import { ProjectDetail } from './pages/ProjectDetail';
import { Reminders } from './pages/Reminders';
import { Calendar } from './pages/Calendar';
import { Login } from './pages/Login';
import { Settings } from './pages/Settings';
import { Team } from './pages/Team';
import { UserForm } from './pages/UserForm'; 
import { Permissions } from './pages/Permissions'; 
import { CorporatesList } from './pages/CorporatesList';
import { CorporateDetail } from './pages/CorporateDetail';
import { DailyReport } from './pages/DailyReport'; 
import { Unauthorized } from './pages/Unauthorized';

export const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Notification State
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info'; id: number } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setNotification({ message, type, id });
    setTimeout(() => {
      setNotification(current => current?.id === id ? null : current);
    }, 3000);
  };

  useEffect(() => {
    // Check Connection
    db.checkConnection();

    // Check Theme
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDark(true);
    }

    // Restore Session
    const restoreSession = async () => {
        const cachedUser = authService.getCurrentUser();
        if (cachedUser) {
            setUser(cachedUser);
            try {
              const users = await db.getUsers();
              const freshProfile = users.find(u => u.id === cachedUser.id);
              if (freshProfile) {
                  if (JSON.stringify(freshProfile) !== JSON.stringify(cachedUser)) {
                      setUser(freshProfile);
                      localStorage.setItem('fizmo_current_session', JSON.stringify(freshProfile));
                  }
              }
            } catch (err) {
              console.error("Session refresh failed:", err);
            }
        }
        setAuthLoading(false);
    };
    restoreSession();
  }, []);

  const login = (u: User) => {
      localStorage.setItem('fizmo_current_session', JSON.stringify(u));
      setUser(u);
  };
  
  const logout = () => {
    setUser(null);
    authService.logout();
  };

  const toggleTheme = () => setIsDark(!isDark);

  if (authLoading) {
     return (
       <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-400 gap-4">
          <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm">Loading...</p>
       </div>
     );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <ThemeContext.Provider value={{ isDark, toggle: toggleTheme }}>
        <NotificationContext.Provider value={{ showNotification }}>
          <HashRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <Layout><Dashboard /></Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/leads" element={
                <ProtectedRoute>
                  <Layout><LeadsList /></Layout>
                </ProtectedRoute>
              } />
              <Route path="/leads/new" element={
                <ProtectedRoute>
                  <Layout><NewLead /></Layout>
                </ProtectedRoute>
              } />
              <Route path="/leads/:id/edit" element={
                <ProtectedRoute>
                  <Layout><NewLead /></Layout>
                </ProtectedRoute>
              } />
              <Route path="/leads/:id" element={
                <ProtectedRoute>
                  <Layout><LeadDetail /></Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/corporates" element={
                <ProtectedRoute>
                  <Layout><CorporatesList /></Layout>
                </ProtectedRoute>
              } />
              <Route path="/corporates/:id" element={
                <ProtectedRoute>
                  <Layout><CorporateDetail /></Layout>
                </ProtectedRoute>
              } />

              <Route path="/projects" element={
                <ProtectedRoute>
                  <Layout><ProjectsList /></Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/projects/:id" element={
                <ProtectedRoute>
                  <Layout><ProjectDetail /></Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/reminders" element={
                <ProtectedRoute>
                  <Layout><Reminders /></Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/calendar" element={
                <ProtectedRoute>
                  <Layout><Calendar /></Layout>
                </ProtectedRoute>
              } />

              <Route path="/reports" element={
                <ProtectedRoute>
                  <Layout><DailyReport /></Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/users" element={
                <ProtectedRoute>
                  <Layout><Team /></Layout>
                </ProtectedRoute>
              } />
              <Route path="/users/permissions" element={
                <ProtectedRoute>
                  <Layout><Permissions /></Layout>
                </ProtectedRoute>
              } />
              <Route path="/users/new" element={
                <ProtectedRoute>
                  <Layout><UserForm /></Layout>
                </ProtectedRoute>
              } />
              <Route path="/users/:id" element={
                <ProtectedRoute>
                  <Layout><UserForm /></Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/settings" element={
                <ProtectedRoute>
                  <Layout><Settings /></Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/unauthorized" element={<Layout><Unauthorized /></Layout>} />
              <Route path="*" element={<Navigate to="/dashboard" />} />
            </Routes>
          </HashRouter>

          {/* Global Toast Notification */}
          {notification && (
            <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-right-10 fade-in duration-300">
              <div className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm font-medium",
                notification.type === 'success' ? "bg-white dark:bg-gray-800 border-green-500 text-green-700 dark:text-green-400" :
                notification.type === 'error' ? "bg-white dark:bg-gray-800 border-red-500 text-red-700 dark:text-red-400" :
                "bg-white dark:bg-gray-800 border-blue-500 text-blue-700 dark:text-blue-400"
              )}>
                {notification.type === 'success' && <CheckCircle size={18} className="text-green-500" />}
                {notification.type === 'error' && <AlertCircle size={18} className="text-red-500" />}
                {notification.type === 'info' && <Info size={18} className="text-blue-500" />}
                
                <span>{notification.message}</span>
                
                <button onClick={() => setNotification(null)} className="ml-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
        </NotificationContext.Provider>
      </ThemeContext.Provider>
    </AuthContext.Provider>
  );
};
