import 'react-native-url-polyfill/auto';

import { AppState, type AppStateStatus } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { secureStorageAdapter } from '@/services/secureStorageAdapter';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const SUPABASE_AUTH_STORAGE_KEY = 'skillswap-auth-session-v1';
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let supabaseClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: secureStorageAdapter,
        storageKey: SUPABASE_AUTH_STORAGE_KEY,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }

  return supabaseClient;
}

export function observeAuthAppState(): () => void {
  if (!isSupabaseConfigured) return () => undefined;

  const auth = getSupabaseClient().auth;
  const syncRefreshState = (state: AppStateStatus) => {
    if (state === 'active') auth.startAutoRefresh();
    else auth.stopAutoRefresh();
  };

  syncRefreshState((AppState.currentState ?? 'active') as AppStateStatus);
  const subscription = AppState.addEventListener('change', syncRefreshState);
  return () => subscription.remove();
}
