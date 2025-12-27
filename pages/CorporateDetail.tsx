import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ChevronLeft, Save, Trash2, Building2, MapPin, Mail, Phone, Briefcase, Plus, X, User as UserIcon, Calendar, ArrowRight, FileText, Upload, Lock, ExternalLink, Eye, EyeOff, Copy } from 'lucide-react';
import { db } from '../services/db';
import { Corporate, CorporateContact, CorporateCredential, Lead } from '../types';
import { Card, Input, Button, Badge, cn } from '../components/UI';
import { NotificationContext, AuthContext } from '../context';

export const CorporateDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditMode = id && id !== 'new';
    const { showNotification } = useContext(NotificationContext);
    const { user } = useContext(AuthContext);

    // Corporate Fields
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [industry, setIndustry] = useState('');
    
    // Contacts & Leads
    const [contacts, setContacts] = useState<CorporateContact[]>([]);
    const [leads, setLeads] = useState<Lead[]>([]);
    
    // Documents & Credentials
    const [documents, setDocuments] = useState<string[]>([]);
    const [credentials, setCredentials] = useState<CorporateCredential[]>([]);
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    
    // UI State for Credential visibility
    const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (isEditMode && id) {
            // Load Corporate Details
            db.getCorporate(id).then(c => {
                if (c) {
                    setName(c.name);
                    setEmail(c.email || '');
                    setPhone(c.phone || '');
                    setAddress(c.address || '');
                    setIndustry(c.industry || '');
                    setContacts(c.contacts || []);
                    setDocuments(c.documents || []);
                    setCredentials(c.credentials || []);
                }
            });

            // Load Linked Leads
            db.getLeads().then(allLeads => {
                setLeads(allLeads.filter(l => l.corporateId === id));
            });
        }
    }, [id, isEditMode]);

    // --- Contact Person Handlers ---

    const addContact = () => {
        const newContact: CorporateContact = {
            id: Math.random().toString(36).substr(2, 9),
            name: '',
            designation: '',
            email: '',
            phone: ''
        };
        setContacts([...contacts, newContact]);
    };

    const removeContact = (contactId: string) => {
        setContacts(contacts.filter(c => c.id !== contactId));
    };

    const updateContact = (contactId: string, field: keyof CorporateContact, value: string) => {
        setContacts(contacts.map(c => 
            c.id === contactId ? { ...c, [field]: value } : c
        ));
    };

    // --- Credential Handlers ---

    const addCredential = () => {
        const newCred: CorporateCredential = {
            id: Math.random().toString(36).substr(2, 9),
            title: '',
            username: '',
            password: '',
            url: ''
        };
        setCredentials([...credentials, newCred]);
    };

    const removeCredential = (credId: string) => {
        if (confirm("Are you sure you want to delete this credential?")) {
            setCredentials(credentials.filter(c => c.id !== credId));
        }
    };

    const updateCredential = (credId: string, field: keyof CorporateCredential, value: string) => {
        setCredentials(credentials.map(c => 
            c.id === credId ? { ...c, [field]: value } : c
        ));
    };
    
    const togglePasswordVisibility = (credId: string) => {
        setVisiblePasswords(prev => ({
            ...prev,
            [credId]: !prev[credId]
        }));
    };
    
    const copyToClipboard = (text: string) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        showNotification('Copied to clipboard', 'success');
    };

    // --- Document Handlers ---
    
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        setIsUploading(true);
        try {
            const url = await db.uploadFile(file);
            setDocuments([...documents, url]);
            showNotification('Document uploaded', 'success');
        } catch (err: any) {
            showNotification(err.message || 'Upload failed', 'error');
        } finally {
            setIsUploading(false);
        }
    };

    const removeDocument = (urlToDelete: string) => {
        if (confirm('Delete this document?')) {
            setDocuments(documents.filter(d => d !== urlToDelete));
        }
    };

    const getFileName = (url: string) => {
        if (!url) return 'Document';
        if (url.startsWith('data:')) {
            const header = url.split(',')[0];
            const match = header.match(/name=([^;]+)/);
            if (match && match[1]) return decodeURIComponent(match[1]);
            return 'file';
        }
        try {
            const decoded = decodeURIComponent(url);
            const parts = decoded.split('/');
            const filename = parts[parts.length - 1];
            return filename.replace(/^\d+_+/, '');
        } catch (e) {
            return 'Document';
        }
    };
    
    const handleDocumentClick = (e: React.MouseEvent, url: string) => {
        if (url.startsWith('data:')) {
            e.preventDefault();
            try {
                const byteString = atob(url.split(',')[1]);
                const mimeString = url.split(',')[0].split(':')[1].split(';')[0];
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) {
                    ia[i] = byteString.charCodeAt(i);
                }
                const blob = new Blob([ab], { type: mimeString });
                const blobUrl = URL.createObjectURL(blob);
                window.open(blobUrl, '_blank');
            } catch (err) {
                window.open(url, '_blank');
            }
        }
    };

    // --- Save & Delete Handlers ---

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;
        setIsSubmitting(true);

        try {
            const data = { 
                name, email, phone, address, industry, 
                contacts, documents, credentials 
            };
            
            if (isEditMode && id) {
                await db.updateCorporate({ ...data, id, createdAt: new Date().toISOString() }); 
                showNotification('Corporate profile updated', 'success');
            } else {
                await db.addCorporate(data);
                showNotification('Corporate profile created', 'success');
            }
            navigate('/corporates');
        } catch (e) {
            console.error(e);
            showNotification('Failed to save profile', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!isEditMode || !id) return;
        if (confirm('Are you sure? This will unlink all associated leads.')) {
            await db.deleteCorporate(id);
            showNotification('Corporate profile deleted', 'success');
            navigate('/corporates');
        }
    };

    const isAdmin = user?.role === 'Admin';

    return (
        <div className="max-w-3xl mx-auto pb-20">
             <div className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-900 pt-4 pb-4 mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Link to="/corporates" className="p-2 -ml-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full text-gray-600 dark:text-gray-300">
                        <ChevronLeft size={24} />
                    </Link>
                    <h1 className="text-xl font-bold dark:text-white">
                        {isEditMode ? 'Edit Corporate Profile' : 'New Corporate Profile'}
                    </h1>
                </div>
                <div className="flex gap-2">
                    {isEditMode && isAdmin && (
                        <Button variant="danger" onClick={handleDelete} type="button">
                            <Trash2 size={18} />
                        </Button>
                    )}
                    <Button onClick={handleSubmit} disabled={isSubmitting || !name}>
                        <Save size={18} />
                        <span>Save</span>
                    </Button>
                </div>
            </div>

            <div className="space-y-6">
                {/* 1. Profile Details */}
                <Card className="p-6 space-y-6">
                    <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-gray-700">
                        <div className="w-16 h-16 bg-cyan-100 dark:bg-cyan-900/30 rounded-full flex items-center justify-center text-cyan-600">
                            <Building2 size={32} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold dark:text-white">Profile Details</h3>
                            <p className="text-sm text-gray-500">Information about the corporate entity.</p>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Corporate Name <span className="text-red-500">*</span></label>
                        <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Acme Industries Ltd." required />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Industry Sector</label>
                             <div className="relative">
                                <Briefcase size={16} className="absolute left-3 top-2.5 text-gray-400" />
                                <Input className="pl-9" value={industry} onChange={e => setIndustry(e.target.value)} placeholder="e.g. Technology, Retail" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Office Location</label>
                            <div className="relative">
                                <MapPin size={16} className="absolute left-3 top-2.5 text-gray-400" />
                                <Input className="pl-9" value={address} onChange={e => setAddress(e.target.value)} placeholder="e.g. London, UK" />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Primary Email</label>
                        <div className="relative">
                            <Mail size={16} className="absolute left-3 top-2.5 text-gray-400" />
                            <Input className="pl-9" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="contact@company.com" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1 dark:text-gray-300">Primary Phone</label>
                         <div className="relative">
                            <Phone size={16} className="absolute left-3 top-2.5 text-gray-400" />
                            <Input className="pl-9" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 234 567 890" />
                        </div>
                    </div>
                </Card>

                {/* 2. Contact Persons */}
                <Card className="p-6 space-y-4">
                    <div className="flex justify-between items-center mb-2">
                         <div>
                            <h3 className="text-lg font-bold dark:text-white">Contact Persons</h3>
                            <p className="text-sm text-gray-500">Key stakeholders and decision makers.</p>
                        </div>
                        <Button onClick={addContact} size="sm" variant="secondary">
                            <Plus size={16} /> Add Person
                        </Button>
                    </div>
                    
                    {contacts.length === 0 && (
                        <div className="p-6 text-center border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg text-gray-400">
                             No contact persons added yet.
                        </div>
                    )}

                    <div className="space-y-4">
                        {contacts.map((contact, index) => (
                            <div key={contact.id} className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-100 dark:border-gray-800 animate-in fade-in slide-in-from-top-2">
                                <div className="flex justify-between items-start mb-3">
                                     <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-cyan-100 dark:bg-cyan-900 text-cyan-700 flex items-center justify-center text-xs font-bold">
                                            {index + 1}
                                        </div>
                                        <span className="text-sm font-bold text-gray-500">Contact Person</span>
                                     </div>
                                     <button onClick={() => removeContact(contact.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                                         <X size={16} />
                                     </button>
                                </div>
                                <div className="grid md:grid-cols-2 gap-3">
                                    <Input 
                                        placeholder="Full Name" 
                                        value={contact.name} 
                                        onChange={e => updateContact(contact.id, 'name', e.target.value)} 
                                        required
                                    />
                                    <Input 
                                        placeholder="Designation / Role" 
                                        value={contact.designation} 
                                        onChange={e => updateContact(contact.id, 'designation', e.target.value)} 
                                    />
                                    <div className="relative">
                                        <Mail size={14} className="absolute left-3 top-3 text-gray-400"/>
                                        <Input 
                                            placeholder="Email" 
                                            value={contact.email} 
                                            onChange={e => updateContact(contact.id, 'email', e.target.value)} 
                                            className="pl-8"
                                        />
                                    </div>
                                    <div className="relative">
                                        <Phone size={14} className="absolute left-3 top-3 text-gray-400"/>
                                        <Input 
                                            placeholder="Phone" 
                                            value={contact.phone} 
                                            onChange={e => updateContact(contact.id, 'phone', e.target.value)} 
                                            className="pl-8"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* 3. Corporate Documents */}
                <Card className="p-6 space-y-4">
                    <div className="flex justify-between items-center mb-2">
                         <div>
                            <h3 className="text-lg font-bold dark:text-white flex items-center gap-2">
                                <FileText size={20} className="text-blue-500" />
                                Corporate Documents
                            </h3>
                            <p className="text-sm text-gray-500">Contracts, agreements, and other files.</p>
                        </div>
                        <div className="relative">
                             <input 
                                type="file" 
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                onChange={handleFileUpload}
                                disabled={isUploading}
                             />
                             <Button size="sm" variant="secondary" disabled={isUploading}>
                                {isUploading ? <span className="animate-spin">⌛</span> : <Upload size={16} />}
                                <span className="ml-2">Upload File</span>
                             </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {documents.map((doc, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700 group">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded">
                                        <FileText size={18} />
                                    </div>
                                    <a 
                                        href={doc} 
                                        onClick={(e) => handleDocumentClick(e, doc)} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-sm font-medium hover:underline truncate dark:text-gray-200"
                                    >
                                        {getFileName(doc)}
                                    </a>
                                </div>
                                <button 
                                    type="button"
                                    onClick={() => removeDocument(doc)}
                                    className="p-1 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}
                        {documents.length === 0 && (
                            <div className="col-span-full py-6 text-center text-gray-400 text-sm italic">
                                No documents uploaded.
                            </div>
                        )}
                    </div>
                </Card>

                {/* 4. Credentials Vault (Role Protected) */}
                <Card className="p-6 space-y-4 border-l-4 border-l-purple-500">
                    <div className="flex justify-between items-center mb-2">
                         <div>
                            <h3 className="text-lg font-bold dark:text-white flex items-center gap-2">
                                <Lock size={20} className="text-purple-500" />
                                Credentials Vault
                            </h3>
                            <p className="text-sm text-gray-500">Store platform logins (Hosting, Socials, etc.)</p>
                        </div>
                        {isAdmin && (
                            <Button onClick={addCredential} size="sm" variant="secondary">
                                <Plus size={16} /> Add Login
                            </Button>
                        )}
                    </div>

                    <div className="space-y-4">
                        {credentials.map((cred) => (
                            <div key={cred.id} className="p-4 bg-white dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm transition-all hover:shadow-md">
                                {/* Header: Title + Delete */}
                                <div className="flex justify-between items-start mb-4">
                                     <div className="flex-1 mr-4">
                                         {isAdmin ? (
                                             <Input 
                                                placeholder="Title (e.g. WordPress Admin)" 
                                                value={cred.title}
                                                onChange={e => updateCredential(cred.id, 'title', e.target.value)}
                                                className="font-bold border-transparent bg-transparent hover:bg-gray-50 dark:hover:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 px-2 -ml-2 transition-colors"
                                             />
                                         ) : (
                                             <h4 className="font-bold text-gray-900 dark:text-white px-2 py-2">{cred.title || 'Untitled Credential'}</h4>
                                         )}
                                     </div>
                                     {isAdmin && (
                                         <button onClick={() => removeCredential(cred.id)} className="text-gray-400 hover:text-red-500 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                                             <Trash2 size={16} />
                                         </button>
                                     )}
                                </div>

                                {/* URL Field - Full Width */}
                                <div className="mb-3 relative">
                                     <ExternalLink size={14} className="absolute left-3 top-2.5 text-gray-400" />
                                     <input 
                                        placeholder="Login URL" 
                                        value={cred.url || ''}
                                        onChange={e => updateCredential(cred.id, 'url', e.target.value)}
                                        readOnly={!isAdmin}
                                        className={cn(
                                            "w-full pl-9 pr-8 py-2 text-sm rounded-lg border outline-none transition-colors",
                                            isAdmin 
                                              ? "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-purple-500" 
                                              : "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 cursor-default"
                                        )}
                                     />
                                     <button 
                                        type="button"
                                        onClick={() => cred.url && window.open(cred.url.startsWith('http') ? cred.url : `https://${cred.url}`, '_blank')}
                                        className="absolute right-2 top-2 text-gray-400 hover:text-purple-600 p-0.5 rounded"
                                        title="Open Link"
                                     >
                                         <ExternalLink size={14} />
                                     </button>
                                </div>
                                
                                {/* Grid: Username & Password */}
                                <div className="grid md:grid-cols-2 gap-3">
                                    {/* Username */}
                                    <div className="relative">
                                        <UserIcon size={14} className="absolute left-3 top-2.5 text-gray-400" />
                                        <input 
                                            placeholder="Username / Email"
                                            value={cred.username}
                                            onChange={e => updateCredential(cred.id, 'username', e.target.value)}
                                            readOnly={!isAdmin}
                                            className={cn(
                                                "w-full pl-9 pr-8 py-2 text-sm rounded-lg border outline-none transition-colors",
                                                isAdmin 
                                                  ? "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-purple-500" 
                                                  : "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 cursor-default"
                                            )}
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => copyToClipboard(cred.username)}
                                            className="absolute right-2 top-2 text-gray-400 hover:text-purple-600 p-0.5 rounded"
                                            title="Copy Username"
                                        >
                                            <Copy size={14} />
                                        </button>
                                    </div>

                                    {/* Password */}
                                    <div className="relative">
                                        <Lock size={14} className="absolute left-3 top-2.5 text-gray-400" />
                                        <input 
                                            type={visiblePasswords[cred.id] ? "text" : "password"}
                                            placeholder="Password"
                                            value={cred.password || ''}
                                            onChange={e => updateCredential(cred.id, 'password', e.target.value)}
                                            readOnly={!isAdmin}
                                            className={cn(
                                                "w-full pl-9 pr-14 py-2 text-sm rounded-lg border outline-none transition-colors",
                                                isAdmin 
                                                  ? "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-purple-500" 
                                                  : "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 cursor-default"
                                            )}
                                        />
                                        <div className="absolute right-2 top-1.5 flex gap-1">
                                            <button 
                                                type="button"
                                                onClick={() => copyToClipboard(cred.password || '')}
                                                className="p-1 text-gray-400 hover:text-purple-600 rounded"
                                                title="Copy Password"
                                            >
                                                <Copy size={14} />
                                            </button>
                                            <button 
                                                type="button"
                                                onClick={() => togglePasswordVisibility(cred.id)}
                                                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded"
                                                title="Toggle Visibility"
                                            >
                                                {visiblePasswords[cred.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {credentials.length === 0 && (
                            <div className="text-center py-4 text-sm text-gray-400">
                                {isAdmin ? 'No credentials saved. Add one above.' : 'No credentials shared.'}
                            </div>
                        )}
                    </div>
                </Card>

                {/* 5. Leads History (View Only) */}
                {isEditMode && (
                    <Card className="p-6">
                         <div className="mb-4">
                            <h3 className="text-lg font-bold dark:text-white">Leads History</h3>
                            <p className="text-sm text-gray-500">Leads generated from this corporate entity.</p>
                        </div>
                        
                        {leads.length === 0 ? (
                            <p className="text-sm text-gray-400">No leads associated with this corporate yet.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500">
                                        <tr>
                                            <th className="p-3 rounded-tl-lg">Contact Person</th>
                                            <th className="p-3">Status</th>
                                            <th className="p-3">Value</th>
                                            <th className="p-3">Date</th>
                                            <th className="p-3 rounded-tr-lg">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {leads.map(lead => (
                                            <tr key={lead.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                                <td className="p-3 font-medium dark:text-white">
                                                    <div className="flex items-center gap-2">
                                                        <UserIcon size={14} className="text-gray-400" />
                                                        {lead.name}
                                                    </div>
                                                    <div className="text-xs text-gray-400 pl-6">{lead.company}</div>
                                                </td>
                                                <td className="p-3">
                                                    <Badge color={lead.status === 'Confirmed' ? 'green' : 'gray'}>{lead.status}</Badge>
                                                </td>
                                                <td className="p-3 font-mono">{lead.value.toLocaleString()}</td>
                                                <td className="p-3 text-gray-500">
                                                    {new Date(lead.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="p-3">
                                                    <Link to={`/leads/${lead.id}`} className="text-cyan-600 hover:underline flex items-center gap-1">
                                                        View <ArrowRight size={12} />
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>
                )}
            </div>
        </div>
    );
};