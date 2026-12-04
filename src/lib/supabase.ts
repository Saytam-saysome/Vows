import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project-id') &&
  !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

/**
 * Sign in with Email & Password via Supabase Auth
 */
export async function signInWithEmail(email: string, password: string) {
  if (!supabase) {
    return {
      data: { user: null, session: null },
      error: new Error('Supabase Auth is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'),
    };
  }
  return await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
}

/**
 * Register a new account with Email & Password via Supabase Auth
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  metadata: { full_name: string; phone?: string },
  emailRedirectTo?: string
) {
  if (!supabase) {
    return {
      data: { user: null, session: null },
      error: new Error('Supabase Auth is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'),
    };
  }
  return await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: emailRedirectTo || (typeof window !== 'undefined' ? window.location.href : undefined),
      data: {
        full_name: metadata.full_name.trim(),
        phone: metadata.phone?.trim() || undefined,
      },
    },
  });
}

/**
 * Retrieve the active Supabase JWT access token for authenticated server requests
 */
export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || null;
}

/**
 * Sign out of Supabase Auth
 */
export async function signOutSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut();
}
