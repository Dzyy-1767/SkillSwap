/**
 * SwapContext - manages swap requests state only.
 * Extracted from AppContext for focused responsibility.
 */
import { createContext, useCallback, useContext, useState } from 'react';
import { initialRequests } from '@/constants/data';
import type { Student, SwapRequest } from '@/constants/types';

type SwapContextValue = {
  requests: SwapRequest[];
  setRequests: React.Dispatch<React.SetStateAction<SwapRequest[]>>;
  submitRequest: (student: Student) => void;
  completeSwap: (id: number, rating?: number, review?: string, feedbackTags?: string[]) => void;
  rateSwap: (id: number, rating: number, review?: string, feedbackTags?: string[]) => void;
  resetRequests: () => void;
};

const SwapContext = createContext<SwapContextValue | null>(null);

export function SwapProvider({ children, onToast }: { children: React.ReactNode; onToast: (msg: string) => void }) {
  const [requests, setRequests] = useState<SwapRequest[]>(initialRequests);

  const resetRequests = useCallback(() => setRequests(initialRequests), []);

  const submitRequest = useCallback((student: Student) => {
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
    onToast(`Swap request sent to ${student.name}`);
  }, [onToast]);

  const completeSwap = useCallback((id: number, rating?: number, review?: string, feedbackTags?: string[]) => {
    setRequests((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: 'Completed', rating: rating ?? item.rating, review: review ?? item.review, feedbackTags: feedbackTags ?? item.feedbackTags, completedAt: 'Just now' }
          : item
      )
    );
    if (rating) {
      onToast(`Skill swap completed! ⭐ ${rating}/5 rating submitted.`);
    } else {
      onToast('Skill swap completed! You can rate it anytime.');
    }
  }, [onToast]);

  const rateSwap = useCallback((id: number, rating: number, review?: string, feedbackTags?: string[]) => {
    setRequests((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, rating, review: review ?? item.review, feedbackTags: feedbackTags ?? item.feedbackTags }
          : item
      )
    );
    onToast('Rating submitted! Thank you for the feedback ⭐');
  }, [onToast]);

  return (
    <SwapContext.Provider value={{ requests, setRequests, submitRequest, completeSwap, rateSwap, resetRequests }}>
      {children}
    </SwapContext.Provider>
  );
}

export function useSwaps() {
  const ctx = useContext(SwapContext);
  if (!ctx) throw new Error('useSwaps must be used inside SwapProvider');
  return ctx;
}
