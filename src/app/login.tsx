/**
 * Login screen - Dedicated route: /login
 * Matches prototype's Login screen.
 */
import { AuthScreenContent } from '@/components/AuthScreenContent';

export default function LoginScreen() {
  return <AuthScreenContent initialMode="login" />;
}
