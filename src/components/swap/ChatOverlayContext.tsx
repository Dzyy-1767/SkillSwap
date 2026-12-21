import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import type { SwapRequest } from '@/constants/types';
import { ChatModal } from '@/components/swap/ChatModal';

export type ChatOverlayTarget = {
  swapId: string;
  partnerName: string;
  userId: string;
  readOnly?: boolean;
};

type ChatOverlayContextValue = {
  target: ChatOverlayTarget | null;
  openChat: (target: ChatOverlayTarget) => void;
  closeChat: () => void;
};

const ChatOverlayContext = createContext<ChatOverlayContextValue | null>(null);

export function ChatOverlayProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<ChatOverlayTarget | null>(null);

  const openChat = useCallback((nextTarget: ChatOverlayTarget) => {
    setTarget(nextTarget);
  }, []);

  const closeChat = useCallback(() => {
    setTarget(null);
  }, []);

  const value = useMemo(
    () => ({ target, openChat, closeChat }),
    [target, openChat, closeChat]
  );

  return (
    <ChatOverlayContext.Provider value={value}>
      {children}
    </ChatOverlayContext.Provider>
  );
}

export function useChatOverlay(): ChatOverlayContextValue {
  const context = useContext(ChatOverlayContext);
  if (!context) {
    throw new Error('useChatOverlay must be used within ChatOverlayProvider');
  }
  return context;
}

export function ChatOverlayHost({
  isAuthenticated,
  requests,
}: {
  isAuthenticated: boolean;
  requests: SwapRequest[];
}) {
  const { target, closeChat } = useChatOverlay();

  if (!isAuthenticated || !target) return null;

  const activeSwap = requests.find((item) => item.id === target.swapId);
  const readOnly = activeSwap ? activeSwap.status === 'Completed' : target.readOnly;

  return (
    <ChatModal
      key={target.swapId}
      swapId={target.swapId}
      partnerName={target.partnerName}
      userId={target.userId}
      readOnly={readOnly}
      onClose={closeChat}
    />
  );
}
