/**
 * Register screen - Dedicated route: /register
 * Matches prototype's Create account screen.
 */
import { AuthScreenContent } from '@/components/AuthScreenContent';

export default function RegisterScreen() {
  return <AuthScreenContent initialMode="register" />;
}
