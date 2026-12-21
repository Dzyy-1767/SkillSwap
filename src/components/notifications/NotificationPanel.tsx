/**
 * NotificationPanel - floating notification panel.
 * Extracted from HomeScreen.
 */
import { StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import type { Notification } from '@/hooks/useNotifications';

type Props = {
  notifications: Notification[];
  unreadCount: number;
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
};

export function NotificationPanel({
  notifications,
  unreadCount,
  onClose,
  onMarkRead,
  onMarkAllRead,
}: Props) {
  return (
    <>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.scrim} />
      </TouchableWithoutFeedback>
      <View style={styles.notifPanel}>
        <View style={styles.notifHeading}>
          <View>
            <Text style={styles.notifEyebrow}>RECENT ACTIVITY</Text>
            <Text style={styles.notifTitle}>Notifications</Text>
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={onMarkAllRead} style={styles.markAllButton} accessibilityRole="button">
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.notifList}>
          {notifications.map((n) => (
            <TouchableOpacity
              key={n.id}
              style={[styles.notifItem, n.read && styles.notifItemRead]}
              onPress={() => onMarkRead(n.id)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`${n.title}. ${n.detail}. ${n.time}${n.read ? '' : '. Unread'}`}
            >
              <View
                style={[
                  styles.notifItemIcon,
                  n.tone === 'blue' || n.icon === 'calendar'
                    ? styles.notifItemIconBlue
                    : styles.notifItemIconLavender,
                ]}
              >
                <Icon
                  name={n.icon}
                  size={16}
                  color={
                    n.tone === 'blue' || n.icon === 'calendar'
                      ? Colors.blueDark
                      : Colors.lavenderDark
                  }
                />
              </View>
              <View style={styles.notifCopy}>
                <Text style={styles.notifItemTitle}>{n.title}</Text>
                <Text style={styles.notifItemDetail}>{n.detail}</Text>
                <Text style={styles.notifItemTime}>{n.time}</Text>
              </View>
              {!n.read && <View style={styles.unreadDot} />}
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  notifPanel: {
    position: 'absolute',
    top: 110,
    left: 20,
    right: 20,
    zIndex: 25,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#21222d',
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.18,
    shadowRadius: 70,
    elevation: 10,
  },
  notifHeading: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  notifEyebrow: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: Colors.muted,
  },
  notifTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.ink,
    marginTop: 3,
  },
  markAllButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  markAllText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.lavenderDark,
  },
  notifList: { backgroundColor: Colors.white },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    backgroundColor: '#fbfaff',
  },
  notifItemRead: { backgroundColor: Colors.white },
  notifItemIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifItemIconLavender: { backgroundColor: Colors.lavenderLight },
  notifItemIconBlue: { backgroundColor: Colors.blueLight },
  notifCopy: { flex: 1, gap: 2 },
  notifItemTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  notifItemDetail: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    lineHeight: 16,
  },
  notifItemTime: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.lavenderDark,
    marginTop: 4,
  },
});
