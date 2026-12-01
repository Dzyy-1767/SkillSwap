import { getSupabaseClient } from '@/services/supabase';

export const AVATAR_BUCKET = 'profile-avatars';
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const SIGNED_URL_TTL_SECONDS = 60 * 60;

function isRemoteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export async function resolveAvatarUrls(
  avatarPaths: (string | null | undefined)[]
): Promise<Map<string, string>> {
  const uniquePaths = [...new Set(avatarPaths.filter(
    (path): path is string => typeof path === 'string' && path.length > 0 && !isRemoteUrl(path)
  ))];
  const resolved = new Map<string, string>();

  for (const path of avatarPaths) {
    if (path && isRemoteUrl(path)) resolved.set(path, path);
  }
  if (!uniquePaths.length) return resolved;

  const { data, error } = await getSupabaseClient()
    .storage
    .from(AVATAR_BUCKET)
    .createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);
  if (error) throw error;

  for (const item of data) {
    if (item.error || !item.path || !item.signedUrl) {
      throw new Error(item.error || 'A profile photo could not be loaded.');
    }
    resolved.set(item.path, item.signedUrl);
  }
  return resolved;
}

function decodeBase64(value: string): ArrayBuffer {
  const base64 = value.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

export type SavedAvatar = {
  path: string;
  image: string;
  oldAvatarCleanupFailed: boolean;
};

export async function saveMyAvatar(base64: string): Promise<SavedAvatar> {
  if (!base64) throw new Error('Foto kamera kosong. Ambil ulang foto profil Anda.');
  if (base64.length > Math.ceil(MAX_AVATAR_BYTES * 4 / 3) + 128) {
    throw new Error('Ukuran foto maksimal 5 MB. Ambil foto dengan resolusi lebih rendah.');
  }

  const client = getSupabaseClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('Silakan login kembali untuk menyimpan foto profil.');

  const { data: currentProfile, error: profileError } = await client
    .from('profiles')
    .select('avatar_url')
    .eq('id', authData.user.id)
    .single();
  if (profileError) throw profileError;

  const bytes = decodeBase64(base64);
  if (bytes.byteLength > MAX_AVATAR_BYTES) {
    throw new Error('Ukuran foto maksimal 5 MB. Ambil foto dengan resolusi lebih rendah.');
  }

  const path = `${authData.user.id}/${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}.jpg`;
  const storage = client.storage.from(AVATAR_BUCKET);
  const { error: uploadError } = await storage.upload(path, bytes, {
    cacheControl: '3600',
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const { data: signedUrlData, error: signedUrlError } = await storage
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (signedUrlError) {
    const { error: cleanupError } = await storage.remove([path]);
    if (cleanupError) {
      throw new Error('Foto gagal disiapkan dan file sementara belum dapat dihapus.');
    }
    throw signedUrlError;
  }

  const { data: updatedProfile, error: updateError } = await client
    .from('profiles')
    .update({ avatar_url: path })
    .eq('id', authData.user.id)
    .select('id')
    .maybeSingle();
  if (updateError || !updatedProfile) {
    const { error: cleanupError } = await storage.remove([path]);
    if (cleanupError) {
      throw new Error('Foto profil belum diperbarui dan file sementara belum dapat dihapus.');
    }
    if (updateError) throw updateError;
    throw new Error('Profil tidak ditemukan. Foto profil belum diperbarui.');
  }

  const oldPath = currentProfile.avatar_url;
  let oldAvatarCleanupFailed = false;
  if (oldPath && !isRemoteUrl(oldPath) && oldPath !== path) {
    const { error: cleanupError } = await storage.remove([oldPath]);
    oldAvatarCleanupFailed = Boolean(cleanupError);
  }

  return {
    path,
    image: signedUrlData.signedUrl,
    oldAvatarCleanupFailed,
  };
}
