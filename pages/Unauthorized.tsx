import React from 'react';
import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Button } from '../components/UI';

export const Unauthorized = () => (
  <div className="flex flex-col items-center justify-center h-[60vh] text-center">
    <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
      <LogOut size={32} />
    </div>
    <h1 className="text-2xl font-bold mb-2 dark:text-white">Access Denied</h1>
    <p className="text-gray-500 mb-6">You don't have permission to view this page.</p>
    <Link to="/dashboard">
      <Button>Go Back Home</Button>
    </Link>
  </div>
);