import { useCallback, useEffect, useRef, useState } from 'react';
import * as Network from 'expo-network';
import { getApiErrorMessage } from '@/services/apiError';
import {
  notificationService,
  type NotificationItem,
} from '@/services/notificationService';

export type Notification = NotificationItem;

type NotificationState = {
  userId: string | null;
  notifications: Notification[];
  isLoading: boolean;
  error: string | null;
};

export function useNotifications(userId?: string | null) {
  const networkState = Network.useNetworkState();
  const isOffline = networkState.isConnected === false || networkState.isInternetReachable === false;
  const wasOffline = useRef(false);
  const [state, setState] = useState<NotificationState>({
    userId: null,
    notifications: [],
    isLoading: true,
    error: null,
  });
  const currentUserId = userId ?? null;
  const hasCurrentState = currentUserId !== null && state.userId === currentUserId;
  const notifications = hasCurrentState ? state.notifications : [];
  const isLoading = currentUserId !== null && (!hasCurrentState || state.isLoading);
  const error = hasCurrentState ? state.error : null;

  const refresh = useCallback(async (): Promise<boolean> => {
    if (!currentUserId) return false;
    try {
      const results = await notificationService.listMine(currentUserId);
      setState({
        userId: currentUserId,
        notifications: results,
        isLoading: false,
        error: null,
      });
      return true;
    } catch (cause) {
      setState((previous) => ({
        userId: currentUserId,
        notifications: previous.userId === currentUserId ? previous.notifications : [],
        isLoading: false,
        error: getApiErrorMessage(
          cause,
          'Notifikasi tidak dapat dimuat. Periksa setup Sprint 3 lalu coba lagi.'
        ),
      }));
      return false;
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) return;
    let active = true;
    const load = () => {
      void notificationService.listMine(currentUserId)
        .then((results) => {
          if (active) {
            setState({
              userId: currentUserId,
              notifications: results,
              isLoading: false,
              error: null,
            });
          }
        })
        .catch((cause: unknown) => {
          if (active) {
            setState((previous) => ({
              userId: currentUserId,
              notifications: previous.userId === currentUserId ? previous.notifications : [],
              isLoading: false,
              error: getApiErrorMessage(
                cause,
                'Notifikasi tidak dapat dimuat. Periksa setup Sprint 3 lalu coba lagi.'
              ),
            }));
          }
        });
    };
    const unsubscribe = notificationService.subscribe(currentUserId, load, () => {
      if (active) {
        setState((previous) => ({
          ...previous,
          userId: currentUserId,
          error: 'Koneksi notifikasi real-time terputus. Muat ulang untuk menyambungkan kembali.',
        }));
      }
    });
    load();
    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUserId]);

  useEffect(() => {
    if (isOffline) {
      wasOffline.current = true;
      return;
    }
    if (!wasOffline.current || !currentUserId) return;
    wasOffline.current = false;
    void refresh();
  }, [currentUserId, isOffline, refresh]);

  const markRead = useCallback(async (notificationId: string): Promise<boolean> => {
    if (!currentUserId) return false;
    try {
      await notificationService.markRead(currentUserId, notificationId);
      setState((previous) => previous.userId === currentUserId
        ? {
            ...previous,
            notifications: previous.notifications.map((item) =>
              item.id === notificationId ? { ...item, read: true } : item
            ),
            error: null,
          }
        : previous);
      return true;
    } catch (cause) {
      setState((previous) => previous.userId === currentUserId
        ? {
            ...previous,
            error: getApiErrorMessage(cause, 'Notifikasi belum ditandai dibaca. Coba lagi.'),
          }
        : previous);
      return false;
    }
  }, [currentUserId]);

  const markAllRead = useCallback(async (): Promise<boolean> => {
    if (!currentUserId) return false;
    try {
      await notificationService.markAllRead(currentUserId);
      setState((previous) => previous.userId === currentUserId
        ? {
            ...previous,
            notifications: previous.notifications.map((item) => ({ ...item, read: true })),
            error: null,
          }
        : previous);
      return true;
    } catch (cause) {
      setState((previous) => previous.userId === currentUserId
        ? {
            ...previous,
            error: getApiErrorMessage(cause, 'Notifikasi belum dapat diperbarui. Coba lagi.'),
          }
        : previous);
      return false;
    }
  }, [currentUserId]);

  return { notifications, unreadCount: notifications.filter((item) => !item.read).length, isLoading, error, refresh, markRead, markAllRead };
}
