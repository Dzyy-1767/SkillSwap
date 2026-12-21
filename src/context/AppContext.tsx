/**
 * AppContext - shared app state backed by the signed-in Supabase user.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import * as Network from 'expo-network';
import type { FollowSummary, MeetingCoordinate, Student, SwapRequest, UserProfile } from '@/constants/types';
import { useProfile } from '@/hooks/useProfile';
import { authService, type AuthUser } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiError';
import { discoveryService } from '@/services/discoveryService';
import { deriveFollowStatus, EMPTY_FOLLOW_SUMMARY, followService } from '@/services/followService';
import { notificationService } from '@/services/notificationService';
import { ratingService, type PublicRatingSummary } from '@/services/ratingService';
import { observeAuthAppState } from '@/services/supabase';
import { swapService } from '@/services/swapService';

type MeetingMode = 'Offline' | 'Online';
type RefreshOptions = { silent?: boolean };
const FOREGROUND_REFRESH_COOLDOWN_MS = 2_000;

type AppContextValue = {
  requests: SwapRequest[];
  swapPartners: Record<string, Student>;
  students: Student[];
  profile: UserProfile;
  profileRating: PublicRatingSummary | null;
  profileRatingLoading: boolean;
  profileRatingError: string | null;
  ownFollowSummary: FollowSummary;
  ownFollowLoading: boolean;
  followSummaries: Record<string, FollowSummary>;
  followBusyIds: Record<string, boolean>;
  selected: Student | null;
  setSelected: (student: Student | null) => void;
  toast: string;
  showToast: (message: string) => void;
  submitRequest: (student: Student) => Promise<boolean>;
  respondToRequest: (
    id: string,
    status: 'accepted' | 'declined',
    meeting?: {
      mode: MeetingMode;
      detail: string;
      scheduledAt: string;
      coordinates?: MeetingCoordinate;
    }
  ) => Promise<boolean>;
  cancelRequest: (id: string) => Promise<boolean>;
  completeSwap: (
    id: string,
    rating?: number,
    review?: string,
    feedbackTags?: string[]
  ) => Promise<boolean>;
  rateSwap: (
    id: string,
    rating: number,
    review?: string,
    feedbackTags?: string[]
  ) => Promise<boolean>;
  saveProfile: (profile: UserProfile) => Promise<boolean>;
  saveAvatar: (base64: string) => Promise<boolean>;
  reloadProfile: (options?: RefreshOptions) => Promise<void>;
  reloadDiscover: (options?: RefreshOptions) => Promise<boolean>;
  reloadSwaps: (options?: RefreshOptions) => Promise<boolean>;
  refreshProfileRating: (options?: RefreshOptions) => Promise<void>;
  refreshFollowSummaries: (options?: RefreshOptions) => Promise<void>;
  toggleFollow: (student: Student) => Promise<boolean>;
  isAuthenticated: boolean;
  isLoading: boolean;
  authUser: AuthUser | null;
  profileLoading: boolean;
  profileError: string | null;
  discoverLoading: boolean;
  discoverError: string | null;
  swapsLoading: boolean;
  swapsError: string | null;
  isOffline: boolean;
  logout: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

function getSwapFailureMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.includes('pending request already exists')) {
    return 'Permintaan swap untuk mahasiswa ini masih menunggu jawaban.';
  }
  return getApiErrorMessage(error, fallback);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const networkState = Network.useNetworkState();
  const isOffline = networkState.isConnected === false || networkState.isInternetReachable === false;
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const authUserId = useRef<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [requests, setRequests] = useState<SwapRequest[]>([]);
  const [swapPartners, setSwapPartners] = useState<Record<string, Student>>({});
  const [students, setStudents] = useState<Student[]>([]);
  const [profileRating, setProfileRating] = useState<PublicRatingSummary | null>(null);
  const [profileRatingLoading, setProfileRatingLoading] = useState(false);
  const [profileRatingError, setProfileRatingError] = useState<string | null>(null);
  const [ownFollowSummary, setOwnFollowSummary] = useState<FollowSummary>(EMPTY_FOLLOW_SUMMARY);
  const [ownFollowLoading, setOwnFollowLoading] = useState(false);
  const [followSummaries, setFollowSummaries] = useState<Record<string, FollowSummary>>({});
  const [followBusyIds, setFollowBusyIds] = useState<Record<string, boolean>>({});
  const followBusyRef = useRef<Set<string>>(new Set());
  const studentsRef = useRef<Student[]>([]);
  const [selected, setSelected] = useState<Student | null>(null);
  const [toast, setToast] = useState('');
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);
  const [swapsLoading, setSwapsLoading] = useState(false);
  const [swapsError, setSwapsError] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasOffline = useRef(false);
  const appStateRef = useRef<AppStateStatus>((AppState.currentState ?? 'active') as AppStateStatus);
  const lastForegroundRefreshRef = useRef(0);
  const {
    profile,
    isLoading: profileLoading,
    error: profileError,
    saveProfile: saveProfileToSupabase,
    saveAvatar: saveAvatarToSupabase,
    reload: reloadProfile,
  } = useProfile(authUser?.id);
  const isAuthenticated = Boolean(authUser);
  const userId = authUser?.id ?? null;

  const applyAuthUser = useCallback((user: AuthUser | null) => {
    const nextId = user?.id ?? null;
    if (authUserId.current !== nextId) {
      authUserId.current = nextId;
      setRequests([]);
      setSwapPartners({});
      setStudents([]);
      setSelected(null);
      setDiscoverError(null);
      setSwapsError(null);
      setDiscoverLoading(Boolean(nextId));
      setSwapsLoading(Boolean(nextId));
      setProfileRating(null);
      setProfileRatingLoading(Boolean(nextId));
      setProfileRatingError(null);
      setOwnFollowSummary(EMPTY_FOLLOW_SUMMARY);
      setOwnFollowLoading(Boolean(nextId));
      setFollowSummaries({});
      setFollowBusyIds({});
      followBusyRef.current.clear();
    }
    setAuthUser(user);
  }, []);

  useEffect(() => {
    let mounted = true;
    const stopAppState = observeAuthAppState();
    const unsubscribe = authService.onAuthChange((user) => {
      if (mounted) applyAuthUser(user);
    });
    void authService.getSession()
      .then((user) => { if (mounted) applyAuthUser(user); })
      .catch(() => { if (mounted) applyAuthUser(null); })
      .finally(() => { if (mounted) setIsLoading(false); });
    return () => { mounted = false; unsubscribe(); stopAppState(); };
  }, [applyAuthUser]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    const duration = Math.max(4000, message.length * 55);
    toastTimer.current = setTimeout(() => setToast(''), duration);
  }, []);

  const fetchDiscover = useCallback(async () => {
    if (!userId) return [];
    return discoveryService.listDiscoverableStudents(userId, profile);
  }, [profile, userId]);

  const fetchProfileRating = useCallback(async () => {
    if (!userId) return null;
    return ratingService.getPublicSummary(userId);
  }, [userId]);

  const refreshProfileRating = useCallback(async (options?: RefreshOptions) => {
    if (!userId) return;
    const silent = options?.silent ?? false;
    if (!silent) {
      setProfileRatingLoading(true);
      setProfileRatingError(null);
    }
    try {
      setProfileRating(await fetchProfileRating());
      setProfileRatingError(null);
    } catch (error) {
      if (!silent) {
        setProfileRatingError(getApiErrorMessage(error, 'Ringkasan rating belum dapat dimuat.'));
      }
    } finally {
      if (!silent) setProfileRatingLoading(false);
    }
  }, [fetchProfileRating, userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void fetchProfileRating()
      .then((summary) => {
        if (active) {
          setProfileRating(summary);
          setProfileRatingError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setProfileRatingError(getApiErrorMessage(error, 'Ringkasan rating belum dapat dimuat.'));
        }
      })
      .finally(() => {
        if (active) setProfileRatingLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchProfileRating, userId]);

  const reloadDiscover = useCallback(async (options?: RefreshOptions): Promise<boolean> => {
    if (!userId) return false;
    const silent = options?.silent ?? false;
    if (!silent) {
      setDiscoverLoading(true);
      setDiscoverError(null);
    }
    try {
      setStudents(await fetchDiscover());
      setDiscoverError(null);
      return true;
    } catch (error) {
      if (!silent) {
        setStudents([]);
        setDiscoverError(getApiErrorMessage(
          error,
          'Discover tidak dapat dimuat. Periksa setup database lalu coba lagi.'
        ));
      }
      return false;
    } finally {
      if (!silent) setDiscoverLoading(false);
    }
  }, [fetchDiscover, userId]);

  useEffect(() => {
    if (!userId || profileLoading) return;
    let active = true;
    void fetchDiscover()
      .then((results) => {
        if (active) {
          setStudents(results);
          setDiscoverError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setStudents([]);
          setDiscoverError(getApiErrorMessage(
            error,
            'Discover tidak dapat dimuat. Periksa setup database lalu coba lagi.'
          ));
        }
      })
      .finally(() => {
        if (active) setDiscoverLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchDiscover, profileLoading, userId]);

  const fetchSwaps = useCallback(async () => {
    if (!userId) return { requests: [], partnersById: {} };
    return swapService.listMySwaps();
  }, [userId]);

  const reloadSwaps = useCallback(async (options?: RefreshOptions): Promise<boolean> => {
    if (!userId) return false;
    const silent = options?.silent ?? false;
    if (!silent) {
      setSwapsLoading(true);
      setSwapsError(null);
    }
    try {
      const result = await fetchSwaps();
      setRequests(result.requests);
      setSwapPartners(result.partnersById);
      setSwapsError(null);
      return true;
    } catch (error) {
      if (!silent) {
        setRequests([]);
        setSwapPartners({});
        setSwapsError(getApiErrorMessage(
          error,
          'Swap tidak dapat dimuat. Periksa schema dan kebijakan akses.'
        ));
      }
      return false;
    } finally {
      if (!silent) setSwapsLoading(false);
    }
  }, [fetchSwaps, userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void fetchSwaps()
      .then((result) => {
        if (active) {
          setRequests(result.requests);
          setSwapPartners(result.partnersById);
          setSwapsError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setRequests([]);
          setSwapPartners({});
          setSwapsError(getApiErrorMessage(
            error,
            'Swap tidak dapat dimuat. Periksa schema dan kebijakan akses.'
          ));
        }
      })
      .finally(() => {
        if (active) setSwapsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchSwaps, userId]);

  useEffect(() => {
    studentsRef.current = students;
  }, [students]);

  const fetchFollowSummariesFor = useCallback(async (profileIds: string[]) => {
    if (!userId) return null;
    return followService.getSummaries([userId, ...profileIds]);
  }, [userId]);

  const refreshFollowSummaries = useCallback(async (options?: RefreshOptions) => {
    if (!userId) return;
    const silent = options?.silent ?? false;
    if (!silent) setOwnFollowLoading(true);
    try {
      const targetIds = studentsRef.current.map((student) => student.id);
      const summaries = await fetchFollowSummariesFor(targetIds);
      if (!summaries) return;
      setOwnFollowSummary(summaries[userId] ?? EMPTY_FOLLOW_SUMMARY);
      setFollowSummaries((previous) => {
        const next = { ...previous };
        for (const id of targetIds) {
          next[id] = summaries[id] ?? EMPTY_FOLLOW_SUMMARY;
        }
        return next;
      });
    } catch {
      // Keep existing follow state on transient errors or before migration is applied.
    } finally {
      if (!silent) setOwnFollowLoading(false);
    }
  }, [fetchFollowSummariesFor, userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const targetIds = students.map((student) => student.id);
    void fetchFollowSummariesFor(targetIds)
      .then((summaries) => {
        if (!active || !summaries) return;
        setOwnFollowSummary(summaries[userId] ?? EMPTY_FOLLOW_SUMMARY);
        setFollowSummaries((previous) => {
          const next = { ...previous };
          for (const id of targetIds) {
            next[id] = summaries[id] ?? EMPTY_FOLLOW_SUMMARY;
          }
          return next;
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setOwnFollowLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchFollowSummariesFor, students, userId]);

  const toggleFollow = useCallback(async (student: Student): Promise<boolean> => {
    if (!userId || student.id === userId) return false;
    if (followBusyRef.current.has(student.id)) return false;

    const previousTarget = followSummaries[student.id] ?? EMPTY_FOLLOW_SUMMARY;
    const previousOwn = ownFollowSummary;
    const nextIsFollowing = !previousTarget.isFollowing;
    const nextStatus = deriveFollowStatus(nextIsFollowing, previousTarget.isFollower);
    const delta = nextIsFollowing ? 1 : -1;

    followBusyRef.current.add(student.id);
    setFollowBusyIds((current) => ({ ...current, [student.id]: true }));
    setFollowSummaries((current) => ({
      ...current,
      [student.id]: {
        ...previousTarget,
        followersCount: Math.max(0, previousTarget.followersCount + delta),
        isFollowing: nextIsFollowing,
        status: nextStatus,
      },
    }));
    setOwnFollowSummary((current) => ({
      ...current,
      followingCount: Math.max(0, current.followingCount + delta),
    }));

    try {
      if (nextIsFollowing) {
        await followService.follow(userId, student.id);
        showToast(nextStatus === 'mutual'
          ? `Kamu dan ${student.name} sekarang saling mengikuti.`
          : `Sekarang mengikuti ${student.name}.`);
      } else {
        await followService.unfollow(userId, student.id);
        showToast(`Berhenti mengikuti ${student.name}.`);
      }

      const fresh = await followService.getSummaries([userId, student.id]);
      setOwnFollowSummary(fresh[userId] ?? EMPTY_FOLLOW_SUMMARY);
      setFollowSummaries((current) => ({
        ...current,
        [student.id]: fresh[student.id] ?? EMPTY_FOLLOW_SUMMARY,
      }));
      return true;
    } catch (error) {
      setFollowSummaries((current) => ({
        ...current,
        [student.id]: previousTarget,
      }));
      setOwnFollowSummary(previousOwn);
      showToast(getApiErrorMessage(
        error,
        'Status follow belum dapat diperbarui. Periksa migrasi database lalu coba lagi.'
      ));
      return false;
    } finally {
      followBusyRef.current.delete(student.id);
      setFollowBusyIds((current) => {
        const next = { ...current };
        delete next[student.id];
        return next;
      });
    }
  }, [followSummaries, ownFollowSummary, showToast, userId]);

  useEffect(() => {
    if (isOffline) {
      wasOffline.current = true;
      return;
    }
    if (!wasOffline.current || !userId) return;
    wasOffline.current = false;
    void Promise.all([
      reloadProfile(),
      reloadDiscover(),
      reloadSwaps(),
      refreshProfileRating(),
      refreshFollowSummaries(),
    ]);
  }, [isOffline, refreshFollowSummaries, refreshProfileRating, reloadDiscover, reloadProfile, reloadSwaps, userId]);

  useEffect(() => {
    if (!userId) return;
    return notificationService.subscribeSwapEvents(userId, (notificationType) => {
      void reloadSwaps({ silent: true });
      if (notificationType === 'swap_completed') {
        void refreshProfileRating({ silent: true });
      }
    });
  }, [refreshProfileRating, reloadSwaps, userId]);

  useEffect(() => {
    if (!userId) return;
    return notificationService.subscribeFollowEvents(userId, () => {
      void refreshFollowSummaries({ silent: true });
    });
  }, [refreshFollowSummaries, userId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextState;
      const resumedFromBackground = previousState === 'background' || previousState === 'inactive';
      if (nextState !== 'active' || !resumedFromBackground || !userId || isOffline) return;

      const now = Date.now();
      if (now - lastForegroundRefreshRef.current < FOREGROUND_REFRESH_COOLDOWN_MS) return;
      lastForegroundRefreshRef.current = now;

      void Promise.all([
        reloadProfile({ silent: true }),
        reloadDiscover({ silent: true }),
        reloadSwaps({ silent: true }),
        refreshProfileRating({ silent: true }),
        refreshFollowSummaries({ silent: true }),
      ]);
    });
    return () => subscription.remove();
  }, [isOffline, refreshFollowSummaries, refreshProfileRating, reloadDiscover, reloadProfile, reloadSwaps, userId]);

  const saveProfile = useCallback(async (updated: UserProfile): Promise<boolean> => {
    try {
      await saveProfileToSupabase(updated);
      showToast('Profil tersimpan di Supabase.');
      return true;
    } catch (error) {
      await reloadProfile();
      showToast(getApiErrorMessage(
        error,
        'Profil belum tersimpan. Periksa schema dan kebijakan akses.'
      ));
      return false;
    }
  }, [reloadProfile, saveProfileToSupabase, showToast]);

  const saveAvatar = useCallback(async (base64: string): Promise<boolean> => {
    try {
      const saved = await saveAvatarToSupabase(base64);
      showToast(saved.oldAvatarCleanupFailed
        ? 'Foto profil tersimpan, tetapi foto lama belum dapat dihapus.'
        : 'Foto profil berhasil diperbarui.');
      void reloadDiscover();
      void reloadSwaps();
      return true;
    } catch (error) {
      showToast(getApiErrorMessage(
        error,
        'Foto profil belum tersimpan. Periksa koneksi dan kebijakan Storage.'
      ));
      return false;
    }
  }, [reloadDiscover, reloadSwaps, saveAvatarToSupabase, showToast]);

  const submitRequest = useCallback(async (student: Student): Promise<boolean> => {
    const ownSkill = profile.teaches.find((skill) =>
      student.learns.includes(skill)
    ) ?? profile.teaches[0];
    const requestedSkill = student.teaches.find((skill) =>
      profile.learns.includes(skill)
    ) ?? student.teaches[0];

    if (!ownSkill) {
      showToast('Tambahkan skill yang bisa Anda ajarkan di profil sebelum meminta swap.');
      return false;
    }
    if (!requestedSkill) {
      showToast('Profil mahasiswa ini belum memiliki skill yang bisa diminta.');
      return false;
    }

    try {
      await swapService.createRequest(student.id, ownSkill, requestedSkill);
      const refreshed = await reloadSwaps();
      showToast(refreshed
        ? `Permintaan swap dikirim ke ${student.name}.`
        : 'Permintaan tersimpan, tetapi daftar swap belum berhasil dimuat ulang.');
      return true;
    } catch (error) {
      showToast(getSwapFailureMessage(error, 'Permintaan swap gagal disimpan ke Supabase.'));
      return false;
    }
  }, [profile.learns, profile.teaches, reloadSwaps, showToast]);

  const respondToRequest = useCallback(async (
    id: string,
    status: 'accepted' | 'declined',
    meeting?: {
      mode: MeetingMode;
      detail: string;
      scheduledAt: string;
      coordinates?: MeetingCoordinate;
    }
  ): Promise<boolean> => {
    try {
      await swapService.respondToRequest(id, status, meeting);
      const refreshed = await reloadSwaps();
      showToast(refreshed
        ? (status === 'accepted' ? 'Permintaan swap diterima.' : 'Permintaan swap ditolak.')
        : 'Status swap tersimpan, tetapi daftar belum berhasil dimuat ulang.');
      return true;
    } catch (error) {
      showToast(getApiErrorMessage(
        error,
        'Perubahan status swap gagal disimpan. Periksa izin akun.'
      ));
      return false;
    }
  }, [reloadSwaps, showToast]);

  const cancelRequest = useCallback(async (id: string): Promise<boolean> => {
    try {
      await swapService.cancelRequest(id);
      const refreshed = await reloadSwaps();
      showToast(refreshed
        ? 'Permintaan swap dibatalkan.'
        : 'Permintaan dibatalkan, tetapi daftar belum berhasil dimuat ulang.');
      return true;
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Permintaan swap tidak dapat dibatalkan.'));
      return false;
    }
  }, [reloadSwaps, showToast]);

  const completeSwap = useCallback(async (
    id: string,
    rating?: number,
    review?: string,
    feedbackTags?: string[]
  ): Promise<boolean> => {
    try {
      await swapService.completeRequest(id);
    } catch (error) {
      showToast(getApiErrorMessage(
        error,
        'Swap tidak dapat diselesaikan. Pastikan statusnya sudah diterima.'
      ));
      return false;
    }

    if (rating !== undefined) {
      try {
        await swapService.saveRating(id, rating, review ?? '', feedbackTags ?? []);
        await refreshProfileRating();
      } catch (error) {
        await reloadSwaps();
        showToast(getApiErrorMessage(
          error,
          'Swap selesai, tetapi rating belum tersimpan. Buka kembali swap untuk mencoba lagi.'
        ));
        return true;
      }
    }

    const refreshed = await reloadSwaps();
    showToast(refreshed
      ? (rating === undefined
          ? 'Swap selesai. Anda dapat memberikan rating nanti.'
          : `Swap selesai dan rating ${rating}/5 tersimpan.`)
      : 'Swap selesai, tetapi daftar belum berhasil dimuat ulang.');
    return true;
  }, [refreshProfileRating, reloadSwaps, showToast]);

  const rateSwap = useCallback(async (
    id: string,
    rating: number,
    review?: string,
    feedbackTags?: string[]
  ): Promise<boolean> => {
    try {
      await swapService.saveRating(id, rating, review ?? '', feedbackTags ?? []);
      await refreshProfileRating();
      const refreshed = await reloadSwaps();
      showToast(refreshed
        ? 'Rating tersimpan di Supabase.'
        : 'Rating tersimpan, tetapi daftar belum berhasil dimuat ulang.');
      return true;
    } catch (error) {
      showToast(getApiErrorMessage(
        error,
        'Rating tidak dapat disimpan. Pastikan swap sudah selesai.'
      ));
      return false;
    }
  }, [refreshProfileRating, reloadSwaps, showToast]);

  const logout = useCallback(async () => {
    await authService.logout();
    applyAuthUser(null);
    showToast('Anda telah keluar.');
  }, [applyAuthUser, showToast]);

  return (
    <AppContext.Provider
      value={{
        requests,
        swapPartners,
        students,
        profile,
        profileRating,
        profileRatingLoading,
        profileRatingError,
        ownFollowSummary,
        ownFollowLoading,
        followSummaries,
        followBusyIds,
        selected,
        setSelected,
        toast,
        showToast,
        submitRequest,
        respondToRequest,
        cancelRequest,
        completeSwap,
        rateSwap,
        saveProfile,
        saveAvatar,
        reloadProfile,
        reloadDiscover,
        reloadSwaps,
        refreshProfileRating,
        refreshFollowSummaries,
        toggleFollow,
        isAuthenticated,
        isLoading,
        authUser,
        profileLoading,
        profileError,
        discoverLoading,
        discoverError,
        swapsLoading,
        swapsError,
        isOffline,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}
