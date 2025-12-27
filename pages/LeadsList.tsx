
import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Layers, X, Building2, PenTool } from 'lucide-react';
import { db } from '../services/db';
import { Lead } from '../types';
import { Card, Input, Badge, cn, Button } from '../components/UI';

export const LeadsList = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  
  // URL Param Filtering (for Corporate drill-down)
  const [searchParams, setSearchParams] = useSearchParams();
  const corporateIdParam = searchParams.get('corporateId');
  const [corporateName, setCorporateName] = useState('');

  useEffect(() => {
    db.getLeads().then(setLeads);

    // If filtering by corporate, fetch its name for display
    if (corporateIdParam) {
        db.getCorporate(corporateIdParam).then(c => {
            if (c) setCorporateName(c.name);
        });
    } else {
        setCorporateName('');
    }
  }, [corporateIdParam]);

  const clearCorporateFilter = () => {
      setSearchParams({});
      setCorporateName('');
  };

  const filtered = leads.filter(l => 
    (l.name.toLowerCase().includes(search.toLowerCase()) || 
     l.company.toLowerCase().includes(search.toLowerCase()) ||
     (l.leadObjective && l.leadObjective.toLowerCase().includes(search.toLowerCase()))
    ) &&
    (filter === 'All' || l.status === filter) &&
    (!corporateIdParam || l.corporateId === corporateIdParam)
  );

  // Palette of light backgrounds for cards
  const cardVariants = [
    'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800',
    'bg-purple-50 dark:bg-purple-900/20 border-purple-100 dark:border-purple-800',
    'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800',
    'bg-orange-50 dark:bg-orange-900/20 border-orange-100 dark:border-orange-800',
    'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-800',
    'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-100 dark:border-cyan-800',
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4 justify-between md:items-center">
        <h1 className="text-2xl font-bold dark:text-white">Leads</h1>
        <div className="flex gap-2">
           <div className="relative">
             <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
             <Input placeholder="Search..." className="pl-10 w-full md:w-64" value={search} onChange={e => setSearch(e.target.value)} />
           </div>
           <select 
             className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm dark:text-gray-200"
             value={filter}
             onChange={e => setFilter(e.target.value)}
            >
             <option value="All">All Status</option>
             <option value="New">New</option>
             <option value="Contacted">Contacted</option>
             <option value="Follow-up">Follow-up</option>
             <option value="Proposal Sent">Proposal Sent</option>
             <option value="Confirmed">Confirmed</option>
             <option value="Lost">Lost</option>
           </select>
        </div>
      </div>

      {/* Active Filter Banner */}
      {corporateIdParam && (
          <div className="bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-100 dark:border-cyan-800 rounded-lg p-3 flex items-center justify-between animate-in slide-in-from-top-2">
              <div className="flex items-center gap-2 text-cyan-800 dark:text-cyan-300">
                  <Building2 size={18} />
                  <span className="text-sm font-medium">
                      Showing leads for corporate: <strong>{corporateName || 'Loading...'}</strong>
                  </span>
              </div>
              <button 
                onClick={clearCorporateFilter}
                className="text-cyan-600 hover:text-cyan-800 dark:hover:text-cyan-100 hover:bg-cyan-100 dark:hover:bg-cyan-800/50 p-1 rounded-md transition-colors text-xs flex items-center gap-1"
              >
                  <X size={14} /> Clear Filter
              </button>
          </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((lead, index) => {
          // Cycle through variants based on index
          const variantClass = cardVariants[index % cardVariants.length];

          return (
            <Link key={lead.id} to={`/leads/${lead.id}`}>
              <Card className={cn("hover:shadow-lg transition-all cursor-pointer border p-3", variantClass)}>
                
                {/* Header Row: Name & Status */}
                <div className="flex justify-between items-start mb-2">
                  <div className="min-w-0 pr-2 flex-1">
                    <h3 className="font-bold text-base dark:text-white truncate">{lead.name}</h3>
                    
                    {/* Display Company (Designation) Under Name */}
                    {lead.company && (
                         <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5 flex items-center gap-1">
                             <Building2 size={10} className="shrink-0" /> {lead.company}
                         </p>
                    )}
                  </div>
                  <Badge color={lead.status === 'Confirmed' ? 'green' : lead.status === 'Lost' ? 'red' : lead.status === 'New' ? 'blue' : 'purple'} className="shrink-0 text-[10px] px-2 py-0.5">
                    {lead.status}
                  </Badge>
                </div>
                
                {/* Middle Row: Objective & Lead Type */}
                <div className="flex justify-between items-center gap-3 mt-3 min-h-[24px]">
                    <div className="min-w-0 flex-1">
                        {lead.leadObjective ? (
                             <p className="text-xs font-medium text-purple-700 dark:text-purple-300 truncate flex items-center gap-1.5 bg-white/50 dark:bg-black/20 p-1 rounded-md w-fit max-w-full">
                                 <PenTool size={10} className="shrink-0" /> 
                                 <span>{lead.leadObjective}</span>
                                 {lead.leadObjectiveDetails && (
                                    <>
                                        <span className="text-purple-300 dark:text-purple-600">|</span>
                                        <span className="text-gray-500 dark:text-gray-400 font-normal truncate">
                                           {lead.leadObjectiveDetails}
                                        </span>
                                    </>
                                 )}
                             </p>
                        ) : <div className="h-6"></div>}
                    </div>

                    {lead.leadType && (
                        <div className="shrink-0">
                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider bg-gray-100 dark:bg-gray-800 px-1.5 py-1 rounded border border-gray-200 dark:border-gray-700">
                                {lead.leadType}
                            </span>
                        </div>
                    )}
                </div>
                
                {/* Footer: Value & Priority */}
                <div className="flex justify-between items-end mt-3 pt-2 border-t border-black/5 dark:border-white/5">
                   <div>
                       <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Value</p>
                       <p className="text-xs font-mono font-bold text-gray-700 dark:text-gray-200">
                          {lead.value > 0 ? `OMR ${lead.value.toLocaleString()}` : '-'}
                       </p>
                   </div>

                   <div className="text-right">
                       <div className="flex items-center justify-end gap-1.5 mb-0.5" title={`Priority: ${lead.priority}`}>
                           <span className={cn("w-1.5 h-1.5 rounded-full", lead.priority === 'High' ? 'bg-red-500' : lead.priority === 'Medium' ? 'bg-yellow-500' : 'bg-green-500')} />
                           <span className="text-[9px] uppercase font-bold text-gray-500">{lead.priority}</span>
                       </div>
                       <p className="text-[9px] text-gray-400">
                          {lead.lastContactedAt ? new Date(lead.lastContactedAt).toLocaleDateString(undefined, {month:'short', day:'numeric'}) : 'No contact'}
                       </p>
                   </div>
                </div>
              </Card>
            </Link>
          );
        })}
        {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center text-gray-500">
                <Layers size={48} className="mx-auto mb-3 opacity-20" />
                <p>No leads found matching your criteria.</p>
                {corporateIdParam && (
                    <Button variant="outline" size="sm" onClick={clearCorporateFilter} className="mt-4">
                        View All Leads
                    </Button>
                )}
            </div>
        )}
      </div>
    </div>
  );
};
