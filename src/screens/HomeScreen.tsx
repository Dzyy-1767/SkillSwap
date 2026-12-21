/**
 * Home screen - greeting, hero card, notification panel, and top student matches.
 * Route: /(tabs)/
 */
import { useCallback, useRef, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Shadow, Typography } from '@/constants/theme';
import { useAppContext } from '@/context/AppContext';
import { useNotifications } from '@/hooks/useNotifications';
import { Icon } from '@/components/Icon';
import { StudentCard } from '@/components/StudentCard';
import { ProfileSheet } from '@/components/ProfileSheet';
import { Toast } from '@/components/Toast';

export default function HomeScreen() {
  const {
    students,
    followSummaries,
    followBusyIds,
    refreshFollowSummaries,
    toggleFollow,
    profile,
    authUser,
    discoverLoading,
    discoverError,
    reloadProfile,
    reloadDiscover,
    selected,
    setSelected,
    toast,
    showToast,
    submitRequest,
  } = useAppContext();
  const {
    notifications,
    unreadCount,
    isLoading: notificationsLoading,
    error: notificationsError,
    refresh: refreshNotifications,
    markRead,
    markAllRead,
  } = useNotifications(authUser?.id);
  const [notifOpen, setNotifOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasFocusedOnce = useRef(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        reloadProfile({ silent: true }),
        reloadDiscover({ silent: true }),
        refreshFollowSummaries({ silent: true }),
        refreshNotifications(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshFollowSummaries, refreshNotifications, reloadDiscover, reloadProfile]);

  useFocusEffect(
    useCallback(() => {
      if (!hasFocusedOnce.current) {
        hasFocusedOnce.current = true;
        return;
      }
      void Promise.all([
        reloadDiscover({ silent: true }),
        refreshFollowSummaries({ silent: true }),
        refreshNotifications(),
      ]);
    }, [refreshFollowSummaries, refreshNotifications, reloadDiscover])
  );
  const now = new Date();
  const firstName = profile.name.trim().split(/\s+/)[0] || 'there';
  const greeting = now.getHours() < 12
    ? 'Good morning'
    : now.getHours() < 18
      ? 'Good afternoon'
      : 'Good evening';

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeTop} edges={['top']} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { void handleRefresh(); }}
            tintColor={Colors.lavenderDark}
            colors={[Colors.lavenderDark]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
            <Text style={styles.pageTitle}>{greeting}, {firstName}</Text>
          </View>
          <TouchableOpacity
            style={[styles.iconButton, notifOpen && styles.iconButtonActive]}
            onPress={() => setNotifOpen((o) => !o)}
            activeOpacity={0.8}
            accessibilityLabel={`Notifications, ${unreadCount} unread`}
          >
            <Icon
              name="bell"
              size={20}
              color={notifOpen ? Colors.lavenderDark : Colors.ink}
            />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroCopy}>
            <View style={styles.heroIconWrap}>
              <Icon name="spark" size={18} color={Colors.ink} />
            </View>
            <Text style={styles.heroEyebrow}>YOUR SKILLS HAVE VALUE</Text>
            <Text style={styles.heroHeadline}>
              Learn something new. Share what you know.
            </Text>
            <Text style={styles.heroSub}>
              Connect with students who want to trade skills, not money.
            </Text>
            <TouchableOpacity
              style={styles.heroButton}
              onPress={() => router.push('/(tabs)/discover')}
              activeOpacity={0.85}
            >
              <Text style={styles.heroButtonText}>Find your match</Text>
              <Icon name="arrow" size={15} color={Colors.ink} />
            </TouchableOpacity>
          </View>

          {/* Orbit decoration */}
          <View style={styles.heroOrbit}>
            <View style={[styles.orbitDot, styles.dotOne]} />
            <View style={[styles.orbitDot, styles.dotTwo]} />
            <Icon name="swap" size={28} color={Colors.blue} />
          </View>
        </View>

        {/* Section heading */}
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.eyebrow}>CURATED FOR YOU</Text>
            <Text style={styles.sectionTitle}>Top matches</Text>
          </View>
          <TouchableOpacity
            style={styles.seeAllButton}
            onPress={() => router.push('/(tabs)/discover')}
            hitSlop={8}
          >
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {/* Cards */}
        <View style={styles.cardList}>
          {discoverLoading && <Text style={styles.emptyMatches}>Memuat profil mahasiswa...</Text>}
          {discoverError && (
            <TouchableOpacity
              style={styles.retryMatches}
              onPress={() => { void reloadDiscover(); }}
              accessibilityRole="button"
            >
              <Text style={styles.emptyMatches}>{discoverError} Ketuk untuk mencoba lagi.</Text>
            </TouchableOpacity>
          )}
          {!discoverLoading && !discoverError && students.slice(0, 3).map((student, i) => (
            <StudentCard
              key={student.id}
              student={student}
              followStatus={followSummaries[student.id]?.status}
              featured={i === 0}
              onView={() => setSelected(student)}
            />
          ))}
          {!discoverLoading && !discoverError && students.length === 0 && (
            <Text style={styles.emptyMatches}>
              Belum ada profil yang bisa ditampilkan. Lengkapi profil dan skill Anda.
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Floating Notification Panel */}
      {notifOpen && (
        <>
          <TouchableWithoutFeedback onPress={() => setNotifOpen(false)}>
            <View style={styles.scrim} />
          </TouchableWithoutFeedback>
          <View style={styles.notifPanel}>
            <View style={styles.notifHeading}>
              <View>
                <Text style={styles.notifEyebrow}>RECENT ACTIVITY</Text>
                <Text style={styles.notifTitle}>Notifications</Text>
              </View>
              {unreadCount > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    void markAllRead().then((success) => {
                      if (!success) showToast('Notifikasi belum dapat diperbarui.');
                    });
                  }}
                  style={styles.markAllButton}
                  accessibilityRole="button"
                >
                  <Text style={styles.markAllText}>Mark all read</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.notifList}>
              {notificationsLoading && (
                <Text style={styles.notifEmpty}>Memuat notifikasi...</Text>
              )}
              {notificationsError && (
                <TouchableOpacity
                  onPress={() => { void refreshNotifications(); }}
                  accessibilityRole="button"
                >
                  <Text style={styles.notifError}>
                    {notificationsError} Ketuk untuk mencoba lagi.
                  </Text>
                </TouchableOpacity>
              )}
              {!notificationsLoading && !notificationsError && notifications.length === 0 && (
                <Text style={styles.notifEmpty}>Belum ada notifikasi.</Text>
              )}
              {notifications.map((n) => (
                <TouchableOpacity
                  key={n.id}
                  style={[styles.notifItem, n.read && styles.notifItemRead]}
                  onPress={() => {
                    void markRead(n.id).then((success) => {
                      if (!success) showToast('Notifikasi belum ditandai dibaca.');
                    });
                    setNotifOpen(false);
                    if (n.relatedSwapId) {
                      router.push('/(tabs)/swaps');
                    } else if (n.actorId) {
                      const actorStudent = students.find((student) => student.id === n.actorId);
                      if (actorStudent) {
                        setSelected(actorStudent);
                      } else {
                        showToast('Profil ini saat ini tidak tersedia di Discover.');
                      }
                    }
                  }}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${n.title}. ${n.detail}. ${n.time}${n.read ? '' : '. Belum dibaca'}`}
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
      )}

      {selected && (
        <ProfileSheet
          student={selected}
          followSummary={followSummaries[selected.id]}
          followBusy={Boolean(followBusyIds[selected.id])}
          onToggleFollow={() => { void toggleFollow(selected); }}
          onClose={() => setSelected(null)}
          onRequest={() => { void submitRequest(selected); }}
        />
      )}
      {toast ? <Toast message={toast} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.paper },
  safeTop: { backgroundColor: Colors.paper },
  scroll: { flex: 1 },
  content: {
    padding: 20,
    paddingTop: 12,
    paddingBottom: 140,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  eyebrow: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: Colors.muted,
  },
  pageTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: Colors.ink,
    marginTop: 4,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
    position: 'relative',
  },
  iconButtonActive: {
    backgroundColor: Colors.lavenderLight,
    borderColor: '#cfcaf8',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.lavenderDark,
    borderWidth: 2,
    borderColor: Colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontFamily: Typography.fontFamily,
    color: Colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  heroCard: {
    minHeight: 240,
    borderRadius: 26,
    backgroundColor: Colors.ink,
    padding: 23,
    position: 'relative',
    overflow: 'hidden',
    ...Shadow.button,
  },
  heroCopy: {
    maxWidth: 270,
    zIndex: 2,
  },
  heroIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#aaa2f4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroEyebrow: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.3,
    color: Colors.lavender,
    marginBottom: 8,
  },
  heroHeadline: {
    fontFamily: Typography.fontFamily,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
    letterSpacing: -0.55,
    color: Colors.white,
    marginBottom: 8,
  },
  heroSub: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    lineHeight: 19,
    color: '#c8c8d1',
    marginBottom: 18,
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    paddingVertical: 10,
    paddingHorizontal: 15,
    minHeight: 44,
    borderRadius: 14,
    ...Shadow.card,
  },
  heroButtonText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  heroOrbit: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(172,209,253,0.42)',
    backgroundColor: 'rgba(172,209,253,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitDot: {
    position: 'absolute',
    borderRadius: 99,
  },
  dotOne: {
    width: 10,
    height: 10,
    backgroundColor: Colors.lavender,
    top: -6,
    left: 2,
  },
  dotTwo: {
    width: 7,
    height: 7,
    backgroundColor: Colors.blue,
    bottom: -2,
    right: -4,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.45,
    color: Colors.ink,
    marginTop: 4,
  },
  seeAll: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: '#7168c9',
  },
  seeAllButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  markAllButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cardList: {
    gap: 13,
  },
  emptyMatches: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.muted,
    textAlign: 'center',
    padding: 14,
  },
  retryMatches: {
    borderRadius: 14,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
  },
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
    ...Shadow.shell,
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
  markAllText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.lavenderDark,
  },
  notifList: {
    backgroundColor: Colors.white,
  },
  notifEmpty: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.muted,
    padding: 18,
    textAlign: 'center',
  },
  notifError: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.danger,
    padding: 16,
    lineHeight: 19,
  },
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
  notifItemRead: {
    backgroundColor: Colors.white,
  },
  notifItemIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifItemIconLavender: {
    backgroundColor: Colors.lavenderLight,
  },
  notifItemIconBlue: {
    backgroundColor: Colors.blueLight,
  },
  notifCopy: {
    flex: 1,
    gap: 2,
  },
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
    backgroundColor: Colors.lavender,
    marginTop: 4,
  },
});
