/**
 * AuthScreenContent - Reusable auth screen component matching the prototype.
 * Supports both Login and Register modes with smooth switching,
 * form validation, and full prototype styling.
 */
import { useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import type { AuthMode } from '@/constants/types';
import { useAppContext } from '@/context/AppContext';
import { authService } from '@/services/authService';
import { validateConfirmPassword, validateEmail, validatePassword } from '@/utils/validation';
import { Icon } from '@/components/Icon';
import { Toast } from '@/components/Toast';
import { APP_LINKS } from '@/constants/links';

type Props = {
  initialMode?: AuthMode;
  onSuccess?: () => void;
};

export function AuthScreenContent({ initialMode = 'login', onSuccess }: Props) {
  const { toast, showToast } = useAppContext();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const emailRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const switchMode = (next: AuthMode) => {
    setErrors({});
    setPassword('');
    setConfirmPassword('');
    setMode(next);
  };

  const openPolicyLink = (url: string, name: string) => {
    if (!url) {
      showToast(`${name} page is not available yet.`);
      return;
    }
    void Linking.openURL(url).catch(() => showToast(`Unable to open ${name}.`));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const nextErrors: Record<string, string> = {};
    const emailResult = validateEmail(email);

    if (mode === 'register' && name.trim().length < 2) {
      nextErrors.name = 'Masukkan nama lengkap (minimal 2 karakter).';
    }
    if (!emailResult.valid) {
      nextErrors.email = emailResult.message;
    }
    if (!password) {
      nextErrors.password = 'Masukkan kata sandi.';
    } else if (mode === 'register' && !validatePassword(password).valid) {
      nextErrors.password = validatePassword(password).message;
    }
    if (mode === 'register' && !validateConfirmPassword(password, confirmPassword).valid) {
      nextErrors.confirmPassword = validateConfirmPassword(password, confirmPassword).message;
    }
    if (mode === 'register' && !terms) {
      nextErrors.terms = 'Setujui syarat dan kebijakan sebelum membuat akun.';
    }

    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) {
      AccessibilityInfo.announceForAccessibility(nextErrors[firstInvalid]);
      if (firstInvalid === 'email') emailRef.current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await authService.login(email, password);
        showToast('Berhasil masuk.');
        if (onSuccess) onSuccess(); else router.replace('/(tabs)');
      } else {
        const result = await authService.register(name, email, password);
        const message = result.confirmationRequired
          ? 'Akun dibuat. Periksa email untuk konfirmasi, lalu masuk.'
          : 'Akun dibuat. Silakan masuk.';
        Alert.alert('Pendaftaran berhasil', message, [{ text: 'OK', onPress: () => {
          if (onSuccess) onSuccess(); else router.replace('/login');
        } }]);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Terjadi kesalahan. Coba lagi.';
      showToast(message);
      AccessibilityInfo.announceForAccessibility(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    const result = validateEmail(email);
    if (!result.valid) {
      setErrors((current) => ({ ...current, email: result.message }));
      emailRef.current?.focus();
      return;
    }
    if (resetting) return;
    setResetting(true);
    try {
      await authService.requestPasswordReset(email);
      showToast('Jika email terdaftar, instruksi pemulihan telah dikirim.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Instruksi belum dapat dikirim.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Row */}
          <View style={styles.brandRow}>
            <View style={styles.brandIcon}>
              <Icon name="swap" size={20} color={Colors.lavender} />
            </View>
            <Text style={styles.brandTitle}>SkillSwap</Text>
          </View>

          {/* Orbit Art Graphic matching prototype */}
          <View style={styles.artContainer}>
            <View style={styles.outerRing} />
            <View style={[styles.orbitSkill, styles.orbitA]}>
              <Text style={styles.orbitSkillText}>UX</Text>
            </View>
            <View style={[styles.orbitSkill, styles.orbitB]}>
              <Text style={styles.orbitSkillText}>ES</Text>
            </View>
            <View style={[styles.orbitSkill, styles.orbitC]}>
              <Text style={styles.orbitSkillText}>JS</Text>
            </View>
            <View style={styles.orbitCenter}>
              <Icon name="swap" size={24} color={Colors.ink} />
            </View>
          </View>

          {/* Segmented Mode Switcher */}
          <View
            style={styles.segmented}
            accessibilityRole="tablist"
            accessibilityLabel="Sign in options"
          >
            <TouchableOpacity
              style={[styles.segmentBtn, mode === 'login' && styles.segmentBtnActive]}
              onPress={() => switchMode('login')}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'login' }}
            >
              <Text style={[styles.segmentText, mode === 'login' && styles.segmentTextActive]}>
                Log In
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, mode === 'register' && styles.segmentBtnActive]}
              onPress={() => switchMode('register')}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'register' }}
            >
              <Text style={[styles.segmentText, mode === 'register' && styles.segmentTextActive]}>
                Register
              </Text>
            </TouchableOpacity>
          </View>

          {/* Intro typography */}
          <View style={styles.introBox}>
            <Text style={styles.eyebrow}>
              {mode === 'login' ? 'WELCOME BACK' : 'JOIN THE COMMUNITY'}
            </Text>
            <Text style={styles.headline}>
              {mode === 'login' ? 'Good to see you again.' : 'Learn more, together.'}
            </Text>
            <Text style={styles.subheadline}>
              {mode === 'login'
                ? 'Sign in to continue swapping skills with students on campus.'
                : 'Create your free account and start exchanging skills with students like you.'}
            </Text>
          </View>

          {/* Auth Card */}
          <View style={styles.card}>
            <View style={styles.cardHeading}>
              <Text style={styles.cardTitle}>
                {mode === 'login' ? 'Log in' : 'Create account'}
              </Text>
              <Text style={styles.cardSub}>
                {mode === 'login' ? 'Enter your details below.' : 'It only takes a minute.'}
              </Text>
            </View>

            {/* Name (register only) */}
            {mode === 'register' && (
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Full name</Text>
                <View style={[styles.inputWrap, errors.name && styles.inputError]}>
                  <Icon name="user" size={18} color="#94949f" />
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Alex Morgan"
                    placeholderTextColor={Colors.muted}
                    autoComplete="name"
                    returnKeyType="next"
                    accessibilityLabel="Full name"
                  />
                </View>
                {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
              </View>
            )}

            {/* Email */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Email address</Text>
              <View style={[styles.inputWrap, errors.email && styles.inputError]}>
                <Icon name="mail" size={18} color="#94949f" />
                <TextInput
                  ref={emailRef}
                  style={styles.input}
                  value={email}
                  onChangeText={(value) => { setEmail(value); setErrors((current) => ({ ...current, email: '' })); }}
                  placeholder="you@example.com"
                  placeholderTextColor={Colors.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  returnKeyType="next"
                  accessibilityLabel="Email address"
                />
              </View>
              {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
            </View>

            {/* Password */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View style={[styles.inputWrap, errors.password && styles.inputError]}>
                <Icon name="lock" size={18} color="#94949f" />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                  placeholderTextColor={Colors.muted}
                  secureTextEntry={!showPassword}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  returnKeyType={mode === 'register' ? 'next' : 'done'}
                  onSubmitEditing={mode === 'login' ? handleSubmit : undefined}
                  accessibilityLabel="Password"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.iconButton}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  accessibilityRole="button"
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} color="#94949f" />
                </TouchableOpacity>
              </View>
              {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>

            {/* Confirm password (register only) */}
            {mode === 'register' && (
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Confirm password</Text>
                <View style={[styles.inputWrap, errors.confirmPassword && styles.inputError]}>
                  <Icon name="lock" size={18} color="#94949f" />
                  <TextInput
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Enter it again"
                    placeholderTextColor={Colors.muted}
                    secureTextEntry={!showConfirm}
                    autoComplete="new-password"
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                    accessibilityLabel="Confirm password"
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirm((v) => !v)}
                    style={styles.iconButton}
                    accessibilityLabel={showConfirm ? 'Hide password' : 'Show password'}
                    accessibilityRole="button"
                  >
                    <Icon name={showConfirm ? 'eyeOff' : 'eye'} size={18} color="#94949f" />
                  </TouchableOpacity>
                </View>
                {errors.confirmPassword ? (
                  <Text style={styles.errorText}>{errors.confirmPassword}</Text>
                ) : null}
              </View>
            )}

            {/* Options row */}
            {mode === 'login' ? (
              <View style={[styles.optionsRow, { justifyContent: 'flex-end' }]}>
                <TouchableOpacity
                  style={styles.forgotButton}
                  onPress={handlePasswordReset}
                  disabled={resetting || submitting}
                  accessibilityRole="link"
                  accessibilityLabel="Forgot password?"
                  accessibilityHint="Sends password recovery instructions if this email is registered"
                >
                  <Text style={styles.forgotText}>{resetting ? 'Sending…' : 'Forgot password?'}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.termsWrap}>
                <View style={styles.termsRow}>
                  <TouchableOpacity
                    style={styles.termsCheckboxButton}
                    onPress={() => setTerms((v) => !v)}
                    activeOpacity={0.7}
                    accessibilityRole="checkbox"
                    accessibilityLabel="I agree to the Terms and Privacy Policy"
                    accessibilityState={{ checked: terms }}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        terms && styles.checkboxChecked,
                        errors.terms && styles.checkboxError,
                      ]}
                    >
                      {terms && <Icon name="check" size={11} color={Colors.white} />}
                    </View>
                  </TouchableOpacity>
                  <Text style={styles.checkLabel}>
                    I agree to the{' '}
                    <Text
                      style={styles.linkText}
                      accessibilityRole="link"
                      accessibilityLabel="Terms of Service"
                      onPress={() => openPolicyLink(APP_LINKS.terms, 'Terms')}
                    >Terms</Text>{' '}and{' '}
                    <Text
                      style={styles.linkText}
                      accessibilityRole="link"
                      accessibilityLabel="Privacy Policy"
                      onPress={() => openPolicyLink(APP_LINKS.privacyPolicy, 'Privacy Policy')}
                    >Privacy Policy</Text>.
                  </Text>
                </View>
                {errors.terms ? <Text style={styles.errorText}>{errors.terms}</Text> : null}
              </View>
            )}

            {/* Submit Button */}
            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmit}
              disabled={submitting || resetting}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityState={{ disabled: submitting || resetting, busy: submitting }}
            >
              <Text style={styles.submitText}>
                {submitting ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
              </Text>
              <Icon name="arrow" size={18} color={Colors.white} />
            </TouchableOpacity>

            {/* Switch mode */}
            <View style={styles.switchRow}>
              <Text style={styles.switchText}>
                {mode === 'login' ? 'New to SkillSwap?' : 'Already have an account?'}
              </Text>
              <TouchableOpacity
                onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}
                style={styles.switchButton}
                accessibilityRole="link"
              >
                <Text style={styles.switchLink}>
                  {mode === 'login' ? 'Create an account' : 'Log in'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Footnote */}
          <Text style={styles.footnote}>
            Free for university students · No payment required
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {toast ? <Toast message={toast} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.paper,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 36,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginBottom: 18,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.35,
  },
  artContainer: {
    width: 150,
    height: 100,
    alignSelf: 'center',
    position: 'relative',
    marginBottom: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerRing: {
    position: 'absolute',
    width: 138,
    height: 86,
    borderRadius: 43,
    borderWidth: 1.5,
    borderColor: Colors.gray,
  },
  orbitSkill: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: Colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  orbitA: {
    left: 2,
    top: 30,
    backgroundColor: Colors.blue,
  },
  orbitB: {
    right: 6,
    top: 6,
    backgroundColor: '#f4d991',
  },
  orbitC: {
    right: 2,
    bottom: 4,
    backgroundColor: Colors.white,
    ...Shadow.card,
  },
  orbitSkillText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.ink,
  },
  orbitCenter: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#bbb5f2',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    ...Shadow.button,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#e9e8ed',
    padding: 4,
    borderRadius: Radius.full,
    marginBottom: 18,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 280,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  segmentBtnActive: {
    backgroundColor: Colors.white,
    ...Shadow.card,
  },
  segmentText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.muted,
  },
  segmentTextActive: {
    color: Colors.ink,
  },
  introBox: {
    alignItems: 'center',
    marginBottom: 16,
  },
  eyebrow: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.3,
    color: Colors.muted,
    marginBottom: 4,
  },
  headline: {
    fontFamily: Typography.fontFamily,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: Colors.ink,
    textAlign: 'center',
    marginBottom: 7,
  },
  subheadline: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 320,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.line,
    ...Shadow.card,
  },
  cardHeading: {
    marginBottom: 2,
  },
  cardTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: Colors.ink,
  },
  cardSub: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 4,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    borderWidth: 1,
    borderColor: Colors.gray,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: '#fbfbfc',
  },
  inputError: {
    borderColor: Colors.danger,
    backgroundColor: '#fffafa',
  },
  input: {
    fontFamily: Typography.fontFamily,
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink,
    paddingVertical: 0,
  },
  errorText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.danger,
    fontWeight: '600',
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minHeight: 48,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.gray,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.lavenderDark,
    borderColor: Colors.lavenderDark,
  },
  checkboxError: {
    borderColor: Colors.danger,
  },
  checkLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.muted,
    flex: 1,
  },
  linkText: {
    color: Colors.lavenderDark,
    fontWeight: '700',
  },
  forgotText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.lavenderDark,
  },
  forgotButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsWrap: {
    gap: 5,
    paddingVertical: 2,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  termsCheckboxButton: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    backgroundColor: Colors.ink,
    marginTop: 4,
    ...Shadow.button,
  },
  submitText: {
    fontFamily: Typography.fontFamily,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.white,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    paddingTop: 16,
    marginTop: 4,
  },
  switchText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.muted,
  },
  switchButton: {
    marginLeft: 4,
    minHeight: 48,
    justifyContent: 'center',
  },
  switchLink: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.lavenderDark,
  },
  footnote: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 18,
  },
});
