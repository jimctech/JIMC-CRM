import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Calendar as CalendarIcon, CheckSquare, Plus, Clock, Trash2, User as UserIcon, Link as LinkIcon, Paperclip, FileText, Check, X, Pencil, Save, RefreshCw, Building2, Search, Repeat } from 'lucide-react';
import { db } from '../services/db';
import { Project, Task, Lead, User, TaskTemplate, Corporate, ProjectType, RecurrenceType } from '../types';
import { Card, Badge, Button, Input, cn } from '../components/UI';
import { NotificationContext, AuthContext } from '../context';

export const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showNotification } = useContext(NotificationContext);
  const { user } = useContext(AuthContext);
  
  // Refs for scrolling
  const formRef = useRef<HTMLFormElement>(null);

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [linkedLead, setLinkedLead] = useState<Lead | null>(null);
  const [linkedCorporate, setLinkedCorporate] = useState<Corporate | null>(null);
  
  // Edit Modal & Data
  const [allLeads, setAllLeads] = useState<Lead[]>([]);
  const [allCorporates, setAllCorporates] = useState<Corporate[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  // Edit Form State
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState<Project['status']>('Planning');
  const [editDeadline, setEditDeadline] = useState('');
  const [editProjectType, setEditProjectType] = useState<ProjectType>('Fixed');
  const [editRetainerAmount, setEditRetainerAmount] = useState('');
  
  // Searchable Dropdown States (Edit Modal)
  const [editLeadId, setEditLeadId] = useState('');
  const [leadSearchQuery, setLeadSearchQuery] = useState('');
  const [isLeadDropdownOpen, setIsLeadDropdownOpen] = useState(false);
  const leadDropdownRef = useRef<HTMLDivElement>(null);

  const [editCorporateId, setEditCorporateId] = useState('');
  const [corporateSearchQuery, setCorporateSearchQuery] = useState('');
  const [isCorpDropdownOpen, setIsCorpDropdownOpen] = useState(false);
  const corpDropdownRef = useRef<HTMLDivElement>(null);

  // Task Templates
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [isAddingTemplate, setIsAddingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');

  // Task Form (Add/Edit)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState(''); // Serves as Title
  const [taskDetails, setTaskDetails] = useState('');
  const [assignedUser, setAssignedUser] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceType>('None');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const isAdmin = user?.role === 'Admin';

  const fetchProjectData = async () => {
    if (!id) return;
    const p = await db.getProject(id);
    const t = await db.getTasks(id);
    const u = await db.getUsers();
    const temps = await db.getTaskTemplates();
    const l = await db.getLeads();
    const c = await db.getCorporates();
    
    setProject(p || null);
    setTasks(t);
    setUsers(u);
    setTemplates(temps);
    setAllLeads(l);
    setAllCorporates(c);
    
    if (p?.leadId) {
        const lead = l.find(item => item.id === p.leadId);
        setLinkedLead(lead || null);
    }

    if (p?.corporateId) {
        const corp = c.find(item => item.id === p.corporateId);
        setLinkedCorporate(corp || null);
    }
    
    setLoading(false);
  };

  useEffect(() => {
    fetchProjectData();
  }, [id]);

  // Click outside for Edit Modal Dropdowns
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (leadDropdownRef.current && !leadDropdownRef.current.contains(event.target as Node)) {
              setIsLeadDropdownOpen(false);
          }
          if (corpDropdownRef.current && !corpDropdownRef.current.contains(event.target as Node)) {
              setIsCorpDropdownOpen(false);
          }
      };
      if (isEditModalOpen) {
          document.addEventListener("mousedown", handleClickOutside);
      }
      return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isEditModalOpen]);

  const openEditModal = () => {
      if (!project) return;
      setEditName(project.name);
      setEditDesc(project.description);
      setEditStatus(project.status);
      setEditDeadline(project.deadline ? new Date(project.deadline).toISOString().split('T')[0] : '');
      setEditProjectType(project.projectType);
      setEditRetainerAmount(project.retainerAmount?.toString() || '');
      setEditLeadId(project.leadId || '');
      setEditCorporateId(project.corporateId || '');
      
      // Pre-fill Search Queries
      if (project.leadId) {
          const l = allLeads.find(item => item.id === project.leadId);
          setLeadSearchQuery(l ? l.name : '');
      } else {
          setLeadSearchQuery('');
      }

      if (project.corporateId) {
          const c = allCorporates.find(item => item.id === project.corporateId);
          setCorporateSearchQuery(c ? c.name : '');
      } else {
          setCorporateSearchQuery('');
      }

      setIsEditModalOpen(true);
  };

  const handleUpdateProject = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!project) return;

      const updatedProject: Project = {
          ...project,
          name: editName,
          description: editDesc,
          status: editStatus,
          deadline: editDeadline,
          projectType: editProjectType,
          retainerAmount: editProjectType === 'Retainer' ? parseFloat(editRetainerAmount) : undefined,
          leadId: editLeadId || undefined,
          corporateId: editCorporateId || undefined
      };

      await db.updateProject(updatedProject);
      setProject(updatedProject);
      
      // Update displayed linked entities locally
      if (updatedProject.leadId) {
           const l = allLeads.find(item => item.id === updatedProject.leadId);
           setLinkedLead(l || null);
      } else {
          setLinkedLead(null);
      }

      if (updatedProject.corporateId) {
           const c = allCorporates.find(item => item.id === updatedProject.corporateId);
           setLinkedCorporate(c || null);
      } else {
          setLinkedCorporate(null);
      }

      setIsEditModalOpen(false);
      showNotification('Project updated successfully', 'success');
  };

  const handleStatusChange = async (newStatus: any) => {
    if (project) {
      const updated = { ...project, status: newStatus };
      setProject(updated);
      await db.updateProject(updated);
      showNotification(`Project marked as ${newStatus}`, 'success');
    }
  };
  
  const handleDeleteProject = async () => {
      if (!project) return;
      if (confirm('Are you sure you want to delete this project?')) {
          await db.deleteProject(project.id);
          showNotification('Project deleted successfully', 'success');
          navigate('/projects');
      }
  };

  // ... (Task handling logic omitted for brevity, logic remains same) ...
  const handleSaveTemplate = async () => {
      if (!newTemplateName.trim()) return;
      try {
          const newTemp = await db.addTaskTemplate(newTemplateName.trim());
          if (newTemp) {
              setTemplates([...templates, newTemp].sort((a,b) => a.name.localeCompare(b.name)));
              setSelectedTemplate(newTemp.name); // Auto select
              setNewTemplateName('');
              setIsAddingTemplate(false);
              showNotification('New task option saved', 'success');
          }
      } catch (e: any) {
          showNotification(e.message || 'Failed to save template', 'error');
      }
  };

  const startEditing = (e: React.MouseEvent, task: Task) => {
      e.stopPropagation(); // Prevent toggling if row is clickable
      
      setEditingTaskId(task.id);
      setSelectedTemplate(task.title);
      setTaskDetails(task.details || '');
      setAssignedUser(task.assignedTo || '');
      setRecurrence(task.recurrence || 'None');
      setSelectedFile(null);
      
      // Ensure current title is in templates (if manually added historically or custom)
      if (!templates.find(t => t.name === task.title)) {
          // Use a unique ID to avoid key collisions
          setTemplates(prev => [...prev, { id: `custom-${Date.now()}`, name: task.title }]);
      }

      // Scroll form into view so user knows they are editing
      setTimeout(() => {
          formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
  };

  const cancelEditing = () => {
      setEditingTaskId(null);
      setSelectedTemplate('');
      setTaskDetails('');
      setAssignedUser('');
      setRecurrence('None');
      setSelectedFile(null);
  }

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate || !project) return;

    let attachmentUrl: string | undefined;

    if (selectedFile) {
        setIsUploading(true);
        try {
            attachmentUrl = await db.uploadFile(selectedFile);
        } catch (e: any) {
            showNotification(e.message, 'error');
            setIsUploading(false);
            return;
        }
        setIsUploading(false);
    }

    if (editingTaskId) {
        // UPDATE Existing Task
        try {
            const taskToUpdate = tasks.find(t => t.id === editingTaskId);
            if (!taskToUpdate) return;
            
            const updatedAttachments = attachmentUrl 
                ? [...(taskToUpdate.attachments || []), attachmentUrl] 
                : taskToUpdate.attachments;

            await db.updateTask({
                id: editingTaskId,
                title: selectedTemplate,
                details: taskDetails,
                assignedTo: assignedUser || undefined,
                recurrence: recurrence,
                attachments: updatedAttachments
            });

            setTasks(prev => prev.map(t => t.id === editingTaskId ? {
                ...t,
                title: selectedTemplate,
                details: taskDetails,
                assignedTo: assignedUser || undefined,
                recurrence: recurrence,
                attachments: updatedAttachments
            } : t));
            
            showNotification('Task updated successfully', 'success');
            
            // Notify if reassigned
            if (assignedUser && assignedUser !== taskToUpdate.assignedTo && assignedUser !== user?.id) {
                 await db.addNotification({
                     userId: assignedUser,
                     type: 'Task',
                     title: 'Task Assigned',
                     message: `You have been assigned to task "${selectedTemplate}" in project ${project.name}`,
                     link: `/projects/${project.id}`
                 });
            }

            cancelEditing();
        } catch (e: any) {
            showNotification('Failed to update task', 'error');
        }

    } else {
        // CREATE New Task
        try {
            const task = await db.addTask({ 
                projectId: project.id, 
                title: selectedTemplate, 
                details: taskDetails, 
                isCompleted: false, 
                assignedTo: assignedUser || undefined,
                recurrence: recurrence,
                attachments: attachmentUrl ? [attachmentUrl] : []
            });
            
            if (task) {
                setTasks([...tasks, { ...task, id: task.id } as Task]);
                
                // NOTIFICATION: Notify assigned user
                if (assignedUser) {
                    await db.addNotification({
                        userId: assignedUser,
                        type: 'Task',
                        title: 'New Task Assigned',
                        message: `You have been assigned to task "${selectedTemplate}" in project ${project.name}`,
                        link: `/projects/${project.id}`
                    });
                }

                // Reset Form
                setSelectedTemplate('');
                setTaskDetails('');
                setAssignedUser('');
                setRecurrence('None');
                setSelectedFile(null);
                
                // Update local project stats immediately for better UX
                setProject({ ...project, tasksTotal: (project.tasksTotal || 0) + 1 });
                showNotification('Task added', 'success');
            }
        } catch (e: any) {
             showNotification('Failed to add task', 'error');
        }
    }
  };

  const handleToggleTask = async (taskId: string) => {
    if (!project) return;
    
    const task = tasks.find(t => t.id === taskId);
    if (!isAdmin && task?.assignedTo !== user?.id) {
        showNotification("You can only update your own tasks", "error");
        return;
    }

    const result = await db.toggleTask(taskId, project.id);
    
    if (result && typeof result === 'object') {
        const { isCompleted, recurrenceCreated } = result;
        
        // Optimistic Update for current task
        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, isCompleted: !!isCompleted } : t));
        
        const adjustment = isCompleted ? 1 : -1;
        setProject({ ...project, tasksCompleted: (project.tasksCompleted || 0) + adjustment });

        // If a new task was created due to recurrence, fetch to show it
        if (recurrenceCreated) {
            const freshTasks = await db.getTasks(project.id);
            setTasks(freshTasks);
            // Also update total count
            const freshProject = await db.getProject(project.id);
            if (freshProject) setProject(freshProject);
            showNotification('New recurring task created', 'success');
        }
    }
  };

  const handleDeleteTask = async (e: React.MouseEvent, taskId: string) => {
      e.stopPropagation(); 
      if (!project || !isAdmin) return;
      
      if (confirm('Delete this task?')) {
          try {
              await db.deleteTask(taskId, project.id);
              const task = tasks.find(t => t.id === taskId);
              setTasks(prev => prev.filter(t => t.id !== taskId));
              
              const completedAdj = task?.isCompleted ? -1 : 0;
              setProject(prev => prev ? ({ 
                  ...prev, 
                  tasksTotal: Math.max(0, (prev.tasksTotal || 0) - 1), 
                  tasksCompleted: Math.max(0, (prev.tasksCompleted || 0) + completedAdj)
              }) : null);
              showNotification('Task deleted', 'success');
          } catch (err: any) {
              console.error(err);
              showNotification('Failed to delete task. Please try again.', 'error');
          }
      }
  }

  const handleAttachmentClick = (e: React.MouseEvent, url: string) => {
      if (url.startsWith('data:')) {
          e.preventDefault();
          try {
              const byteString = atob(url.split(',')[1]);
              const mimeString = url.split(',')[0].split(':')[1].split(';')[0];
              const ab = new ArrayBuffer(byteString.length);
              const ia = new Uint8Array(ab);
              for (let i = 0; i < byteString.length; i++) { ia[i] = byteString.charCodeAt(i); }
              const blob = new Blob([ab], { type: mimeString });
              const blobUrl = URL.createObjectURL(blob);
              window.open(blobUrl, '_blank');
          } catch (err) {
              window.open(url, '_blank');
          }
      }
  };

  const handleDeleteAttachment = async (e: React.MouseEvent, taskId: string, urlToDelete: string) => {
      e.stopPropagation();
      e.preventDefault();
      
      if(!confirm('Delete this attachment?')) return;

      const task = tasks.find(t => t.id === taskId);
      if (!task) return;

      const updatedAttachments = (task.attachments || []).filter(url => url !== urlToDelete);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, attachments: updatedAttachments } : t));

      try {
          await db.updateTask({ id: taskId, attachments: updatedAttachments });
          showNotification('Attachment deleted', 'success');
      } catch (err) {
          console.error(err);
          showNotification('Failed to delete attachment', 'error');
          setTasks(prev => prev.map(t => t.id === taskId ? { ...t, attachments: task.attachments } : t));
      }
  };

  const getFileName = (url: string) => {
      if (!url) return 'Attachment';
      if (url.startsWith('data:')) {
          const header = url.split(',')[0];
          const match = header.match(/name=([^;]+)/);
          if (match && match[1]) { return decodeURIComponent(match[1]); }
          const mime = header.split(':')[1]?.split(';')[0];
          const ext = mime?.split('/')[1] || 'file';
          return `attachment.${ext}`;
      }
      try {
          const decoded = decodeURIComponent(url);
          const parts = decoded.split('/');
          const filename = parts[parts.length - 1];
          return filename.replace(/^\d+_+/, '');
      } catch (e) {
          return 'Attachment';
      }
  };

  const getAssigneeAvatar = (userId?: string) => {
      if (!userId) return null;
      const u = users.find(user => user.id === userId);
      return u ? (
          <img src={u.avatarUrl} alt={u.name} className="w-6 h-6 rounded-full border border-white dark:border-gray-700 shadow-sm" title={`Assigned to ${u.name}`} />
      ) : (
          <div className="w-6 h-6 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-[10px]" title="Unknown User">?</div>
      );
  };

  // Filter lists for dropdowns in modal
  const filteredLeads = allLeads.filter(l => 
      l.name.toLowerCase().includes(leadSearchQuery.toLowerCase()) || 
      (l.company && l.company.toLowerCase().includes(leadSearchQuery.toLowerCase()))
  );

  const filteredCorporates = allCorporates.filter(c => 
      c.name.toLowerCase().includes(corporateSearchQuery.toLowerCase())
  );

  if (loading) return <div className="p-8 text-center text-gray-500">Loading project details...</div>;
  if (!project) return <div className="p-8 text-center text-gray-500">Project not found.</div>;

  const progress = project.tasksTotal > 0 ? Math.round((project.tasksCompleted / project.tasksTotal) * 100) : 0;
  const isOverdue = new Date(project.deadline) < new Date() && project.status !== 'Completed';
  const isRetainer = project.projectType === 'Retainer';

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      {/* Breadcrumb & Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2 text-sm text-gray-500">
            <Link to="/projects" className="hover:text-primary-600">Projects</Link>
            <ChevronRight size={14} />
            <span>{project.name}</span>
        </div>
        <div className="flex gap-2">
            {isAdmin && (
                 <>
                    <Button variant="secondary" size="sm" onClick={openEditModal}>
                        <Pencil size={16} /> Edit Project
                    </Button>
                    <Button variant="danger" size="sm" onClick={handleDeleteProject} title="Delete Project">
                        <Trash2 size={16} />
                    </Button>
                 </>
            )}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Column: Details */}
        <div className="w-full lg:w-1/3 space-y-6">
          <Card className="p-6">
             <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                    <h1 className="text-2xl font-bold dark:text-white break-words flex-1 pr-2">{project.name}</h1>
                    {isRetainer && (
                         <Badge color="blue" className="shrink-0 flex items-center gap-1">
                             <RefreshCw size={10} /> Retainer
                         </Badge>
                    )}
                </div>
                <p className="text-gray-500 text-sm">{project.description}</p>
             </div>
             
             <div className="space-y-4">
               <div>
                 <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Status</label>
                 <select 
                   className="mt-1 w-full p-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm font-medium dark:text-white focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
                   value={project.status}
                   onChange={(e) => handleStatusChange(e.target.value)}
                   disabled={!isAdmin}
                 >
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                 </select>
               </div>

               {linkedLead && (
                   <div>
                       <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Linked Lead</label>
                       <Link to={`/leads/${linkedLead.id}`}>
                           <div className="mt-1 flex items-center gap-3 p-3 rounded-lg border bg-blue-50 border-blue-100 dark:bg-blue-900/20 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors cursor-pointer group">
                               <div className="p-2 bg-white dark:bg-gray-800 rounded-full text-blue-600 shadow-sm">
                                   <UserIcon size={16} />
                               </div>
                               <div className="flex-1 min-w-0">
                                   <p className="text-sm font-bold text-blue-900 dark:text-blue-100 truncate">{linkedLead.name}</p>
                                   <p className="text-xs text-blue-600 dark:text-blue-400 truncate flex items-center gap-1">
                                       <LinkIcon size={10} /> View Lead
                                   </p>
                               </div>
                               <ChevronRight size={16} className="text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                           </div>
                       </Link>
                   </div>
               )}

               {linkedCorporate && (
                   <div>
                       <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Linked Corporate</label>
                       <Link to={`/corporates/${linkedCorporate.id}`}>
                           <div className="mt-1 flex items-center gap-3 p-3 rounded-lg border bg-cyan-50 border-cyan-100 dark:bg-cyan-900/20 dark:border-cyan-800 hover:bg-cyan-100 dark:hover:bg-cyan-900/40 transition-colors cursor-pointer group">
                               <div className="p-2 bg-white dark:bg-gray-800 rounded-full text-cyan-600 shadow-sm">
                                   <Building2 size={16} />
                               </div>
                               <div className="flex-1 min-w-0">
                                   <p className="text-sm font-bold text-cyan-900 dark:text-cyan-100 truncate">{linkedCorporate.name}</p>
                                   <p className="text-xs text-cyan-600 dark:text-cyan-400 truncate flex items-center gap-1">
                                       <LinkIcon size={10} /> View Corporate
                                   </p>
                               </div>
                               <ChevronRight size={16} className="text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                           </div>
                       </Link>
                   </div>
               )}

               {isRetainer && project.retainerAmount && (
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Monthly Value</label>
                        <div className="mt-1 p-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-lg text-indigo-700 dark:text-indigo-300 font-mono font-bold text-lg">
                             {project.retainerAmount.toLocaleString()} OMR
                        </div>
                    </div>
               )}

               <div>
                 <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                     {isRetainer ? 'Next Billing Date' : 'Deadline'}
                 </label>
                 <div className={cn(
                   "mt-1 flex items-center gap-2 p-3 rounded-lg border",
                   isOverdue ? "bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-900 dark:text-red-400" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 dark:text-gray-200"
                 )}>
                    <CalendarIcon size={18} />
                    <span className="font-mono font-medium">{new Date(project.deadline).toDateString()}</span>
                    {isOverdue && <Badge color="red">Overdue</Badge>}
                 </div>
               </div>

               <div>
                 <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex justify-between">
                    <span>Progress</span>
                    <span>{progress}%</span>
                 </label>
                 <div className="mt-2 w-full h-4 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                          "h-full transition-all duration-500", 
                          progress === 100 ? "bg-green-500" : isRetainer ? "bg-indigo-500" : "bg-primary-600"
                      )}
                      style={{ width: `${progress}%` }}
                    />
                 </div>
                 <p className="text-xs text-gray-400 mt-1 text-right">{project.tasksCompleted} / {project.tasksTotal} tasks</p>
               </div>
             </div>
          </Card>
        </div>

        {/* Right Column: Tasks */}
        <div className="w-full lg:w-2/3">
           <Card className="p-6 h-full min-h-[600px] flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold dark:text-white flex items-center gap-2">
                  <CheckSquare className="text-primary-600" />
                  Tasks & Assignments
                </h2>
                <Badge color="gray">{tasks.filter(t => t.isCompleted).length} Done</Badge>
              </div>

              {/* Task Form (Add or Edit) - Admin Only */}
              {isAdmin && (
                  <form ref={formRef} onSubmit={handleSaveTask} className={cn(
                      "p-4 rounded-xl mb-6 border space-y-3 transition-colors",
                      editingTaskId ? "bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800" : "bg-gray-50 dark:bg-gray-900/50 border-gray-100 dark:border-gray-800"
                  )}>
                    {editingTaskId && (
                         <div className="flex justify-between items-center text-xs font-bold text-amber-600 dark:text-amber-400 mb-1">
                             <span>EDITING TASK</span>
                             <button type="button" onClick={cancelEditing}><X size={14}/></button>
                         </div>
                    )}

                    <div className="flex flex-col md:flex-row gap-3">
                        <div className="flex-1 relative">
                            {isAddingTemplate ? (
                                <div className="flex gap-2">
                                    <Input 
                                        autoFocus
                                        placeholder="New Task Name..." 
                                        value={newTemplateName}
                                        onChange={e => setNewTemplateName(e.target.value)}
                                    />
                                    <Button type="button" size="sm" onClick={handleSaveTemplate}><Check size={16}/></Button>
                                    <Button type="button" variant="ghost" size="sm" onClick={() => setIsAddingTemplate(false)}><X size={16}/></Button>
                                </div>
                            ) : (
                                <div className="flex gap-2">
                                    <select 
                                        className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200"
                                        value={selectedTemplate}
                                        onChange={(e) => setSelectedTemplate(e.target.value)}
                                    >
                                        <option value="">Select Task Type...</option>
                                        {templates.map(t => (
                                            <option key={t.id} value={t.name}>{t.name}</option>
                                        ))}
                                    </select>
                                    {!editingTaskId && (
                                        <Button type="button" variant="secondary" onClick={() => setIsAddingTemplate(true)} title="Add New Option">
                                            <Plus size={16} />
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                        
                        <div className="w-full md:w-48">
                            <select 
                                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200"
                                value={assignedUser}
                                onChange={(e) => setAssignedUser(e.target.value)}
                            >
                                <option value="">Assign To...</option>
                                {users.map(u => (
                                    <option key={u.id} value={u.id}>{u.name}</option>
                                ))}
                            </select>
                        </div>
                        
                        <div className="w-full md:w-40">
                            <select 
                                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm dark:text-gray-200"
                                value={recurrence}
                                onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
                            >
                                <option value="None">One-time</option>
                                <option value="Daily">Daily</option>
                                <option value="Weekly">Weekly</option>
                                <option value="Monthly">Monthly</option>
                            </select>
                        </div>
                    </div>

                    {/* Additional Details & File */}
                    {(selectedTemplate || editingTaskId) && (
                        <div className="animate-in slide-in-from-top-2 fade-in space-y-3">
                            <Input 
                                placeholder="Task Details (e.g. Specific requirements, links...)" 
                                value={taskDetails}
                                onChange={e => setTaskDetails(e.target.value)}
                            />
                            
                            <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <label htmlFor="file-upload" className="cursor-pointer flex items-center gap-2 text-sm text-gray-500 hover:text-primary-600 transition-colors bg-white dark:bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700">
                                        <Paperclip size={16} />
                                        {selectedFile ? <span className="text-primary-600 font-medium truncate max-w-[150px]">{selectedFile.name}</span> : "Attach File"}
                                    </label>
                                    <input 
                                        id="file-upload" 
                                        type="file" 
                                        className="hidden" 
                                        onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    {editingTaskId && <Button type="button" variant="ghost" onClick={cancelEditing}>Cancel</Button>}
                                    <Button type="submit" disabled={isUploading}>
                                        {isUploading ? <Clock size={16} className="animate-spin" /> : editingTaskId ? <Save size={18}/> : <Plus size={18} />}
                                        {editingTaskId ? 'Update Task' : 'Add Task'}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                  </form>
              )}

              {/* Task List */}
              <div className="space-y-3 flex-1 overflow-y-auto pr-2">
                 {tasks.length === 0 && (
                   <div className="flex flex-col items-center justify-center h-40 text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
                      <Clock size={32} className="mb-2 opacity-50" />
                      <p>No tasks yet.</p>
                   </div>
                 )}
                 {tasks.map(task => (
                   <div 
                     key={task.id} 
                     className={cn(
                       "group flex flex-col p-4 rounded-xl border transition-all",
                       task.id === editingTaskId ? "border-amber-400 bg-amber-50 dark:bg-amber-900/10" :
                       task.isCompleted 
                         ? "bg-gray-50 border-gray-100 dark:bg-gray-900/30 dark:border-gray-800" 
                         : "bg-white border-gray-200 hover:border-primary-300 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 shadow-sm"
                     )}
                   >
                     <div className="flex items-start gap-3">
                         <button 
                           onClick={() => handleToggleTask(task.id)}
                           disabled={!isAdmin && task.assignedTo !== user?.id} // Only admin or assignee can toggle
                           className={cn(
                             "flex-shrink-0 w-6 h-6 mt-0.5 rounded border transition-colors flex items-center justify-center",
                             task.isCompleted 
                               ? "bg-primary-600 border-primary-600 text-white" 
                               : "border-gray-300 dark:border-gray-500 hover:border-primary-500",
                             (!isAdmin && task.assignedTo !== user?.id) && "opacity-50 cursor-not-allowed"
                           )}
                         >
                           {task.isCompleted && <CheckSquare size={14} />}
                         </button>
                         
                         <div className="flex-1 min-w-0">
                             <div className="flex items-start justify-between">
                                 <div>
                                     <div className="flex items-center gap-2">
                                         <span className={cn("text-base font-semibold block", task.isCompleted && "line-through text-gray-400")}>
                                            {task.title}
                                         </span>
                                         {task.recurrence && task.recurrence !== 'None' && (
                                             <div title={`Repeats ${task.recurrence}`} className="flex items-center gap-1 text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded">
                                                 <Repeat size={10} />
                                                 {task.recurrence}
                                             </div>
                                         )}
                                     </div>
                                     {task.details && (
                                         <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{task.details}</p>
                                     )}
                                 </div>
                                 <div className="flex items-center gap-2">
                                     {/* Assigned User Avatar */}
                                     {getAssigneeAvatar(task.assignedTo)}
                                     
                                     {/* Admin Actions */}
                                     {isAdmin && (
                                         <>
                                             <button 
                                                onClick={(e) => startEditing(e, task)}
                                                className="text-gray-300 hover:text-blue-500 transition-colors p-1"
                                                title="Edit Task"
                                                type="button"
                                             >
                                                 <Pencil size={16} />
                                             </button>
                                             <button 
                                                onClick={(e) => handleDeleteTask(e, task.id)}
                                                className="text-gray-300 hover:text-red-500 transition-colors p-1"
                                                title="Delete Task"
                                                type="button"
                                             >
                                                 <Trash2 size={16} />
                                             </button>
                                         </>
                                     )}
                                 </div>
                             </div>

                             {/* Attachments */}
                             {task.attachments && task.attachments.length > 0 && (
                                 <div className="mt-3 flex flex-wrap gap-2">
                                     {task.attachments.map((url, idx) => (
                                         <div 
                                           key={idx} 
                                           className="group/file flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-2 py-1 rounded-lg transition-colors"
                                         >
                                             <button
                                                 onClick={(e) => handleAttachmentClick(e, url)}
                                                 className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline max-w-[200px]"
                                                 title="Open Attachment"
                                                 type="button"
                                             >
                                                 <FileText size={14} className="shrink-0" />
                                                 <span className="truncate">{getFileName(url)}</span>
                                             </button>
                                             
                                             {/* Delete Button (Only for Admin or Assignee) */}
                                             {(isAdmin || task.assignedTo === user?.id) && (
                                                 <button
                                                     onClick={(e) => handleDeleteAttachment(e, task.id, url)}
                                                     className="p-1 text-gray-400 hover:text-red-500 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors opacity-0 group-hover/file:opacity-100"
                                                     title="Delete Attachment"
                                                     type="button"
                                                 >
                                                     <X size={12} />
                                                 </button>
                                             )}
                                         </div>
                                     ))}
                                 </div>
                             )}
                         </div>
                     </div>
                   </div>
                 ))}
              </div>
           </Card>
        </div>
      </div>

      {/* Edit Project Modal */}
      {isEditModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
                <Card className="w-full max-w-md p-6 relative animate-in zoom-in-95 duration-200 my-8 overflow-visible">
                    <button 
                        onClick={() => setIsEditModalOpen(false)}
                        className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                        <X size={20} />
                    </button>
                    
                    <h2 className="text-xl font-bold mb-6 dark:text-white">Edit Project</h2>
                    
                    <form onSubmit={handleUpdateProject} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Project Type</label>
                            <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
                                <button
                                    type="button"
                                    onClick={() => setEditProjectType('Fixed')}
                                    className={cn(
                                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-all",
                                        editProjectType === 'Fixed' 
                                            ? "bg-white dark:bg-gray-600 shadow text-primary-600 dark:text-white" 
                                            : "text-gray-500 dark:text-gray-400 hover:text-gray-700"
                                    )}
                                >
                                    Fixed One-off
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setEditProjectType('Retainer')}
                                    className={cn(
                                        "flex-1 py-1.5 text-sm font-medium rounded-md transition-all",
                                        editProjectType === 'Retainer' 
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
                                value={editName}
                                onChange={e => setEditName(e.target.value)}
                                placeholder="e.g. Website Redesign"
                                required
                            />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Description</label>
                            <Input 
                                value={editDesc}
                                onChange={e => setEditDesc(e.target.value)}
                                placeholder="Brief overview..."
                            />
                        </div>

                        {editProjectType === 'Retainer' && (
                             <div>
                                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Monthly Amount (OMR)</label>
                                <Input 
                                    type="number"
                                    value={editRetainerAmount}
                                    onChange={e => setEditRetainerAmount(e.target.value)}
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
                                        if (e.target.value === '') setEditLeadId('');
                                    }}
                                    onFocus={() => setIsLeadDropdownOpen(true)}
                                    placeholder="Search lead..."
                                    className="pl-9"
                                />
                                {editLeadId && !leadSearchQuery && (
                                    <button 
                                        type="button" 
                                        onClick={() => { setEditLeadId(''); setLeadSearchQuery(''); }} 
                                        className="absolute right-2 top-2.5 text-gray-400 hover:text-red-500"
                                    >
                                        <X size={14} />
                                    </button>
                                )}
                                {isLeadDropdownOpen && (
                                    <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                                         <div 
                                            className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm text-gray-500 italic border-b border-gray-100 dark:border-gray-700"
                                            onClick={() => {
                                                setEditLeadId('');
                                                setLeadSearchQuery('');
                                                setIsLeadDropdownOpen(false);
                                            }}
                                         >
                                            No Lead Linked
                                         </div>
                                         {filteredLeads.length > 0 ? (
                                             filteredLeads.map(lead => (
                                                <div
                                                    key={lead.id}
                                                    className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm border-b border-gray-50 dark:border-gray-700/50 last:border-none"
                                                    onClick={() => {
                                                        setEditLeadId(lead.id);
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
                                        if (e.target.value === '') setEditCorporateId('');
                                    }}
                                    onFocus={() => setIsCorpDropdownOpen(true)}
                                    placeholder="Search corporate..."
                                    className="pl-9"
                                />
                                {editCorporateId && !corporateSearchQuery && (
                                    <button 
                                        type="button" 
                                        onClick={() => { setEditCorporateId(''); setCorporateSearchQuery(''); }} 
                                        className="absolute right-2 top-2.5 text-gray-400 hover:text-red-500"
                                    >
                                        <X size={14} />
                                    </button>
                                )}
                                {isCorpDropdownOpen && (
                                    <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                                         <div 
                                            className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm text-gray-500 italic border-b border-gray-100 dark:border-gray-700"
                                            onClick={() => {
                                                setEditCorporateId('');
                                                setCorporateSearchQuery('');
                                                setIsCorpDropdownOpen(false);
                                            }}
                                         >
                                            No Corporate Linked
                                         </div>
                                         {filteredCorporates.length > 0 ? (
                                             filteredCorporates.map(corp => (
                                                <div
                                                    key={corp.id}
                                                    className="px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-sm border-b border-gray-50 dark:border-gray-700/50 last:border-none"
                                                    onClick={() => {
                                                        setEditCorporateId(corp.id);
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
                                {editProjectType === 'Retainer' ? 'Next Billing Date' : 'Deadline'} <span className="text-red-500">*</span>
                            </label>
                            <Input 
                                type="date"
                                value={editDeadline}
                                onChange={e => setEditDeadline(e.target.value)}
                                required
                            />
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                            <Button type="button" variant="ghost" onClick={() => setIsEditModalOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit">
                                <Save size={18} />
                                Update Project
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
      )}
    </div>
  );
};
