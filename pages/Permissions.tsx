import React, { useState, useEffect, useContext } from 'react';
import { Shield, Check, User as UserIcon, Lock } from 'lucide-react';
import { db } from '../services/db';
import { User, Role } from '../types';
import { Card, Badge, Button } from '../components/UI';
import { NotificationContext, AuthContext } from '../context';
import { useNavigate } from 'react-router-dom';

export const Permissions = () => {
    const { user: currentUser } = useContext(AuthContext);
    const { showNotification } = useContext(NotificationContext);
    const navigate = useNavigate();
    const [users, setUsers] = useState<User[]>([]);
    
    useEffect(() => {
        db.getUsers().then(setUsers);
    }, []);

    const handleRoleChange = async (userId: string, newRole: Role) => {
        const user = users.find(u => u.id === userId);
        if (!user) return;
        
        try {
            const updated = { ...user, role: newRole };
            await db.updateUser(updated);
            setUsers(users.map(u => u.id === userId ? updated : u));
            showNotification('Permissions updated successfully', 'success');
        } catch (e) {
            showNotification('Failed to update role', 'error');
        }
    };

    if (currentUser?.role !== 'Admin') {
        return (
            <div className="flex flex-col items-center justify-center h-[50vh] text-center">
                <Shield size={48} className="text-gray-300 mb-4" />
                <h2 className="text-xl font-bold text-gray-700 dark:text-gray-300">Access Restricted</h2>
                <p className="text-gray-500 mt-2 mb-6">You need Admin privileges to view this page.</p>
                <Button onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold dark:text-white flex items-center gap-2">
                        <Shield className="text-primary-600" />
                        User Permissions
                    </h1>
                    <p className="text-sm text-gray-500">Manage user roles and access levels.</p>
                </div>
            </div>

            <Card className="p-0 overflow-hidden shadow-md">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-medium border-b border-gray-200 dark:border-gray-700">
                            <tr>
                                <th className="p-4">User Profile</th>
                                <th className="p-4">Current Role</th>
                                <th className="p-4">Access Capabilities</th>
                                <th className="p-4 text-right">Assign Role</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-900">
                            {users.map(u => (
                                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden border border-gray-100 dark:border-gray-600">
                                                <img src={u.avatarUrl} alt="" className="w-full h-full object-cover" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-gray-900 dark:text-white">{u.name}</p>
                                                <p className="text-xs text-gray-500">{u.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <Badge color={u.role === 'Admin' ? 'purple' : 'gray'}>{u.role}</Badge>
                                    </td>
                                    <td className="p-4 text-gray-600 dark:text-gray-300">
                                        {u.role === 'Admin' ? (
                                            <div className="flex items-center gap-2 text-green-600 text-xs font-medium bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded w-fit">
                                                <Check size={12} /> Full System Access
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-gray-500 text-xs font-medium bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded w-fit">
                                                <Lock size={12} /> Limited Access
                                            </div>
                                        )}
                                        <p className="text-xs text-gray-400 mt-1">
                                            {u.role === 'Admin' 
                                                ? 'Can manage users, settings, and all data.' 
                                                : 'Can view/edit own leads and public data.'}
                                        </p>
                                    </td>
                                    <td className="p-4 text-right">
                                        <select 
                                            className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-xs font-medium shadow-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent cursor-pointer"
                                            value={u.role}
                                            onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                                            disabled={u.id === currentUser.id}
                                        >
                                            <option value="User">User</option>
                                            <option value="Admin">Admin</option>
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};