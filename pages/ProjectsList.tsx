import React, { useState, useEffect, useContext, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, Filter, Plus, X, Save, User as UserIcon, RefreshCw, Building2, Search } from 'lucide-react';
import { db } from '../services/db';
import { Card, Badge, cn, Button, Input } from '../components/UI';
import { Project, Lead, Corporate, ProjectType } from '../types';
import { AuthContext, NotificationContext } from '../context';

export const ProjectsList = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [corporates, setCorporates] = useState<Corporate[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // New Project Form
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('Fixed');
  const [retainerAmount, setRetainerAmount] = useState('');
  
  // Searchable Dropdown States
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [leadSearchQuery, setLeadSearchQuery] = useState('');
  const [isLeadDropdownOpen, setIsLeadDropdownOpen] = useState(false);
  const leadDropdownRef = useRef<HTMLDivElement>(null);

  const [selectedCorporateId, setSelectedCorporateId] = useState('');
  const [corporateSearchQuery, setCorporateSearchQuery] = useState('');
  const [isCorpDropdownOpen, setIsCorpDropdownOpen] = useState(false);
  const corpDropdownRef = useRef<HTMLDivElement>(null);
  
  const { user } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
      loadProjects();
      loadLeads();
      loadCorporates();
      
      // Check for navigation state to open add modal
      if (location.state?.openAdd) {
          setIsModalOpen(true);
          // Clear state
          navigate(location.pathname, { replace: true, state: {} });
      }
  }, [location]);

  // Handle outside clicks for dropdowns
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (leadDropdownRef.current && !leadDropdownRef.current.contains(event.target as Node)) {
              setIsLeadDropdownOpen(false);
          }
          if (corpDropdownRef.current && !corpDropdownRef.current.contains(event.target as Node)) {
              setIsCorpDropdownOpen(false);
          }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadProjects = () => db.getProjects().then(setProjects);
  const loadLeads = () => db.getLeads().then(setLeads);
  const loadCorporates = () => db.getCorporates().then(setCorporates);

  const handleCreateProject = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newName || !newDeadline) return;

      const newProj = await db.addProject({
          name: newName,
          description: newDesc,
          status: 'Planning',
          deadline: newDeadline,
          ownerId: user?.id || 'unknown',
          leadId: selectedLeadId || undefined,
          corporateId: selectedCorporateId || undefined,
          projectType,
          retainerAmount: projectType === 'Retainer' ? parseFloat(retainerAmount) : undefined
      });
      
      showNotification('Project created successfully', 'success');
      
      if (user) {
         await db.addNotification({
             userId: user.id,
             type: 'Project',
             title: 'Project Created',
             message: `You created project "${newName}" successfully.`,
             link: `/projects/${newProj.id}`
         });
      }

      setIsModalOpen(false);
      setNewName('');
      setNewDesc('');
      setNewDeadline('');
      setSelectedLeadId('');
      setLeadSearchQuery('');
      setSelectedCorporateId('');
      setCorporateSearchQuery('');
      setProjectType('Fixed');
      setRetainerAmount('');
      loadProjects();
  };

  const filtered = projects.filter(p => statusFilter === 'All' || p.status === statusFilter);

  // Filter lists for dropdowns
  const filteredLeads = leads.filter(l => 
      l.name.toLowerCase().includes(leadSearchQuery.toLowerCase()) || 
      (l.company && l.company.toLowerCase().includes(leadSearchQuery.toLowerCase()))
  );

  const filteredCorporates = corporates.filter(c => 
      c.name.toLowerCase().includes(corporateSearchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between md:items-center">
        <h1 className="text-2xl font-bold dark:text-white">Projects</h1>
        <div className="flex items-center gap-2">
            <Button onClick={() => setIsModalOpen(true)} size="sm" className="md:hidden">
                <Plus size={16} /> New
            </Button>
            <div className="flex items-center gap-2">
                <Filter size={18} className="text-gray-400" />
                <select 
                  className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Projects</option>
                  <option value="Planning">Planning</option>
                  <option value="Active">Active</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
            </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map(project => (
          <Link key={project.id} to={`/projects/${project.id}`}>
            <Card className="p-5 flex flex-col justify-between h-full hover:border-primary-400 dark:hover:border-primary-600 transition-colors cursor-pointer group relative">
              
              {project.projectType === 'Retainer' && (
                  <div className="absolute top-0 right-0 p-0">
                      <div className="bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold px-2 py-1 rounded-bl-lg rounded-tr-xl flex items-center gap-1">
                          <RefreshCw size={10} /> Monthly Retainer
                      </div>
                  </div>
              )}

              <div>
                <div className="flex justify-between items-start mb-2 pr-20">
                  <h3 className="font-bold text-lg dark:text-white group-hover:text-primary-600 transition-colors truncate w-full">{project.name}</h3>
                </div>
                <div className="flex items-center gap-2 mb-3">
                     <Badge color={project.status === 'Active' ? 'green' : project.status === 'Planning' ? 'blue' : project.status === 'Completed' ? 'gray' : 'yellow'}>
                        {project.status}
                     </Badge>
                     {project.projectType === 'Retainer' && project.retainerAmount && (
                         <span className="text-xs font-mono font-medium text-indigo-600 dark:text-indigo-400">
                            {project.retainerAmount.toLocaleString()} OMR/mo
                         </span>
                     )}
                </div>
                <p className="text-sm text-gray-500 mb-4 line-clamp-2">{project.description}</p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1 text-gray-500">
                    <span>Task Progress</span>
                    <span>{project.tasksTotal > 0 ? Math.round((project.tasksCompleted / project.tasksTotal) * 100) : 0}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      className={cn("h-2 rounded-full transition-all", project.status === 'Completed' ? 'bg-green-500' : project.projectType === 'Retainer' ? 'bg-indigo-500' : 'bg-primary-600')}
                      style={{ width: `${project.tasksTotal > 0 ? (project.tasksCompleted / project.tasksTotal) * 100 : 0}%` }} 
                    />
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs text-gray-500">
                  <span className={cn("flex items-center gap-1", new Date(project.deadline) < new Date() && project.status !== 'Completed' ? "text-red-500 font-medium" : "")}>
                    <CalendarIcon size={12}/> 
                    {project.projectType === 'Retainer' ? 'Billing: ' : 'Deadline: '} 
                    {new Date(project.deadline).toLocaleDateString()}
                  </span>
                  <span>{project.ownerId === user?.id ? 'Me' : 'Team'}</span>
                </div>
              </div>
            </Card>
          </Link>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full py-12 text-center text-gray-500 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            No projects found matching the selected filter.
            <div className="mt-4">
               <Button variant="outline" onClick={() => setIsModalOpen(true)}>Create Project</Button>
            </div>
          </div>
        )}
      </div>

       {/* Create Project Modal */}
       {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
                <Card className="w-full max-w-md p-6 relative animate-in zoom-in-95 duration-200 my-8">
                    <button 
                        onClick={() => setIsModalOpen(false)}
                        className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                        <X size={20} />
                    </button>
                    
                    <h2 className="text-xl font-bold mb-6 dark:text-white">New Project</h2>
                    
                    <form onSubmit={handleCreateProject} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Project Type</label>
                            <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
                                <button
                                    type="button"
                                    onClick={() => setProjectType('Fixed')}
                                    className={cn(
                                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-all",
                                        projectType === 'Fixed' 
                                            ? "bg-white dark:bg-gray-600 shadow text-primary-600 dark:text-white" 
                                            : "text-gray-500 dark:text-gray-400 hover:text-gray-700"
                                    )}
                                >
                                    Fixed One-off
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setProjectType('Retainer')}
                                    className={cn(
                                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-all",
                                        projectType === 'Retainer' 
                                            ? "bg-white dark:bg-gray-600 shadow text-indigo-600 dark:text-white" 
                                            : "text-gray-500 dark:text-gray-400 hover:text-gray-700"
                                    )}
                                >
                                    Monthly Retainer
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Project Name <span className="text-red-500">*</span></label>
                            <Input 
                                value={newName}
                                onChange={e => setNewName(e.target.value)}
                                placeholder={projectType === 'Retainer' ? "e.g. Social Media Management" : "e.g. Website Redesign"}
                                required
                            />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Description</label>
                            <Input 
                                value={newDesc}
                                onChange={e => setNewDesc(e.target.value)}
                                placeholder="Brief overview..."
                            />
                        </div>

                        {projectType === 'Retainer' && (
                             <div>
                                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Monthly Amount (OMR)</label>
                                <Input 
                                    type="number"
                                    value={retainerAmount}
                                    onChange={e => setRetainerAmount(e.target.value)}
                                    placeholder="0.00"
                                    min="0"
                                    step="0.01"
                                />
                            </div>
                        )}

                        {/* Searchable Lead Dropdown */}
                        <div className="relative" ref={leadDropdownRef}>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Link to Lead (Optional)</label>
                            <div className="relative">
                                <UserIcon size={16} className="absolute left-3 top-2.5 text-gray-400 pointer-events-none z-10" />
                                <Input
                                    value={leadSearchQuery}
                                    onChange={(e) => {
                                        setLeadSearchQuery(e.target.value);
                                        setIsLeadDropdownOpen(true);
                                        if (e.target.value === '') setSelectedLeadId('');
                                    }}
                                    onFocus={() => setIsLeadDropdownOpen(true)}
                                    placeholder="Search lead..."
                                    className="pl-9"
                                />
                                {selectedLeadId && !leadSearchQuery && (
                                    <button 
                                        type="button" 
                                        onClick={() => { setSelectedLeadId(''); setLeadSearchQuery(''); }} 
                                        className="absolute right-2 top-2.5 text-gray-400 hover:text-red-500"
                                    >
                                        <X size={14} />
                                    </button>
                                )}
                                {isLeadDropdownOpen && (
                                    <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                                         {filteredLeads.length > 0 ? (
                                             filteredLeads.map(lead => (
                                                <div
                                                    key={lead.id}
                                                    className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm border-b border-gray-50 dark:border-gray-700/50 last:border-none"
                                                    onClick={() => {
                                                        setSelectedLeadId(lead.id);
                                                        setLeadSearchQuery(lead.name);
                                                        setIsLeadDropdownOpen(false);
                                                    }}
                                                >
                                                    <div className="font-medium dark:text-gray-200">{lead.name}</div>
                                                    {lead.company && <div className="text-xs text-gray-500 truncate">{lead.company}</div>}
                                                </div>
                                             ))
                                         ) : (
                                             <div className="px-4 py-3 text-sm text-gray-400 text-center">No leads found</div>
                                         )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Searchable Corporate Dropdown */}
                        <div className="relative" ref={corpDropdownRef}>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Link to Corporate (Optional)</label>
                            <div className="relative">
                                <Building2 size={16} className="absolute left-3 top-2.5 text-gray-400 pointer-events-none z-10" />
                                <Input
                                    value={corporateSearchQuery}
                                    onChange={(e) => {
                                        setCorporateSearchQuery(e.target.value);
                                        setIsCorpDropdownOpen(true);
                                        if (e.target.value === '') setSelectedCorporateId('');
                                    }}
                                    onFocus={() => setIsCorpDropdownOpen(true)}
                                    placeholder="Search corporate..."
                                    className="pl-9"
                                />
                                {selectedCorporateId && !corporateSearchQuery && (
                                    <button 
                                        type="button" 
                                        onClick={() => { setSelectedCorporateId(''); setCorporateSearchQuery(''); }} 
                                        className="absolute right-2 top-2.5 text-gray-400 hover:text-red-500"
                                    >
                                        <X size={14} />
                                    </button>
                                )}
                                {isCorpDropdownOpen && (
                                    <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                                         {filteredCorporates.length > 0 ? (
                                             filteredCorporates.map(corp => (
                                                <div
                                                    key={corp.id}
                                                    className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm border-b border-gray-50 dark:border-gray-700/50 last:border-none"
                                                    onClick={() => {
                                                        setSelectedCorporateId(corp.id);
                                                        setCorporateSearchQuery(corp.name);
                                                        setIsCorpDropdownOpen(false);
                                                    }}
                                                >
                                                    <div className="font-medium dark:text-gray-200">{corp.name}</div>
                                                    {corp.industry && <div className="text-xs text-gray-500 truncate">{corp.industry}</div>}
                                                </div>
                                             ))
                                         ) : (
                                             <div className="px-4 py-3 text-sm text-gray-400 text-center">No corporates found</div>
                                         )}
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
                                {projectType === 'Retainer' ? 'Next Billing Date' : 'Deadline'} <span className="text-red-500">*</span>
                            </label>
                            <Input 
                                type="date"
                                value={newDeadline}
                                onChange={e => setNewDeadline(e.target.value)}
                                required
                            />
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit">
                                <Save size={18} />
                                Create Project
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        )}
    </div>
  );
};
