import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  // Handle case where Supabase URL includes trailing REST path
  const sanitizedUrl = supabaseUrl.replace(/\/rest\/v1\/?$/, '');

  return createBrowserClient(sanitizedUrl, supabaseAnonKey);
}
