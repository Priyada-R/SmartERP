import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Helper to handle login in either real Supabase or demo mode
export async function signIn(email, password) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data.user;
  } else {
    // Demo Mode bypass
    console.log('Using demo login bypass (Supabase not configured)');
    if (email === 'demo@smarterp.com' && password === 'demo123') {
      return { id: '00000000-0000-0000-0000-000000000000', email };
    }
    // Let any login succeed for convenience if the user is just playing around
    return { id: '00000000-0000-0000-0000-000000000000', email };
  }
}

// Helper to handle signup
export async function signUp(email, password) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) throw error;
    return data.user;
  } else {
    return { id: '00000000-0000-0000-0000-000000000000', email };
  }
}

// Helper to get active user session
export async function getActiveUser() {
  if (isSupabaseConfigured && supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  }
  
  if (typeof window !== 'undefined') {
    const session = localStorage.getItem('demo_session');
    if (session) return JSON.parse(session);
  }
  return null;
}
