import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Save, User as UserIcon, Mail, Phone, Shield, Lock, RefreshCw, Trash2, AlertTriangle, Key, Eye, EyeOff } from 'lucide-react';
import { db } from '../services/db';
import { authService } from '../services/auth';
import { User, Role } from '../types';
import { Card, Input, Button, cn } from '../components/UI';
import { AuthContext, NotificationContext } from '../context';

export const UserForm = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = id && id !== 'new';
    
    const { user: currentUser } = useContext(AuthContext);
    const { showNotification } = useContext(NotificationContext);

    const [isLoading, setIsLoading] = useState(false);
    
    // Form State
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [role, setRole] = useState<Role>('User');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [pin, setPin] = useState('');

    // Password State
    const [newPassword, setNewPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (isEditMode && id) {
            // Load User Data
            db.getUsers().then(users => {
                const target = users.find(u => u.id === id);
                if (target) {
                    setName(target.name);
                    setEmail(target.email);
                    setPhone(target.phone || '');
                    setRole(target.role);
                    setAvatarUrl(target.avatarUrl || '');
                    setPin(target.pin || '');

                    // Pre-fill password if available from DB (Demo column)
                    if (target.password) {
                        setNewPassword(target.password);
                    }
                } else {
                    showNotification('User not found', 'error');
                    navigate('/users');
                }
            });
        }
    }, [id, isEditMode, navigate]);

    const handleGenerateAvatar = () => {
        if (name) {
            setAvatarUrl(`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !email) return;
        
        // Trim Inputs
        const cleanEmail = email.trim().toLowerCase();
        
        // Basic Validation
        if (!isEditMode && !newPassword) {
            showNotification('Password is required for new users', 'error');
            return;
        }

        setIsLoading(true);

        try {
            const userData: User = {
                id: (isEditMode && id) ? id : Math.random().toString(36).substr(2, 9),
                name: name.trim(),
                email: cleanEmail,
                phone: phone.trim(),
                role,
                avatarUrl: avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
                pin,
                password: newPassword || undefined // Save plain text password to DB for demo functionality
            };

            // 1. Update Profile Data in DB (Cloud)
            if (isEditMode) {
                await db.updateUser(userData);
            } else {
                await db.createUser(userData);
            }

            // 2. Attempt to update real cloud auth if editing self
            if (newPassword && currentUser?.id === userData.id) {
                await authService.updatePassword(newPassword);
            }

            showNotification(isEditMode ? 'User profile updated successfully' : 'User profile created successfully', 'success');
            navigate('/users');
        } catch (error: any) {
            console.error(error);
            showNotification(error.message || 'Failed to save user', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!isEditMode || !id) return;
        if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            const error = await db.deleteUser(id);
            if (error) {
                showNotification(error, 'error');
            } else {
                showNotification('User deleted', 'success');
                navigate('/users');
            }
        }
    };

    const isAdmin = currentUser?.role === 'Admin';
    const canEdit = isAdmin || currentUser?.id === id;

    if (!canEdit && isEditMode) {
        return (
            <div className="p-8 text-center">
                <h2 className="text-xl font-bold text-red-500">Access Denied</h2>
                <p className="text-gray-500 mt-2">You do not have permission to edit this user.</p>
                <Button className="mt-4" onClick={() => navigate('/users')}>Go Back</Button>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto pb-20">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-900 pt-4 pb-4 mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <button onClick={() => navigate('/users')} className="p-2 -ml-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full text-gray-600 dark:text-gray-300">
                     <ChevronLeft size={24} />
                   </button>
                   <h1 className="text-xl font-bold dark:text-white">
                       {isEditMode ? 'Edit User & Role' : 'Add New Team Member'}
                   </h1>
                </div>
                <div className="flex gap-2">
                    {isEditMode && isAdmin && currentUser?.id !== id && (
                        <Button variant="danger" onClick={handleDelete}>
                            <Trash2 size={18} />
                        </Button>
                    )}
                    <Button onClick={handleSubmit} disabled={isLoading}>
                        <Save size={18} />
                        <span>Save Profile</span>
                    </Button>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                
                {!isEditMode && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 p-4 rounded-xl flex items-start gap-3">
                        <AlertTriangle className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" size={20} />
                        <div className="text-sm text-blue-800 dark:text-blue-200">
                            <p className="font-bold mb-1">Important Account Note</p>
                            <p>
                                Creating a user here sets up their <strong>CRM Profile & Role</strong>. 
                                They can log in immediately using the password you set below.
                            </p>
                        </div>
                    </div>
                )}

                {/* Profile Section */}
                <Card className="p-6 space-y-6">
                    <h3 className="text-lg font-bold dark:text-white border-b border-gray-100 dark:border-gray-700 pb-3 mb-4">
                        Personal Information
                    </h3>

                    {/* Avatar */}
                    <div className="flex items-center gap-6">
                        <div className="relative group cursor-pointer" onClick={handleGenerateAvatar}>
                            <img 
                                src={avatarUrl || `https://ui-avatars.com/api/?name=${name || 'User'}`} 
                                className="w-20 h-20 rounded-full bg-gray-200 object-cover border-4 border-white dark:border-gray-700 shadow-sm"
                                alt="Avatar"
                            />
                            <div className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <RefreshCw className="text-white" size={20} />
                            </div>
                        </div>
                        <div className="flex-1">
                             <label className="block text-sm font-medium mb-1 dark:text-gray-300">Avatar URL</label>
                             <div className="flex gap-2">
                                <Input 
                                    value={avatarUrl}
                                    onChange={e => setAvatarUrl(e.target.value)}
                                    placeholder="https://..."
                                    className="text-xs font-mono"
                                />
                                <Button type="button" variant="secondary" size="sm" onClick={handleGenerateAvatar}>
                                    Generate
                                </Button>
                             </div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Full Name <span className="text-red-500">*</span></label>
                            <div className="relative">
                                <UserIcon size={16} className="absolute left-3 top-2.5 text-gray-400" />
                                <Input 
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    placeholder="e.g. Sarah Smith"
                                    className="pl-9"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Role / Permission</label>
                            <div className="relative">
                                <Shield size={16} className="absolute left-3 top-2.5 text-gray-400" />
                                <select 
                                    className="w-full pl-9 pr-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:opacity-70"
                                    value={role}
                                    onChange={e => setRole(e.target.value as Role)}
                                    disabled={!isAdmin}
                                >
                                    <option value="User">User (Standard Access)</option>
                                    <option value="Admin">Admin (Full Access)</option>
                                </select>
                            </div>
                            {!isAdmin && <p className="text-xs text-gray-400 mt-1">Only Admins can change roles.</p>}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Email Address <span className="text-red-500">*</span></label>
                        <div className="relative">
                            <Mail size={16} className="absolute left-3 top-2.5 text-gray-400" />
                            <Input 
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="sarah@company.com"
                                className="pl-9"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Phone Number</label>
                        <div className="relative">
                            <Phone size={16} className="absolute left-3 top-2.5 text-gray-400" />
                            <Input 
                                type="tel"
                                value={phone}
                                onChange={e => setPhone(e.target.value)}
                                placeholder="+1 (555) 123-4567"
                                className="pl-9"
                            />
                        </div>
                    </div>
                </Card>

                {/* Security Section */}
                <Card className="p-6 space-y-4 bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800">
                    <h3 className="text-lg font-bold dark:text-amber-100 border-b border-amber-200 dark:border-amber-800 pb-3 mb-2 flex items-center gap-2">
                        <Lock size={20} className="text-amber-600" /> Security & Access
                    </h3>
                    
                    <div>
                        <label className="block text-sm font-medium mb-1 dark:text-amber-100">Quick Access PIN</label>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                            Set a 4-digit PIN for quick login on shared devices.
                        </p>
                        <Input 
                            value={pin}
                            onChange={e => {
                                const val = e.target.value.replace(/\D/g, '').substring(0, 4);
                                setPin(val);
                            }}
                            placeholder="e.g. 1234"
                            className="font-mono tracking-widest w-32 text-center"
                            inputMode="numeric"
                            type="text"
                        />
                    </div>

                    {/* Password Management */}
                    <div className="pt-4 border-t border-amber-200 dark:border-amber-800 mt-4">
                        <h4 className="font-bold text-sm text-amber-800 dark:text-amber-200 mb-3 flex items-center gap-2">
                            <Key size={14} /> Password Management
                        </h4>
                        
                        <div className="space-y-2">
                            <label className="block text-xs text-gray-600 dark:text-gray-400">
                                {isAdmin && currentUser?.id !== id ? "Set User Password" : "New Password"}
                            </label>
                            
                            <div className="relative">
                                <Input 
                                    type={showPassword ? "text" : "password"}
                                    placeholder={isEditMode ? "Enter to change..." : "Required"}
                                    value={newPassword}
                                    onChange={e => setNewPassword(e.target.value)}
                                    className="bg-white dark:bg-gray-800 pr-10"
                                />
                                <button 
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                                    title={showPassword ? "Hide Password" : "Show Password"}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            
                            <p className="text-[10px] text-gray-500">
                                {isEditMode ? "Leave blank to keep current password. " : "User needs this to log in."}
                                Changes apply immediately upon saving.
                            </p>
                        </div>
                    </div>
                </Card>

            </form>
        </div>
    );
};