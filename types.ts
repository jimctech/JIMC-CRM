
export type Role = 'Admin' | 'User';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  avatarUrl?: string;
  pin?: string; 
  password?: string;
}

export interface SavedProfile extends User {
  pin: string;
}

export type LeadStatus = 'New' | 'Contacted' | 'Follow-up' | 'Proposal Sent' | 'Confirmed' | 'Lost';
export type LeadPriority = 'Low' | 'Medium' | 'High';
export type LeadType = 'Individual' | 'Corporate';

export interface CorporateContact {
  id: string;
  name: string;
  designation: string;
  email: string;
  phone: string;
}

export interface CorporateCredential {
  id: string;
  title: string;
  username: string;
  password?: string;
  url?: string;
}

export interface Corporate {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  industry?: string;
  contacts: CorporateContact[]; 
  documents?: string[]; 
  credentials?: CorporateCredential[]; 
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  company: string; 
  leadObjective?: string;
  leadObjectiveDetails?: string; 
  email: string;
  phone: string;
  location?: string;
  source?: string;
  leadType: LeadType;
  corporateId?: string;
  status: LeadStatus;
  priority: LeadPriority;
  value: number;
  ownerId: string;
  createdAt: string;
  lastContactedAt?: string;
  nextFollowUp?: string;
  lostReason?: string;
}

export interface Note {
  id: string;
  leadId: string;
  content: string;
  createdAt: string;
  authorId: string;
}

export type ProjectType = 'Fixed' | 'Retainer';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'Planning' | 'Active' | 'Completed' | 'On Hold';
  projectType: ProjectType;
  retainerAmount?: number;
  deadline: string;
  ownerId: string;
  tasksTotal: number;
  tasksCompleted: number;
  leadId?: string;
  corporateId?: string;
}

export type RecurrenceType = 'None' | 'Daily' | 'Weekly' | 'Monthly';

export interface Task {
  id: string;
  projectId: string;
  title: string;
  details?: string;
  isCompleted: boolean;
  assignedTo?: string;
  completedAt?: string;
  attachments?: string[];
  recurrence?: RecurrenceType;
}

export interface TaskTemplate {
  id: string;
  name: string;
}

export interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  isCompleted: boolean;
  type: 'Lead' | 'Project' | 'General';
  referenceId?: string;
  ownerId?: string;
}

export interface SystemNotification {
  id: string;
  userId: string;
  type: 'Task' | 'Reminder' | 'Project' | 'Message' | 'Alert';
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}
