import { useState } from 'react';

export type Notification = {
  id: number;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  icon: 'swap' | 'check' | 'calendar';
};

const INITIAL_NOTIFICATIONS: Notification[] = [
  { id: 1, title: 'New swap request', detail: 'Jordan wants to exchange photography for guitar basics.', time: '5 min ago', read: false, icon: 'swap' },
  { id: 2, title: 'Swap accepted', detail: 'Sofia accepted your Spanish skill swap.', time: '1 hour ago', read: false, icon: 'check' },
  { id: 3, title: 'Session reminder', detail: 'Your Python session with Maya starts tomorrow at 3 PM.', time: 'Yesterday', read: true, icon: 'calendar' },
];

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = (id: number) =>
    setNotifications((items) => items.map((item) => (item.id === id ? { ...item, read: true } : item)));

  const markAllRead = () =>
    setNotifications((items) => items.map((item) => ({ ...item, read: true })));

  return { notifications, unreadCount, markRead, markAllRead };
}
