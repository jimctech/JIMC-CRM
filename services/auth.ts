
import { supabase } from './supabaseClient';
import { User, SavedProfile, Role } from '../types';
import { db } from './db';

const STORAGE_KEY = 'fizmo_saved_profile';
const SESSION_KEY = 'fizmo_current_session';

export const authService = {
  // Standard Password Login
  login: async (email: string, password: string): Promise<{ user: User | null; error: string | null }> => {
    try {
        const cleanEmail = email.trim().toLowerCase();
        const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
        });

        if (!error && data.user) {
             const users = await db.getUsers();
             let userProfile = users.find(u => u.id === data.user?.id);
             if (!userProfile) {
                userProfile = await authService._syncUserFromAuth(data.user, cleanEmail, users);
             }
             localStorage.setItem(SESSION_KEY, JSON.stringify(userProfile));
             return { user: userProfile, error: null };
        }

        const users = await db.getUsers();
        const dbUser = users.find(u => u.email.toLowerCase() === cleanEmail);
        if (dbUser && dbUser.password === password) {
             localStorage.setItem(SESSION_KEY, JSON.stringify(dbUser));
             return { user: dbUser, error: null };
        }
        throw new Error('Invalid login credentials');
    } catch (e: any) {
        return { user: null, error: e.message || 'Authentication failed' };
    }
  },

  // Google OAuth Login
  loginWithGoogle: async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        }
      }
    });
    if (error) throw error;
  },

  _syncUserFromAuth: async (authUser: any, email: string, currentUsers: User[]) => {
      const placeholder = currentUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
      const role: Role = placeholder ? placeholder.role : 'User';
      
      const newProfile: User = {
          id: authUser.id,
          email: authUser.email || email,
          name: placeholder?.name || authUser.user_metadata?.full_name || email.split('@')[0],
          role: role, 
          avatarUrl: placeholder?.avatarUrl || authUser.user_metadata?.avatar_url || `https://ui-avatars.com/api/?name=${email}&background=random`,
          phone: placeholder?.phone || authUser.phone || '',
          password: placeholder?.password
      };
      
      // Ensure profile exists in public.users table
      await db.createUser(newProfile);
      return newProfile;
  },

  signUp: async (email: string, password: string, name: string): Promise<{ user: User | null; error: string | null }> => {
     try {
         const cleanEmail = email.trim();
         const userId = Math.random().toString(36).substr(2, 9);
         const newUser: User = {
             id: userId,
             name: name,
             email: cleanEmail,
             role: 'User', 
             avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
             password: password
         };
         await supabase.auth.signUp({ email: cleanEmail, password, options: { data: { full_name: name } } });
         await db.createUser(newUser);
         localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
         return { user: newUser, error: null };
     } catch (e: any) {
         return { user: null, error: e.message };
     }
  },

  logout: async () => {
    await supabase.auth.signOut();
    localStorage.removeItem(SESSION_KEY);
  },

  getSession: async () => {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.user) {
        const users = await db.getUsers();
        const profile = users.find(u => u.id === data.session?.user.id);
        if (profile) return { user: profile, session: data.session };
    }
    const local = localStorage.getItem(SESSION_KEY);
    return local ? { user: JSON.parse(local), session: null } : null;
  },

  getCurrentUser: (): User | null => {
      const session = localStorage.getItem(SESSION_KEY);
      return session ? JSON.parse(session) : null;
  },

  saveProfile: (user: User, pin: string) => {
    const profile: SavedProfile = { ...user, pin };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  },

  getSavedProfile: (): SavedProfile | null => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    try { return JSON.parse(stored); } catch (e) { return null; }
  },

  clearSavedProfile: () => {
    localStorage.removeItem(STORAGE_KEY);
  },

  updatePassword: async (password: string) => {
      const { error } = await supabase.auth.updateUser({ password });
      return { error: error?.message || null };
  },
};
