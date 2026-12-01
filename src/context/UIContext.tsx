/**
 * UIContext - manages UI state: toast messages and selected student.
 * Extracted from AppContext for focused responsibility.
 */
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { Student } from '@/constants/types';

type UIContextValue = {
  toast: string;
  showToast: (message: string) => void;
  selected: Student | null;
  setSelected: (s: Student | null) => void;
};

const UIContext = createContext<UIContextValue | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [selected, setSelected] = useState<Student | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    const duration = Math.max(4000, message.length * 55);
    toastTimer.current = setTimeout(() => setToast(''), duration);
  }, []);

  return (
    <UIContext.Provider value={{ toast, showToast, selected, setSelected }}>
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used inside UIProvider');
  return ctx;
}
