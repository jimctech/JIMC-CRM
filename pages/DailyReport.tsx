import React, { useState, useEffect, useContext } from 'react';
import { db } from '../services/db';
import { User, Role } from '../types';
import { AuthContext } from '../context';
import { Card, Button, Input, cn } from '../components/UI';
import { ClipboardList, Calendar, CheckCircle, Download, User as UserIcon, RefreshCw } from 'lucide-react';

export const DailyReport = () => {
    const { user: currentUser } = useContext(AuthContext);
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUser, setSelectedUser] = useState<string>('');
    const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [reportData, setReportData] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const isAdmin = currentUser?.role === 'Admin';

    useEffect(() => {
        const init = async () => {
            if (isAdmin) {
                const allUsers = await db.getUsers();
                setUsers(allUsers);
                // Default to self if not set
                if (!selectedUser && currentUser) setSelectedUser(currentUser.id);
            } else if (currentUser) {
                // Non-admins can only see themselves
                setUsers([currentUser]);
                setSelectedUser(currentUser.id);
            }
        };
        init();
    }, [currentUser, isAdmin]);

    useEffect(() => {
        if (selectedUser && selectedDate) {
            generateReport();
        }
    }, [selectedUser, selectedDate]);

    const generateReport = async () => {
        setLoading(true);
        try {
            const data = await db.getCompletedTasksByUser(selectedUser, new Date(selectedDate));
            setReportData(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-20">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold dark:text-white flex items-center gap-2">
                        <ClipboardList className="text-teal-600" />
                        Daily Task Report
                    </h1>
                    <p className="text-sm text-gray-500">Track activities and completed tasks across all projects.</p>
                </div>
                <Button variant="outline" onClick={handlePrint}>
                    <Download size={16} /> Export / Print
                </Button>
            </div>

            {/* Controls */}
            <Card className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Team Member</label>
                    <div className="relative">
                        <UserIcon className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <select 
                            className="w-full pl-9 pr-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-gray-100 dark:disabled:bg-gray-900"
                            value={selectedUser}
                            onChange={(e) => setSelectedUser(e.target.value)}
                            disabled={!isAdmin}
                        >
                            {users.map(u => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Date</label>
                    <div className="relative">
                        <Calendar className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <Input 
                            type="date" 
                            className="pl-9"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                </div>
            </Card>

            {/* Report Content */}
            <div className="space-y-4">
                <div className="flex items-center justify-between text-sm text-gray-500 px-1">
                    <span>
                        Report for <strong>{users.find(u => u.id === selectedUser)?.name}</strong> on {new Date(selectedDate).toDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                        Total Completed: <strong className="text-teal-600">{reportData.length}</strong>
                    </span>
                </div>

                {loading ? (
                    <div className="py-12 text-center text-gray-400 flex flex-col items-center gap-2">
                        <RefreshCw className="animate-spin" />
                        Generating report...
                    </div>
                ) : reportData.length === 0 ? (
                    <Card className="py-16 text-center text-gray-400 flex flex-col items-center gap-2 border-dashed">
                        <ClipboardList size={48} className="opacity-20" />
                        <p>No tasks completed on this date.</p>
                    </Card>
                ) : (
                    <div className="relative border-l-2 border-teal-200 dark:border-teal-900/50 ml-4 space-y-6 pl-6 py-2">
                        {reportData.map((task, idx) => (
                            <div key={task.id} className="relative animate-in slide-in-from-left-2 fade-in" style={{ animationDelay: `${idx * 50}ms` }}>
                                <div className="absolute -left-[33px] top-1 bg-teal-100 dark:bg-teal-900 border-2 border-white dark:border-gray-900 rounded-full p-1 text-teal-600">
                                    <CheckCircle size={14} />
                                </div>
                                <Card className="p-4 hover:shadow-md transition-shadow border-l-4 border-l-teal-500">
                                    <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-1">{task.title}</h3>
                                    <div className="flex items-center justify-between text-xs text-gray-500">
                                        <div className="flex items-center gap-2">
                                            <span className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded font-medium">
                                                {task.projectName}
                                            </span>
                                        </div>
                                        <span>
                                            {new Date(task.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </Card>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};