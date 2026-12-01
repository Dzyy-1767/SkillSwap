import 'react-native-url-polyfill/auto';

import { AppState, type AppStateStatus } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { secureStorageAdapter } from '@/services/secureStorageAdapter';
import { API_REQUEST_TIMEOUT_TOKEN } from '@/services/apiError';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
const REQUEST_TIMEOUT_MS = 15_000;
const nativeFetch = fetch;

export const SUPABASE_AUTH_STORAGE_KEY = 'skillswap-auth-session-v1';
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let supabaseClient: SupabaseClient | null = null;

const fetchWithTimeout: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const requestSignal = init?.signal;
  let timedOut = false;
  const abortFromRequest = () => controller.abort();

  if (requestSignal?.aborted) controller.abort();
  else requestSignal?.addEventListener('abort', abortFromRequest, { once: true });

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    return await nativeFetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (timedOut && !requestSignal?.aborted) {
      throw new Error(API_REQUEST_TIMEOUT_TOKEN);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    requestSignal?.removeEventListener('abort', abortFromRequest);
  }
};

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
      global: { fetch: fetchWithTimeout },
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
