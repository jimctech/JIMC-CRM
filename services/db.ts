
import { User, Lead, Project, Task, Reminder, Note, Corporate, TaskTemplate, SystemNotification } from '../types';
import { supabase } from './supabaseClient';

const generateId = () => Math.random().toString(36).substring(2, 9);

class DatabaseService {
  constructor() {
    this.checkConnection();
  }

  async checkConnection() {
    const { count, error } = await supabase.from('users').select('*', { count: 'exact', head: true });
    if (error) {
        console.warn("Supabase Connection Warning:", error.message);
    } else {
        console.log(`✅ Connected to Supabase. Found ${count} users.`);
    }
  }

  async getConnectionStatus(): Promise<{ connected: boolean; latency?: number }> {
      const start = performance.now();
      const { error } = await supabase.from('users').select('count', { count: 'exact', head: true });
      const end = performance.now();
      
      return { 
          connected: !error, 
          latency: !error ? Math.round(end - start) : undefined 
      };
  }

  private mapUserFromDb(u: any): User {
      return {
          id: String(u.id),
          name: u.name,
          email: u.email,
          phone: u.phone,
          role: u.role,
          avatarUrl: u.avatar_url,
          pin: u.pin,
          password: u.password
      };
  }

  private mapLeadFromDb(l: any): Lead {
    return {
      id: String(l.id),
      name: l.name,
      company: l.company,
      leadObjective: l.lead_objective,
      leadObjectiveDetails: l.lead_objective_details,
      email: l.email,
      phone: l.phone,
      location: l.location,
      source: l.source,
      leadType: l.lead_type || 'Individual',
      corporateId: l.corporate_id ? String(l.corporate_id) : undefined,
      status: l.status,
      priority: l.priority,
      value: l.value,
      ownerId: String(l.owner_id),
      createdAt: l.created_at,
      lastContactedAt: l.last_contacted_at,
      nextFollowUp: l.next_follow_up,
      lostReason: l.lost_reason
    } as Lead;
  }

  private mapProjectFromDb(p: any): Project {
      return {
          id: String(p.id),
          name: p.name,
          description: p.description,
          status: p.status,
          projectType: p.project_type || 'Fixed',
          retainerAmount: p.retainer_amount,
          deadline: p.deadline,
          ownerId: String(p.owner_id),
          tasksTotal: p.tasks_total || 0,
          tasksCompleted: p.tasks_completed || 0,
          leadId: p.lead_id ? String(p.lead_id) : undefined,
          corporateId: p.corporate_id ? String(p.corporate_id) : undefined
      };
  }
  
  private mapNotificationFromDb(n: any): SystemNotification {
      return {
          id: String(n.id),
          userId: String(n.user_id),
          type: n.type,
          title: n.title,
          message: n.message,
          link: n.link,
          isRead: n.is_read,
          createdAt: n.created_at
      };
  }

  getUsers = async (): Promise<User[]> => {
      const { data, error } = await supabase.from('users').select('*');
      if (error) { console.error(error); return []; }
      return data.map(this.mapUserFromDb);
  }

  createUser = async (user: User): Promise<string | null> => {
      const { error } = await supabase.from('users').upsert({
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatar_url: user.avatarUrl,
          pin: user.pin,
          password: user.password
      });
      return error ? error.message : null;
  }

  updateUser = async (user: User): Promise<string | null> => {
      const { error } = await supabase.from('users').update({
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatar_url: user.avatarUrl,
          pin: user.pin,
          password: user.password
      }).eq('id', user.id);
      return error ? error.message : null;
  }

  deleteUser = async (id: string): Promise<string | null> => {
      const { error } = await supabase.from('users').delete().eq('id', id);
      return error ? error.message : null;
  }

  getCorporates = async (): Promise<Corporate[]> => {
      const { data, error } = await supabase.from('corporates').select('*, contacts:corporate_contacts(*)').order('created_at', { ascending: false });
      if (!error && data) {
          return data.map((c: any) => ({
              id: String(c.id),
              name: c.name,
              email: c.email,
              phone: c.phone,
              address: c.address,
              industry: c.industry,
              createdAt: c.created_at,
              contacts: (c.contacts || []).map((ct: any) => ({ ...ct, id: String(ct.id), corporate_id: String(ct.corporate_id) })),
              documents: c.documents || [],
              credentials: c.credentials || []
          }));
      }
      return [];
  }

  getCorporate = async (id: string): Promise<Corporate | undefined> => {
      const { data } = await supabase.from('corporates').select('*, contacts:corporate_contacts(*)').eq('id', id).single();
      if (!data) return undefined;
      return {
          id: String(data.id),
          name: data.name,
          email: data.email,
          phone: data.phone,
          address: data.address,
          industry: data.industry,
          createdAt: data.created_at,
          contacts: (data.contacts || []).map((ct: any) => ({ ...ct, id: String(ct.id), corporate_id: String(ct.corporate_id) })),
          documents: data.documents || [],
          credentials: data.credentials || []
      };
  }

  addCorporate = async (corp: Omit<Corporate, 'id' | 'createdAt'>) => {
      const id = generateId();
      await supabase.from('corporates').insert({
          id,
          name: corp.name,
          email: corp.email,
          phone: corp.phone,
          address: corp.address,
          industry: corp.industry,
          documents: corp.documents,
          credentials: corp.credentials,
          created_at: new Date().toISOString()
      });
      if (corp.contacts.length > 0) {
          await supabase.from('corporate_contacts').insert(corp.contacts.map(c => ({
              id: generateId(),
              corporate_id: id,
              name: c.name,
              designation: c.designation,
              email: c.email,
              phone: c.phone
          })));
      }
      return { ...corp, id, createdAt: new Date().toISOString() };
  }

  updateCorporate = async (corp: Corporate) => {
      await supabase.from('corporates').update({
          name: corp.name,
          email: corp.email,
          phone: corp.phone,
          address: corp.address,
          industry: corp.industry,
          documents: corp.documents,
          credentials: corp.credentials
      }).eq('id', corp.id);

      await supabase.from('corporate_contacts').delete().eq('corporate_id', corp.id);
      if (corp.contacts.length > 0) {
        await supabase.from('corporate_contacts').insert(corp.contacts.map(c => ({
            id: c.id || generateId(),
            corporate_id: corp.id,
            name: c.name,
            designation: c.designation,
            email: c.email,
            phone: c.phone
        })));
      }
  }

  deleteCorporate = async (id: string) => {
      await supabase.from('corporates').delete().eq('id', id);
  }

  getLeads = async (): Promise<Lead[]> => {
      const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
      if (error) return [];
      return data.map(this.mapLeadFromDb);
  }

  getLead = async (id: string): Promise<Lead | undefined> => {
      const { data } = await supabase.from('leads').select('*').eq('id', id).single();
      return data ? this.mapLeadFromDb(data) : undefined;
  }

  addLead = async (lead: Lead) => {
      const { data, error } = await supabase.from('leads').insert({
          id: lead.id,
          name: lead.name,
          company: lead.company,
          lead_objective: lead.leadObjective,
          lead_objective_details: lead.leadObjectiveDetails,
          email: lead.email,
          phone: lead.phone,
          location: lead.location,
          source: lead.source,
          lead_type: lead.leadType,
          corporate_id: lead.corporateId,
          status: lead.status,
          priority: lead.priority,
          value: lead.value,
          owner_id: lead.ownerId,
          created_at: lead.createdAt,
          next_follow_up: lead.nextFollowUp,
          lost_reason: lead.lostReason
      }).select().single();
      if (error) throw error;
      return data ? this.mapLeadFromDb(data) : undefined;
  }

  updateLead = async (lead: Lead) => {
      await supabase.from('leads').update({
          name: lead.name,
          company: lead.company,
          lead_objective: lead.leadObjective,
          lead_objective_details: lead.leadObjectiveDetails,
          email: lead.email,
          phone: lead.phone,
          location: lead.location,
          source: lead.source,
          lead_type: lead.leadType,
          corporate_id: lead.corporateId,
          status: lead.status,
          priority: lead.priority,
          value: lead.value,
          owner_id: lead.ownerId,
          last_contacted_at: lead.lastContactedAt,
          next_follow_up: lead.nextFollowUp,
          lost_reason: lead.lostReason
      }).eq('id', lead.id);
  }

  deleteLead = async (id: string) => {
      await supabase.from('leads').delete().eq('id', id);
  }

  getProjects = async (): Promise<Project[]> => {
      const { data, error } = await supabase.from('projects').select('*');
      if (error) return [];
      return data.map(this.mapProjectFromDb);
  }

  getProject = async (id: string) => {
      const { data } = await supabase.from('projects').select('*').eq('id', id).single();
      return data ? this.mapProjectFromDb(data) : undefined;
  }

  addProject = async (project: Omit<Project, 'id' | 'tasksTotal' | 'tasksCompleted'>) => {
      const id = generateId();
      await supabase.from('projects').insert({
          id,
          name: project.name,
          description: project.description,
          status: project.status,
          project_type: project.projectType,
          retainer_amount: project.retainerAmount,
          deadline: project.deadline,
          owner_id: project.ownerId,
          tasks_total: 0,
          tasks_completed: 0,
          lead_id: project.leadId,
          corporate_id: project.corporateId
      });
      return { ...project, id, tasksTotal: 0, tasksCompleted: 0 };
  }

  updateProject = async (project: Project) => {
      await supabase.from('projects').update({
          name: project.name,
          description: project.description,
          status: project.status,
          project_type: project.projectType,
          retainer_amount: project.retainerAmount,
          deadline: project.deadline,
          tasks_total: project.tasksTotal,
          tasks_completed: project.tasksCompleted,
          lead_id: project.leadId,
          corporate_id: project.corporateId
      }).eq('id', project.id);
  }

  deleteProject = async (id: string) => {
      await supabase.from('projects').delete().eq('id', id);
  }

  getTaskTemplates = async (): Promise<TaskTemplate[]> => {
      const { data } = await supabase.from('task_templates').select('*').order('name', { ascending: true });
      return data || [];
  }

  addTaskTemplate = async (name: string): Promise<TaskTemplate | null> => {
      const { data: existing } = await supabase.from('task_templates').select('id').ilike('name', name).single();
      if (existing) throw new Error('Task template already exists');

      const id = generateId();
      const { data, error } = await supabase.from('task_templates').insert({
          id,
          name
      }).select().single();
      
      if (error) throw error;
      return data;
  }

  getTasks = async (projectId: string): Promise<Task[]> => {
      const { data } = await supabase.from('tasks').select('*').eq('project_id', projectId).order('created_at', { ascending: true });
      return (data || []).map((t: any) => ({
          id: String(t.id),
          projectId: String(t.project_id),
          title: t.title,
          details: t.details,
          isCompleted: t.is_completed,
          assignedTo: t.assigned_to ? String(t.assigned_to) : undefined,
          completedAt: t.completed_at,
          attachments: t.attachments || [],
          recurrence: t.recurrence || 'None'
      }));
  }

  addTask = async (task: Omit<Task, 'id'>) => {
      const id = generateId();
      await supabase.from('tasks').insert({
          id,
          project_id: task.projectId,
          title: task.title,
          details: task.details,
          is_completed: false,
          created_at: new Date().toISOString(),
          assigned_to: task.assignedTo,
          attachments: task.attachments,
          recurrence: task.recurrence
      });
      
      const { count } = await supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('project_id', task.projectId);
      await supabase.from('projects').update({ tasks_total: count }).eq('id', task.projectId);

      return { ...task, id, isCompleted: false };
  }

  updateTask = async (task: Partial<Task> & { id: string }) => {
      const updates: any = {};
      if (task.title !== undefined) updates.title = task.title;
      if (task.details !== undefined) updates.details = task.details;
      if (task.assignedTo !== undefined) updates.assigned_to = task.assignedTo;
      if (task.isCompleted !== undefined) updates.is_completed = task.isCompleted;
      if (task.completedAt !== undefined) updates.completed_at = task.completedAt;
      if (task.attachments !== undefined) updates.attachments = task.attachments;
      if (task.recurrence !== undefined) updates.recurrence = task.recurrence;

      const { error } = await supabase.from('tasks').update(updates).eq('id', task.id);
      if (error) throw error;
  }

  toggleTask = async (taskId: string, projectId: string) => {
      const { data: task } = await supabase.from('tasks').select('*').eq('id', taskId).single();
      if (!task) return false;
      
      const newVal = !task.is_completed;
      
      await supabase.from('tasks').update({ 
          is_completed: newVal,
          completed_at: newVal ? new Date().toISOString() : null
      }).eq('id', taskId);

      let recurrenceCreated = false;
      if (newVal && task.recurrence && task.recurrence !== 'None') {
          const newId = generateId();
          await supabase.from('tasks').insert({
              id: newId,
              project_id: task.project_id,
              title: task.title,
              details: task.details,
              assigned_to: task.assigned_to,
              attachments: task.attachments,
              recurrence: task.recurrence,
              is_completed: false,
              created_at: new Date().toISOString()
          });
          recurrenceCreated = true;
      }

      const { count } = await supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('project_id', projectId);
      const { count: completedCount } = await supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('project_id', projectId).eq('is_completed', true);
      
      await supabase.from('projects').update({ 
          tasks_total: count || 0,
          tasks_completed: completedCount || 0
      }).eq('id', projectId);

      return { isCompleted: newVal, recurrenceCreated };
  }

  deleteTask = async (taskId: string, projectId: string) => {
      await supabase.from('tasks').delete().eq('id', taskId);
      const { count } = await supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('project_id', projectId);
      const { count: completedCount } = await supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('project_id', projectId).eq('is_completed', true);
      await supabase.from('projects').update({ 
          tasks_total: count || 0,
          tasks_completed: completedCount || 0
      }).eq('id', projectId);
  }

  getCompletedTasksByUser = async (userId: string, date?: Date): Promise<any[]> => {
      let query = supabase.from('tasks')
          .select('*, project:projects(name)')
          .eq('assigned_to', userId)
          .eq('is_completed', true);
      
      if (date) {
          const start = new Date(date);
          start.setHours(0,0,0,0);
          const end = new Date(date);
          end.setHours(23,59,59,999);
          query = query.gte('completed_at', start.toISOString()).lte('completed_at', end.toISOString());
      }
      
      const { data } = await query.order('completed_at', { ascending: false });
      return (data || []).map((t: any) => ({
          id: String(t.id),
          title: t.title,
          projectName: t.project?.name || 'Unknown Project',
          completedAt: t.completed_at
      }));
  }

  getNotifications = async (userId: string): Promise<SystemNotification[]> => {
      const { data, error } = await supabase.from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);
        
      if (error || !data) return [];
      return data.map(this.mapNotificationFromDb);
  }

  addNotification = async (notification: Omit<SystemNotification, 'id' | 'createdAt' | 'isRead'>) => {
      const id = generateId();
      await supabase.from('notifications').insert({
          id,
          user_id: notification.userId,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          link: notification.link,
          is_read: false,
          created_at: new Date().toISOString()
      });
  }

  markNotificationRead = async (id: string) => {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  }

  markAllNotificationsRead = async (userId: string) => {
      await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
  }

  uploadFile = async (file: File): Promise<string> => {
      try {
          const BUCKET = 'files';
          const fileName = `${Date.now()}_${file.name.replace(/\s/g, '_')}`;
          const { error } = await supabase.storage.from(BUCKET).upload(fileName, file);
          if (error) throw error;
          const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(fileName);
          return publicData.publicUrl;
      } catch (error: any) {
          console.warn("Falling back to Data URI.", error.message);
          return new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.onerror = reject;
              reader.readAsDataURL(file);
          });
      }
  }

  getLeadNotes = async (leadId: string): Promise<Note[]> => {
      const { data } = await supabase.from('notes').select('*').eq('lead_id', leadId).order('created_at', { ascending: false });
      return (data || []).map((n: any) => ({
          id: String(n.id),
          leadId: String(n.lead_id),
          content: n.content,
          createdAt: n.created_at,
          authorId: String(n.author_id)
      }));
  }

  addNote = async (note: Omit<Note, 'id' | 'createdAt'>) => {
      const id = generateId();
      await supabase.from('notes').insert({
          id,
          lead_id: note.leadId,
          content: note.content,
          author_id: note.authorId,
          created_at: new Date().toISOString()
      });
      return { ...note, id, createdAt: new Date().toISOString() };
  }

  getReminders = async (): Promise<Reminder[]> => {
      const { data: remindersData } = await supabase.from('reminders').select('*');
      const explicitReminders: Reminder[] = (remindersData || []).map((r: any) => ({
          id: String(r.id),
          title: r.title,
          description: r.description,
          dueDate: r.due_date,
          isCompleted: r.is_completed,
          type: r.type as 'Lead' | 'Project' | 'General',
          referenceId: r.reference_id ? String(r.reference_id) : undefined,
          ownerId: r.owner_id ? String(r.owner_id) : undefined
      }));

      const { data: leadsData } = await supabase.from('leads').select('id, name, next_follow_up, owner_id').not('next_follow_up', 'is', null);
      const leadReminders: Reminder[] = (leadsData || []).map((l: any) => ({
          id: `lead_${l.id}`,
          title: `Follow-up: ${l.name}`,
          dueDate: l.next_follow_up,
          isCompleted: false,
          type: 'Lead' as const,
          referenceId: String(l.id),
          ownerId: String(l.owner_id)
      }));

      return [...explicitReminders, ...leadReminders].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }

  addReminder = async (reminder: Omit<Reminder, 'id' | 'isCompleted'>) => {
      const id = generateId();
      const { error } = await supabase.from('reminders').insert({
          id, // Send generated ID to satisfy NOT NULL constraint
          title: reminder.title,
          description: reminder.description,
          due_date: reminder.dueDate,
          is_completed: false,
          type: reminder.type,
          reference_id: reminder.referenceId,
          owner_id: reminder.ownerId
      });
      
      if (error) {
          console.error("Database Insert Error:", error);
          throw new Error(error.message || "Failed to save reminder to database.");
      }
      return { ...reminder, id, isCompleted: false };
  }

  updateReminder = async (id: string, updates: { title?: string, description?: string, dueDate?: string }) => {
      if (id.startsWith('lead_')) {
           const leadId = id.replace('lead_', '');
           if (updates.dueDate) {
               await supabase.from('leads').update({ next_follow_up: updates.dueDate }).eq('id', leadId);
           }
      } else {
          const payload: any = {};
          if (updates.title) payload.title = updates.title;
          if (updates.description) payload.description = updates.description;
          if (updates.dueDate) payload.due_date = updates.dueDate;
          await supabase.from('reminders').update(payload).eq('id', id);
      }
  }

  toggleReminder = async (id: string) => {
      if (id.startsWith('lead_')) {
          const leadId = id.replace('lead_', '');
          await supabase.from('leads').update({ 
              next_follow_up: null,
              last_contacted_at: new Date().toISOString()
          }).eq('id', leadId);
      } else {
          const { data } = await supabase.from('reminders').select('is_completed').eq('id', id).single();
          if(data) {
              await supabase.from('reminders').update({ is_completed: !data.is_completed }).eq('id', id);
          }
      }
  }

  snoozeReminder = async (id: string, minutes: number) => {
      let newDate: string;
      if (id.startsWith('lead_')) {
          const leadId = id.replace('lead_', '');
          const { data } = await supabase.from('leads').select('next_follow_up').eq('id', leadId).single();
          if (data && data.next_follow_up) {
              newDate = new Date(new Date(data.next_follow_up).getTime() + minutes * 60000).toISOString();
              await supabase.from('leads').update({ next_follow_up: newDate }).eq('id', leadId);
          }
      } else {
          const { data } = await supabase.from('reminders').select('due_date').eq('id', id).single();
          if (data) {
              newDate = new Date(new Date(data.due_date).getTime() + minutes * 60000).toISOString();
              await supabase.from('reminders').update({ due_date: newDate }).eq('id', id);
          }
      }
  }
}

export const db = new DatabaseService();
