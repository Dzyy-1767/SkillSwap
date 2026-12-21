/**
 * Discover screen - searchable, filterable list of all students.
 * Matches prototype's Discover screen design.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Shadow, Typography } from '@/constants/theme';
import { useAppContext } from '@/context/AppContext';
import { Icon } from '@/components/Icon';
import { StudentCard } from '@/components/StudentCard';
import { ProfileSheet } from '@/components/ProfileSheet';
import { Toast } from '@/components/Toast';

const FILTERS = ['All skills', 'Mutual', 'Mengikuti', 'Design', 'Languages', 'Tech', 'Music'] as const;

export default function DiscoverScreen() {
  const {
    students,
    followSummaries,
    followBusyIds,
    refreshFollowSummaries,
    toggleFollow,
    discoverLoading,
    discoverError,
    reloadDiscover,
    selected,
    setSelected,
    toast,
    submitRequest,
  } = useAppContext();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<typeof FILTERS[number]>('All skills');
  const [refreshing, setRefreshing] = useState(false);
  const hasFocusedOnce = useRef(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        reloadDiscover({ silent: true }),
        refreshFollowSummaries({ silent: true }),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshFollowSummaries, reloadDiscover]);

  useFocusEffect(
    useCallback(() => {
      if (!hasFocusedOnce.current) {
        hasFocusedOnce.current = true;
        return;
      }
      void Promise.all([
        reloadDiscover({ silent: true }),
        refreshFollowSummaries({ silent: true }),
      ]);
    }, [refreshFollowSummaries, reloadDiscover])
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return students.filter((s) => {
      const searchable = [s.name, s.major, ...s.teaches, ...s.learns]
        .join(' ')
        .toLowerCase();
      const summary = followSummaries[s.id];
      const filterMatch =
        filter === 'All skills' ||
        (filter === 'Mutual' && summary?.status === 'mutual') ||
        (filter === 'Mengikuti' && Boolean(summary?.isFollowing)) ||
        (filter === 'Design' && /design|figma|illustration|photography/.test(searchable)) ||
        (filter === 'Languages' && /spanish|french/.test(searchable)) ||
        (filter === 'Tech' && /python|web/.test(searchable)) ||
        (filter === 'Music' && /guitar|music|piano/.test(searchable));
      return searchable.includes(q) && filterMatch;
    });
  }, [filter, followSummaries, query, students]);

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeTop} edges={['top']} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
          <Text style={styles.eyebrow}>EXPLORE THE COMMUNITY</Text>
          <Text style={styles.pageTitle}>Discover</Text>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Icon name="search" size={18} color={Colors.muted} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search skills or students"
            placeholderTextColor={Colors.muted}
            returnKeyType="search"
          />
          {query ? (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setQuery('')}
              hitSlop={8}
            >
              <Icon name="close" size={14} color={Colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
              onPress={() => setFilter(f)}
              activeOpacity={0.75}
            >
              <Text
                style={[styles.filterText, filter === f && styles.filterTextActive]}
              >
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Results count line */}
        <View style={styles.resultsLine}>
          <Text style={styles.resultsCount}>{filtered.length} students</Text>
          <Text style={styles.resultsSort}>Best match</Text>
        </View>

        <View style={styles.cardList}>
          {discoverLoading && <Text style={styles.emptyBody}>Memuat profil mahasiswa...</Text>}
          {discoverError && (
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => { void reloadDiscover(); }}
              accessibilityRole="button"
            >
              <Text style={styles.emptyBody}>{discoverError} Ketuk untuk mencoba lagi.</Text>
            </TouchableOpacity>
          )}
          {!discoverLoading && !discoverError && filtered.map((s) => (
            <StudentCard
              key={s.id}
              student={s}
              followStatus={followSummaries[s.id]?.status}
              onView={() => setSelected(s)}
            />
          ))}
          {!discoverLoading && !discoverError && !filtered.length && (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Icon name="search" size={28} color={Colors.lavenderDark} />
              </View>
              <Text style={styles.emptyTitle}>
                {filter === 'Mutual'
                  ? 'Belum ada mutual follow'
                  : filter === 'Mengikuti'
                    ? 'Belum ada yang diikuti'
                    : 'No matches yet'}
              </Text>
              <Text style={styles.emptyBody}>
                {filter === 'Mutual' || filter === 'Mengikuti'
                  ? 'Jelajahi All skills dan ikuti mahasiswa yang cocok untuk belajar bersama.'
                  : 'Try another name, skill, or category.'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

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
  content: { padding: 20, paddingTop: 12, paddingBottom: 140 },
  header: { marginBottom: 20 },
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
  searchBox: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 14,
    ...Shadow.card,
  },
  searchInput: {
    fontFamily: Typography.fontFamily,
    flex: 1,
    fontSize: 13,
    color: Colors.ink,
    paddingVertical: 0,
  },
  clearButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f0eff2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterScroll: { marginBottom: 16 },
  filterRow: {
    flexDirection: 'row',
    gap: 7,
    paddingRight: 4,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 44,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  filterChipActive: {
    backgroundColor: Colors.ink,
    borderColor: Colors.ink,
  },
  filterText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.muted,
  },
  filterTextActive: {
    color: Colors.white,
  },
  resultsLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  resultsCount: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  resultsSort: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
  },
  cardList: { gap: 13 },
  retryButton: {
    minHeight: 48,
    justifyContent: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.ink,
  },
  emptyBody: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    textAlign: 'center',
  },
});
