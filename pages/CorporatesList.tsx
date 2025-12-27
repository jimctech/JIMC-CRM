import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Plus, Mail, Phone, MapPin, Search } from 'lucide-react';
import { db } from '../services/db';
import { Corporate, Lead } from '../types';
import { Card, Input, Button, Badge } from '../components/UI';
import { NotificationContext } from '../context';

export const CorporatesList = () => {
    const [corporates, setCorporates] = useState<Corporate[]>([]);
    const [leads, setLeads] = useState<Lead[]>([]);
    const [search, setSearch] = useState('');
    const { showNotification } = useContext(NotificationContext);
    const navigate = useNavigate();

    useEffect(() => {
        const loadData = async () => {
            const [c, l] = await Promise.all([db.getCorporates(), db.getLeads()]);
            setCorporates(c);
            setLeads(l);
        };
        loadData();
    }, []);

    const filtered = corporates.filter(c => 
        c.name.toLowerCase().includes(search.toLowerCase()) || 
        c.industry?.toLowerCase().includes(search.toLowerCase())
    );

    const getLeadCount = (corpId: string) => {
        return leads.filter(l => l.corporateId === corpId).length;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-4 justify-between md:items-center">
                <div>
                    <h1 className="text-2xl font-bold dark:text-white flex items-center gap-2">
                        <Building2 className="text-cyan-600" />
                        Corporates
                    </h1>
                    <p className="text-sm text-gray-500">Manage corporate profiles and track their leads.</p>
                </div>
                <div className="flex gap-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                        <Input 
                            placeholder="Search corporates..." 
                            className="pl-10 w-full md:w-64" 
                            value={search} 
                            onChange={e => setSearch(e.target.value)} 
                        />
                    </div>
                    <Link to="/corporates/new">
                        <Button className="bg-cyan-600 hover:bg-cyan-700">
                            <Plus size={18} /> <span className="hidden sm:inline">Add Corporate</span>
                        </Button>
                    </Link>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map(corp => {
                    const leadCount = getLeadCount(corp.id);
                    return (
                        <Link key={corp.id} to={`/corporates/${corp.id}`}>
                            <Card className="hover:shadow-lg transition-all border border-cyan-100 dark:border-cyan-900/30 group cursor-pointer relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-0">
                                    <div className="bg-cyan-100 dark:bg-cyan-900 text-cyan-700 dark:text-cyan-300 text-xs font-bold px-3 py-1 rounded-bl-xl">
                                        {corp.industry || 'General'}
                                    </div>
                                </div>
                                
                                <div className="mb-4 pr-12">
                                    <h3 className="font-bold text-lg dark:text-white group-hover:text-cyan-600 transition-colors truncate">{corp.name}</h3>
                                    <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                                        <MapPin size={12} />
                                        <span className="truncate">{corp.address || 'No address'}</span>
                                    </div>
                                </div>

                                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                                    <div className="flex items-center gap-2">
                                        <Mail size={14} className="text-gray-400"/>
                                        <span className="truncate">{corp.email || '-'}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Phone size={14} className="text-gray-400"/>
                                        <span className="truncate">{corp.phone || '-'}</span>
                                    </div>
                                </div>

                                <div className="mt-5 pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center">
                                    <span className="text-xs text-gray-400">Added: {new Date(corp.createdAt).toLocaleDateString()}</span>
                                    <div 
                                        role="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            navigate(`/leads?corporateId=${corp.id}`);
                                        }}
                                        className="hover:scale-105 transition-transform"
                                    >
                                        <Badge color="blue" className="flex items-center gap-1 cursor-pointer hover:bg-blue-200 dark:hover:bg-blue-900">
                                            {leadCount} Leads
                                        </Badge>
                                    </div>
                                </div>
                            </Card>
                        </Link>
                    )
                })}
                {filtered.length === 0 && (
                    <div className="col-span-full py-12 text-center text-gray-500 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
                        <Building2 size={48} className="mx-auto mb-3 opacity-20" />
                        <p>No corporate profiles found.</p>
                        <Link to="/corporates/new" className="text-cyan-600 font-medium hover:underline mt-2 inline-block">Create the first one</Link>
                    </div>
                )}
            </div>
        </div>
    );
};