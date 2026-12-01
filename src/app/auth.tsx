/**
 * Auth screen - Route: /auth
 * Displays Login or Register based on params, defaulting to login.
 */
import { useLocalSearchParams } from 'expo-router';
import { AuthScreenContent } from '@/components/AuthScreenContent';
import type { AuthMode } from '@/constants/types';

export default function AuthScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const initialMode: AuthMode = params.mode === 'register' ? 'register' : 'login';

  return <AuthScreenContent initialMode={initialMode} />;
}
