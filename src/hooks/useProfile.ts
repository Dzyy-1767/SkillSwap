import { useCallback, useEffect, useState } from 'react';
import { profileService } from '@/services/profileService';
import type { UserProfile } from '@/constants/types';

const emptyProfile: UserProfile = {
  name: '', major: '', year: '', image: '', availability: '', bio: '', teaches: [], learns: [],
};

export function useProfile(authUserId?: string | null) {
  const [profile, setProfile] = useState<UserProfile>(emptyProfile);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await profileService.getMyProfile();
      setProfile(data);
    } catch {
      setError('Profil belum dapat dimuat. Periksa koneksi lalu coba lagi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveProfile = useCallback(async (updated: UserProfile) => {
    setIsLoading(true);
    try {
      await profileService.saveMyProfile(updated);
      setProfile(updated);
      return true;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    if (authUserId) {
      void profileService.getMyProfile()
        .then((data) => {
          if (mounted) {
            setProfile(data);
            setError(null);
          }
        })
        .catch(() => {
          if (mounted) setError('Profil belum dapat dimuat. Periksa koneksi lalu coba lagi.');
        })
        .finally(() => {
          if (mounted) setIsLoading(false);
        });
    }
    return () => {
      mounted = false;
    };
  }, [authUserId]);

  return { profile, setProfile, isLoading, error, saveProfile, reload: loadProfile };
}
