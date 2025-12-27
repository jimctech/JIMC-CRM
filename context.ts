import { createContext } from 'react';
import { User } from './types';

export const AuthContext = createContext<{ 
  user: User | null; 
  login: (u: User) => void; 
  logout: () => void 
}>(null!);

export const ThemeContext = createContext<{ 
  isDark: boolean; 
  toggle: () => void 
}>(null!);

export const NotificationContext = createContext<{
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void;
}>(null!);