import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured: boolean =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes('YOUR_PROJECT_ID') &&
  !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export type SupabaseAuthUser = User;

export function requireSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Konfigurasi Supabase belum diisi (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY).',
    );
  }
  return supabase;
}

export async function signInWithGoogleSupabase(): Promise<void> {
  const client = requireSupabaseClient();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/masuk` : undefined;
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) {
    throw error;
  }
}

export async function signInWithEmailSupabase(
  email: string,
  password: string,
): Promise<SupabaseAuthUser> {
  const client = requireSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    throw error;
  }
  if (!data.user) {
    throw new Error('Autentikasi Supabase tidak mengembalikan data pengguna.');
  }
  return data.user;
}

export async function signUpWithEmailSupabase(payload: {
  email: string;
  password: string;
  displayName: string;
  role: 'pembeli' | 'perumahan';
  phone?: string;
  address?: string;
}): Promise<{ user: SupabaseAuthUser | null; needsEmailConfirmation: boolean }> {
  const client = requireSupabaseClient();
  const { data, error } = await client.auth.signUp({
    email: payload.email.trim().toLowerCase(),
    password: payload.password,
    options: {
      data: {
        display_name: payload.displayName.trim(),
        role: payload.role,
        phone: payload.phone?.trim() || '',
        address: payload.address?.trim() || 'Kab. Banjarnegara, Jawa Tengah',
      },
    },
  });
  if (error) {
    throw error;
  }
  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    throw new Error(
      'Email sudah terdaftar di Supabase Auth. Silakan masuk dengan password yang sesuai.',
    );
  }
  return {
    user: data.user ?? null,
    needsEmailConfirmation: !data.session,
  };
}

export async function changePasswordSupabase(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const client = requireSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user || !user.email) {
    throw new Error('Silakan masuk kembali sebelum mengubah password.');
  }
  const { error: reauthErr } = await client.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (reauthErr) {
    throw new Error('Password saat ini tidak sesuai.');
  }
  const { error: updateErr } = await client.auth.updateUser({
    password: newPassword,
  });
  if (updateErr) {
    throw updateErr;
  }
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}
