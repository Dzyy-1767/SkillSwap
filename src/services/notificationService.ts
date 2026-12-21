import { getSupabaseClient } from '@/services/supabase';
import { throwApiErrorIfPresent } from '@/services/apiError';

export type NotificationType =
  | 'swap_request'
  | 'swap_accepted'
  | 'swap_declined'
  | 'swap_cancelled'
  | 'swap_completed'
  | 'new_message'
  | 'new_follower'
  | 'mutual_follow';

export type Notification = {
  id: string;
  notification_type: NotificationType;
  title: string;
  body: string;
  actor_id: string | null;
  related_swap_id: string | null;
  read_at: string | null;
  created_at: string;
};

export type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  icon: 'swap' | 'check' | 'calendar' | 'message' | 'close' | 'user';
  tone: 'lavender' | 'blue';
  actorId: string | null;
  relatedSwapId: string | null;
};

function formatRelativeTime(value: string): string {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return 'Baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Date(timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function mapIcon(type: NotificationType): NotificationItem['icon'] {
  if (type === 'new_message') return 'message';
  if (type === 'new_follower') return 'user';
  if (type === 'mutual_follow' || type === 'swap_request') return 'swap';
  if (type === 'swap_declined' || type === 'swap_cancelled') return 'close';
  return 'check';
}

function mapTone(type: NotificationType): NotificationItem['tone'] {
  if (type === 'mutual_follow') return 'blue';
  return 'lavender';
}

function mapNotification(notification: Notification): NotificationItem {
  return {
    id: notification.id,
    title: notification.title,
    detail: notification.body,
    time: formatRelativeTime(notification.created_at),
    read: notification.read_at !== null,
    icon: mapIcon(notification.notification_type),
    tone: mapTone(notification.notification_type),
    actorId: notification.actor_id,
    relatedSwapId: notification.related_swap_id,
  };
}

const SWAP_NOTIFICATION_TYPES = new Set<NotificationType>([
  'swap_request',
  'swap_accepted',
  'swap_declined',
  'swap_cancelled',
  'swap_completed',
]);

const FOLLOW_NOTIFICATION_TYPES = new Set<NotificationType>([
  'new_follower',
  'mutual_follow',
]);

export const notificationService = {
  async listMine(userId: string): Promise<NotificationItem[]> {
    const result = await getSupabaseClient()
      .from('notifications')
      .select('id,notification_type,title,body,actor_id,related_swap_id,read_at,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(40);
    throwApiErrorIfPresent(result);
    const { data } = result;
    return ((data ?? []) as Notification[]).map(mapNotification);
  },

  async markRead(userId: string, notificationId: string): Promise<void> {
    const result = await getSupabaseClient()
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId)
      .eq('user_id', userId)
      .is('read_at', null);
    throwApiErrorIfPresent(result);
  },

  async markAllRead(userId: string): Promise<void> {
    const result = await getSupabaseClient()
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('read_at', null);
    throwApiErrorIfPresent(result);
  },

  subscribe(userId: string, onChange: () => void, onError?: () => void): () => void {
    const client = getSupabaseClient();
    const channel = client
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        onChange
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onError?.();
      });

    return () => {
      void client.removeChannel(channel);
    };
  },

  subscribeSwapEvents(
    userId: string,
    onSwapEvent: (type: NotificationType) => void,
    onError?: () => void
  ): () => void {
    const client = getSupabaseClient();
    const channel = client
      .channel(`swap-notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const type = (payload.new as { notification_type?: NotificationType } | null)
            ?.notification_type;
          if (type && SWAP_NOTIFICATION_TYPES.has(type)) {
            onSwapEvent(type);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onError?.();
      });

    return () => {
      void client.removeChannel(channel);
    };
  },

  subscribeFollowEvents(
    userId: string,
    onFollowEvent: (type: NotificationType) => void,
    onError?: () => void
  ): () => void {
    const client = getSupabaseClient();
    const channel = client
      .channel(`follow-notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const type = (payload.new as { notification_type?: NotificationType } | null)
            ?.notification_type;
          if (type && FOLLOW_NOTIFICATION_TYPES.has(type)) {
            onFollowEvent(type);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onError?.();
      });

    return () => {
      void client.removeChannel(channel);
    };
  },
};

export { formatRelativeTime };
