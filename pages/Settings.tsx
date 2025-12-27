
import React, { useState, useEffect, useContext } from 'react';
import { Card, Button, Input, cn } from '../components/UI';
import { db } from '../services/db';
import { AuthContext, NotificationContext } from '../context';
import { User as UserIcon, RefreshCw, Database } from 'lucide-react';

export const Settings = () => {
  const { user } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; latency?: number; checking: boolean }>({ connected: false, checking: true });

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    setDbStatus(prev => ({ ...prev, checking: true }));
    try {
        const status = await db.getConnectionStatus();
        setDbStatus({ ...status, checking: false });
    } catch (e) {
        setDbStatus({ connected: false, checking: false });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20">
      <h1 className="text-2xl font-bold dark:text-white">Settings</h1>
      
      <Card className="p-6 space-y-4">
        <div>
            <h3 className="font-semibold mb-2 dark:text-white flex items-center gap-2">
                <Database className="text-blue-500" size={20} />
                Cloud Database Status
            </h3>
            <p className="text-sm text-gray-500 mb-4">Monitor your connection to the Supabase cloud cluster.</p>
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                     <div className={cn("w-3 h-3 rounded-full shadow-sm", dbStatus.connected ? "bg-green-500" : "bg-red-500")} />
                     <div>
                        <p className="font-medium text-sm dark:text-white">Supabase Connection</p>
                        {dbStatus.connected && <p className="text-[10px] text-gray-400">Latency: {dbStatus.latency}ms</p>}
                     </div>
                </div>
                <Button variant="ghost" size="sm" onClick={checkConnection} disabled={dbStatus.checking}>
                    <RefreshCw size={16} className={dbStatus.checking ? "animate-spin" : ""} />
                </Button>
            </div>
        </div>
      </Card>

      <Card className="p-6">
          <h3 className="font-semibold mb-4 dark:text-white flex items-center gap-2">
              <UserIcon className="text-primary-600" size={20} />
              Account Info
          </h3>
          <div className="space-y-2">
              <div className="flex justify-between text-sm py-2 border-b border-gray-50 dark:border-gray-700">
                  <span className="text-gray-500">Name</span>
                  <span className="font-medium dark:text-white">{user?.name}</span>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-gray-50 dark:border-gray-700">
                  <span className="text-gray-500">Email</span>
                  <span className="font-medium dark:text-white">{user?.email}</span>
              </div>
              <div className="flex justify-between text-sm py-2">
                  <span className="text-gray-500">Role</span>
                  <span className="font-medium dark:text-white">{user?.role}</span>
              </div>
          </div>
      </Card>
    </div>
  );
};
