export type ValidationResult = {
  valid: boolean;
  message: string;
};

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  'password1234',
  '12345678',
  '123456789',
  'qwerty123',
  'letmein123',
  'welcome123',
  'admin123',
  'iloveyou1',
]);

export function validateEmail(input: unknown): ValidationResult {
  if (typeof input !== 'string') {
    return { valid: false, message: 'Masukkan alamat email yang valid.' };
  }

  const email = input.trim().toLowerCase();
  if (!email) return { valid: false, message: 'Masukkan alamat email.' };
  if (email.length > 254) {
    return { valid: false, message: 'Email maksimal 254 karakter.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { valid: false, message: 'Periksa format alamat email Anda.' };
  }

  return { valid: true, message: '' };
}

export function validatePassword(input: unknown): ValidationResult {
  if (typeof input !== 'string') {
    return { valid: false, message: 'Masukkan kata sandi.' };
  }
  if (input.length < 8) {
    return { valid: false, message: 'Kata sandi harus memiliki minimal 8 karakter.' };
  }
  if (input.length > 64) {
    return { valid: false, message: 'Kata sandi maksimal 64 karakter.' };
  }
  if (!/[A-Za-z]/.test(input) || !/[0-9]/.test(input)) {
    return { valid: false, message: 'Gunakan setidaknya satu huruf dan satu angka.' };
  }
  if (COMMON_PASSWORDS.has(input.toLowerCase())) {
    return { valid: false, message: 'Kata sandi ini terlalu umum. Pilih kata sandi lain.' };
  }

  return { valid: true, message: '' };
}

export function validateConfirmPassword(
  password: unknown,
  confirmation: unknown
): ValidationResult {
  if (typeof password !== 'string' || typeof confirmation !== 'string') {
    return { valid: false, message: 'Konfirmasi kata sandi tidak valid.' };
  }
  if (!confirmation) {
    return { valid: false, message: 'Ulangi kata sandi Anda.' };
  }
  if (password !== confirmation) {
    return { valid: false, message: 'Kata sandi tidak cocok.' };
  }

  return { valid: true, message: '' };
}
