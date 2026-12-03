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
 * Send SMS OTP via Supabase Auth when configured
 */
export async function sendSupabasePhoneOtp(phone: string) {
  if (!supabase) {
    return { error: new Error('Supabase is not configured in environment variables.') };
  }
  return await supabase.auth.signInWithOtp({
    phone,
  });
}

/**
 * Verify SMS OTP via Supabase Auth when configured
 */
export async function verifySupabasePhoneOtp(phone: string, token: string) {
  if (!supabase) {
    return { data: null, error: new Error('Supabase is not configured in environment variables.') };
  }
  return await supabase.auth.verifyOtp({
    phone,
    token,
    type: 'sms',
  });
}

/**
 * Sign out of Supabase Auth
 */
export async function signOutSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut();
}
