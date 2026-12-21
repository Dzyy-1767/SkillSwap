import { useCallback, useEffect, useState } from 'react';
import type { UserProfile } from '@/constants/types';
import { saveMyAvatar, type SavedAvatar } from '@/services/avatarService';
import { getApiErrorMessage } from '@/services/apiError';
import { profileService } from '@/services/profileService';

const emptyProfile: UserProfile = {
  name: '',
  major: '',
  year: '',
  image: '',
  availability: '',
  bio: '',
  teaches: [],
  learns: [],
};

type ProfileState = {
  userId: string | null;
  profile: UserProfile;
  isLoading: boolean;
  error: string | null;
};

function createEmptyProfile(): UserProfile {
  return { ...emptyProfile, teaches: [], learns: [] };
}

function loadingState(userId: string): ProfileState {
  return { userId, profile: createEmptyProfile(), isLoading: true, error: null };
}

export function useProfile(authUserId?: string | null) {
  const [state, setState] = useState<ProfileState>({
    userId: null,
    profile: createEmptyProfile(),
    isLoading: true,
    error: null,
  });
  const currentUserId = authUserId ?? null;
  const isCurrentState = currentUserId !== null && state.userId === currentUserId;
  const profile = isCurrentState ? state.profile : createEmptyProfile();
  const isLoading = currentUserId !== null && (!isCurrentState || state.isLoading);
  const error = isCurrentState ? state.error : null;

  const reload = useCallback(async (options?: { silent?: boolean }) => {
    if (!currentUserId) return;
    const silent = options?.silent ?? false;
    if (!silent) {
      setState((current) => current.userId === currentUserId
        ? { ...current, isLoading: true, error: null }
        : loadingState(currentUserId));
    }
    try {
      const data = await profileService.getMyProfile();
      setState({ userId: currentUserId, profile: data, isLoading: false, error: null });
    } catch (cause) {
      if (silent) return;
      setState((current) => ({
        userId: currentUserId,
        profile: current.userId === currentUserId ? current.profile : createEmptyProfile(),
        isLoading: false,
        error: getApiErrorMessage(
          cause,
          'Profil tidak dapat dimuat. Periksa setup database lalu coba lagi.'
        ),
      }));
    }
  }, [currentUserId]);

  const saveProfile = useCallback(async (updated: UserProfile) => {
    if (!currentUserId) throw new Error('You must be signed in to save a profile');

    setState((current) => current.userId === currentUserId
      ? { ...current, isLoading: true, error: null }
      : loadingState(currentUserId));
    try {
      await profileService.saveMyProfile(updated);
      setState({ userId: currentUserId, profile: updated, isLoading: false, error: null });
    } catch (cause) {
      setState((current) => ({
        userId: currentUserId,
        profile: current.userId === currentUserId ? current.profile : createEmptyProfile(),
        isLoading: false,
        error: getApiErrorMessage(
          cause,
          'Profil belum tersimpan. Periksa kebijakan database.'
        ),
      }));
      throw cause;
    }
  }, [currentUserId]);

  const saveAvatar = useCallback(async (base64: string): Promise<SavedAvatar> => {
    if (!currentUserId) throw new Error('You must be signed in to save a profile photo');
    const savedAvatar = await saveMyAvatar(base64);
    setState((current) => current.userId === currentUserId
      ? {
          ...current,
          profile: {
            ...current.profile,
            image: savedAvatar.image,
            avatarPath: savedAvatar.path,
          },
          error: null,
        }
      : current);
    return savedAvatar;
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) return;
    let active = true;
    void profileService.getMyProfile()
      .then((data) => {
        if (active) {
          setState({ userId: currentUserId, profile: data, isLoading: false, error: null });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setState({
            userId: currentUserId,
            profile: createEmptyProfile(),
            isLoading: false,
            error: getApiErrorMessage(
              cause,
              'Profil tidak dapat dimuat. Periksa setup database lalu coba lagi.'
            ),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [currentUserId]);

  return { profile, isLoading, error, saveProfile, saveAvatar, reload };
}
