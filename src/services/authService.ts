import type { User } from '@supabase/supabase-js';
import {
  clearEncryptedSession,
} from '@/services/secureStorageAdapter';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  SUPABASE_AUTH_STORAGE_KEY,
} from '@/services/supabase';
import { API_REQUEST_TIMEOUT_TOKEN, getApiErrorMessage } from '@/services/apiError';

export type AuthUser = {
  id: string;
  email: string | null;
};

type AuthOperation = 'login' | 'register' | 'password-reset' | 'session' | 'logout';
let suppressRegistrationEvents = false;

export class AuthServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthServiceError';
  }
}

function toAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null;
  return { id: user.id, email: user.email ?? null };
}

function safeErrorMessage(error: unknown, operation: AuthOperation): string {
  const value = error as { code?: string; status?: number; name?: string; message?: string };
  const code = value?.code?.toLowerCase() ?? '';
  const name = value?.name?.toLowerCase() ?? '';
  const message = value?.message?.toLowerCase() ?? '';

  if (!isSupabaseConfigured || message === 'supabase_not_configured') {
    return 'Koneksi autentikasi belum dikonfigurasi. Hubungi pengelola aplikasi.';
  }
  if (
    value?.status === 429 ||
    code.includes('rate') ||
    message.includes('rate limit') ||
    message.includes('too many requests')
  ) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  if (message.includes(API_REQUEST_TIMEOUT_TOKEN.toLowerCase())) {
    return getApiErrorMessage(error, 'Server terlalu lama merespons. Coba lagi beberapa saat.');
  }
  if (typeof value?.status === 'number' && value.status >= 500) {
    return getApiErrorMessage(error, 'Server sedang bermasalah. Coba lagi beberapa saat.');
  }
  if (
    name.includes('retryablefetch') ||
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('fetch failed')
  ) {
    return 'Koneksi bermasalah. Periksa internet Anda lalu coba lagi.';
  }
  if (operation === 'login') return 'Email atau kata sandi salah.';
  if (operation === 'register') {
    return 'Tidak dapat membuat akun dengan email ini. Periksa email atau coba masuk.';
  }
  if (operation === 'password-reset') {
    return 'Instruksi belum dapat dikirim. Periksa koneksi lalu coba lagi.';
  }
  if (operation === 'logout') return 'Sesi lokal sudah dihapus, tetapi proses keluar perlu dicoba lagi.';
  return 'Sesi tidak dapat dipulihkan. Silakan masuk kembali.';
}

function ensureConfigured(): void {
  if (!isSupabaseConfigured) throw new AuthServiceError(safeErrorMessage(null, 'session'));
}

export const authService = {
  async register(
    fullName: string,
    email: string,
    password: string
  ): Promise<{ user: AuthUser | null; confirmationRequired: boolean }> {
    ensureConfigured();
    const client = getSupabaseClient();
    suppressRegistrationEvents = true;
    try {
      const { data, error } = await client.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (error) throw new AuthServiceError(safeErrorMessage(error, 'register'));

      // Supabase may create a session when email confirmation is disabled.
      // Sprint 02 deliberately requires a separate login after registration.
      if (data.session) {
        const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
        await clearEncryptedSession(SUPABASE_AUTH_STORAGE_KEY);
        if (signOutError) {
          throw new AuthServiceError('Akun dibuat, tetapi sesi belum dapat dibersihkan. Coba masuk kembali.');
        }
      }

      return {
        user: toAuthUser(data.user),
        confirmationRequired: !data.session,
      };
    } finally {
      suppressRegistrationEvents = false;
    }
  },

  async login(email: string, password: string): Promise<AuthUser> {
    ensureConfigured();
    const { data, error } = await getSupabaseClient().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new AuthServiceError(safeErrorMessage(error, 'login'));
    const user = toAuthUser(data.user);
    if (!user) throw new AuthServiceError('Email atau kata sandi salah.');
    return user;
  },

  async logout(): Promise<void> {
    let signOutError: unknown = null;
    if (isSupabaseConfigured) {
      const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' });
      signOutError = error;
    }

    try {
      await clearEncryptedSession(SUPABASE_AUTH_STORAGE_KEY);
    } catch {
      throw new AuthServiceError('Sesi lokal tidak dapat dihapus. Coba lagi sebelum menutup aplikasi.');
    }
    if (signOutError) throw new AuthServiceError(safeErrorMessage(signOutError, 'logout'));
  },

  async getSession(): Promise<AuthUser | null> {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error) throw new AuthServiceError(safeErrorMessage(error, 'session'));
    return toAuthUser(data.session?.user);
  },

  onAuthChange(callback: (user: AuthUser | null) => void): () => void {
    if (!isSupabaseConfigured) return () => undefined;
    const { data } = getSupabaseClient().auth.onAuthStateChange((_event, session) => {
      if (suppressRegistrationEvents) return;
      callback(toAuthUser(session?.user));
    });
    return () => data.subscription.unsubscribe();
  },

  async requestPasswordReset(email: string): Promise<void> {
    ensureConfigured();
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(
      email.trim().toLowerCase()
    );
    if (error) throw new AuthServiceError(safeErrorMessage(error, 'password-reset'));
  },
};
