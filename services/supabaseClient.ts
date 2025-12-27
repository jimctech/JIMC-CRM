import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://lblbxzaxkexhpsxcttsw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxibGJ4emF4a2V4aHBzeGN0dHN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU1Mzk1NzIsImV4cCI6MjA4MTExNTU3Mn0.AZO8ulVDQ9BFdDmiVFkiyx2SSdMyZre4JT_ArpeOLk8';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
