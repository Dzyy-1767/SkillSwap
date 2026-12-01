/**
 * AppContext - global state shared across all screens.
 * Manages: swap requests, user profile, selected student, and toast.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { initialRequests } from '@/constants/data';
import type { Student, SwapRequest, UserProfile } from '@/constants/types';
import { authService, type AuthUser } from '@/services/authService';
import { observeAuthAppState } from '@/services/supabase';

type AppContextValue = {
  requests: SwapRequest[];
  setRequests: React.Dispatch<React.SetStateAction<SwapRequest[]>>;
  profile: UserProfile;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  selected: Student | null;
  setSelected: (s: Student | null) => void;
  toast: string;
  showToast: (message: string) => void;
  submitRequest: (student: Student) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  authUser: AuthUser | null;
  logout: () => Promise<void>;
  completeSwap: (
    id: number,
    rating?: number,
    review?: string,
    feedbackTags?: string[]
  ) => void;
  rateSwap: (
    id: number,
    rating: number,
    review?: string,
    feedbackTags?: string[]
  ) => void;
};

const emptyProfile: UserProfile = {
  name: '', major: '', year: '', image: '', availability: '', bio: '', teaches: [], learns: [],
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const authUserId = useRef<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isAuthenticated = Boolean(authUser);
  const [requests, setRequests] = useState<SwapRequest[]>(initialRequests);
  const [selected, setSelected] = useState<Student | null>(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [profile, setProfile] = useState<UserProfile>({
    name: '', major: '', year: '', image: '', availability: '', bio: '', teaches: [], learns: [],
  });

  const applyAuthUser = useCallback((user: AuthUser | null) => {
    const nextId = user?.id ?? null;
    if (authUserId.current !== nextId) {
      authUserId.current = nextId;
      setProfile(emptyProfile);
      setRequests(initialRequests);
      setSelected(null);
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

  const logout = useCallback(async () => {
    await authService.logout();
    setAuthUser(null);
    setProfile(emptyProfile);
    setRequests(initialRequests);
    setSelected(null);
    showToast('Anda telah keluar.');
  }, [showToast]);

  const submitRequest = useCallback(
    (student: Student) => {
      setRequests((prev) => [
        {
          id: Date.now(),
          studentId: student.id,
          direction: 'outgoing',
          give: 'Presentation design',
          get: student.teaches[0],
          status: 'Pending',
          date: 'Sent just now',
        },
        ...prev,
      ]);
      setSelected(null);
      showToast(`Swap request sent to ${student.name}`);
    },
    [showToast]
  );

  const completeSwap = useCallback(
    (
      id: number,
      rating?: number,
      review?: string,
      feedbackTags?: string[]
    ) => {
      setRequests((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: 'Completed',
                rating: rating ?? item.rating,
                review: review ?? item.review,
                feedbackTags: feedbackTags ?? item.feedbackTags,
                completedAt: 'Just now',
              }
            : item
        )
      );
      if (rating) {
        showToast(`Skill swap completed! ⭐ ${rating}/5 rating submitted.`);
      } else {
        showToast('Skill swap completed! You can rate it anytime.');
      }
    },
    [showToast]
  );

  const rateSwap = useCallback(
    (
      id: number,
      rating: number,
      review?: string,
      feedbackTags?: string[]
    ) => {
      setRequests((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                rating,
                review: review ?? item.review,
                feedbackTags: feedbackTags ?? item.feedbackTags,
              }
            : item
        )
      );
      showToast('Rating submitted! Thank you for the feedback ⭐');
    },
    [showToast]
  );

  return (
    <AppContext.Provider
      value={{
        requests,
        setRequests,
        profile,
        setProfile,
        selected,
        setSelected,
        toast,
        showToast,
        submitRequest,
        isAuthenticated,
        isLoading,
        authUser,
        logout,
        completeSwap,
        rateSwap,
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
