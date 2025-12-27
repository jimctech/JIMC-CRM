import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Shield, Phone, Mail, Lock, AlertCircle, Trash2 } from 'lucide-react';
import { db } from '../services/db';
import { AuthContext, NotificationContext } from '../context';
import { Card, Button, cn, Badge } from '../components/UI';
import { User } from '../types';

export const Team = () => {
    const { user: authUser } = useContext(AuthContext);
    const { showNotification } = useContext(NotificationContext);
    const [users, setUsers] = useState<User[]>([]);
    
    const isAdmin = authUser?.role === 'Admin';

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        const allUsers = await db.getUsers();
        setUsers(allUsers);
    };

    const handleDelete = async (userId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        
        if (!isAdmin) {
            showNotification('Only admins can delete users', 'error');
            return;
        }

        if (window.confirm('Are you sure you want to delete this team member? This action cannot be undone.')) {
            const error = await db.deleteUser(userId);
            
            if (error) {
                showNotification(`Failed to delete user: ${error}`, 'error');
            } else {
                setUsers(prev => prev.filter(u => u.id !== userId));
                showNotification('User deleted successfully', 'success');
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold dark:text-white">User Roles & Management</h1>
                    <p className="text-sm text-gray-500">
                        {isAdmin ? 'Manage users, assign roles, and handle security.' : 'View team members and manage your profile.'}
                    </p>
                </div>
                {isAdmin && (
                    <Link to="/users/new">
                        <Button>
                            <Plus size={18} /> Add Member
                        </Button>
                    </Link>
                )}
            </div>
            
            {!isAdmin && (
                <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 p-4 rounded-lg flex items-center gap-3">
                    <AlertCircle size={20} />
                    <span className="text-sm">You are viewing this page as a <strong>User</strong>. You can only edit your own profile. Contact an Admin to add members or change roles.</span>
                </div>
            )}

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {users.map(u => {
                    const isMe = u.id === authUser?.id;
                    const canEdit = isAdmin || isMe;
                    const canDelete = isAdmin && !isMe;

                    return (
                        <Card key={u.id} className={cn(
                            "p-0 overflow-hidden group hover:shadow-lg transition-all duration-300 border-t-4",
                            isMe ? "border-t-green-500 ring-2 ring-green-500/10" : "border-t-primary-500"
                        )}>
                            <div className="p-6">
                                <div className="flex items-start justify-between">
                                    <div className="flex gap-4">
                                        <div className="relative">
                                            <img src={u.avatarUrl} className="w-16 h-16 rounded-xl object-cover bg-gray-100 dark:bg-gray-700" alt={u.name} />
                                            <div className={cn("absolute -bottom-2 -right-2 p-1 rounded-full border-2 border-white dark:border-gray-800", u.role === 'Admin' ? 'bg-purple-500 text-white' : 'bg-gray-500 text-white')}>
                                                <Shield size={12} fill="currentColor" />
                                            </div>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg dark:text-white leading-tight flex items-center gap-2">
                                                {u.name}
                                                {isMe && <span className="px-1.5 py-0.5 rounded text-[10px] bg-green-100 text-green-700 font-bold uppercase">You</span>}
                                            </h3>
                                            <p className="text-primary-600 font-medium text-sm">{u.role}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="flex gap-1">
                                        {canEdit && (
                                            <Link 
                                                to={`/users/${u.id}`}
                                                className="p-2 text-gray-400 hover:text-primary-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                                title="Edit User"
                                            >
                                                <Pencil size={18} />
                                            </Link>
                                        )}
                                        {canDelete && (
                                            <button 
                                                type="button"
                                                onClick={(e) => handleDelete(u.id, e)}
                                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                                title="Delete User"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="mt-6 space-y-3">
                                    <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
                                        <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-500 shrink-0">
                                            <Mail size={16} />
                                        </div>
                                        <span className="truncate">{u.email}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
                                        <div className="w-8 h-8 rounded-full bg-green-50 dark:bg-green-900/20 flex items-center justify-center text-green-500 shrink-0">
                                            <Phone size={16} />
                                        </div>
                                        <span>{u.phone || 'No phone added'}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
                                        <div className="w-8 h-8 rounded-full bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center text-amber-500 shrink-0">
                                            <Lock size={16} />
                                        </div>
                                        <span className="font-mono">{u.pin ? 'PIN Set: ••••' : 'No PIN configured'}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="px-6 py-3 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-xs text-gray-500">
                                 <span>ID: {u.id.substring(0, 8)}...</span>
                                 <Badge color={u.role === 'Admin' ? 'purple' : 'gray'}>{u.role}</Badge>
                            </div>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
};