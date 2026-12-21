/**
 * ProfileSheet - bottom modal sheet showing a student's full profile.
 * Clean, modern layout matching the prototype design with smooth avatar overlap,
 * soft pastel cover banner, and structured info.
 */
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import type { FollowSummary, Student } from '@/constants/types';
import { Icon } from '@/components/Icon';
import { Tag } from '@/components/Tag';

type ProfileSheetProps = {
  student: Student;
  followSummary?: FollowSummary;
  followBusy?: boolean;
  onToggleFollow?: () => void;
  onClose: () => void;
  onRequest: () => void;
};

const getCoverColor = (color: string) => {
  const map: Record<string, string> = {
    'bg-blue': '#d8eaff',
    'bg-lavender': '#e4e0ff',
    'bg-peach': '#ffe2d6',
    'bg-mint': '#d7f4e8',
    'bg-yellow': '#fdf0c5',
    '#4F6EF7': '#d8eaff',
    '#958CE8': '#e4e0ff',
    '#F4845F': '#ffe2d6',
    '#34C98E': '#d7f4e8',
    '#F0B64D': '#fdf0c5',
  };
  return map[color] || '#e4e0ff';
};

export function ProfileSheet({
  student,
  followSummary,
  followBusy = false,
  onToggleFollow,
  onClose,
  onRequest,
}: ProfileSheetProps) {
  const coverBg = getCoverColor(student.color);
  const followStatus = followSummary?.status ?? 'none';
  const followLabel =
    followStatus === 'mutual'
      ? 'Saling mengikuti'
      : followStatus === 'following'
        ? 'Mengikuti'
        : followStatus === 'follower'
          ? 'Follow balik'
          : 'Follow';
  const [sheetOffset] = useState(() => new Animated.Value(Dimensions.get('window').height));
  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const isClosing = useRef(false);

  const dismiss = (afterClose: () => void = onClose) => {
    if (isClosing.current) return;
    isClosing.current = true;

    Animated.parallel([
      Animated.timing(sheetOffset, {
        toValue: Dimensions.get('window').height,
        duration: 280,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 240,
        easing: Easing.quad,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) afterClose();
      else isClosing.current = false;
    });
  };

  useEffect(() => {
    Animated.parallel([
      Animated.spring(sheetOffset, {
        toValue: 0,
        damping: 25,
        stiffness: 220,
        mass: 0.9,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, sheetOffset]);

  return (
    <Modal
      visible
      animationType="none"
      transparent
      onRequestClose={() => dismiss()}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        {/* Backdrop tap to close */}
        <TouchableWithoutFeedback onPress={() => dismiss()}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>

        {/* Bottom Sheet Container */}
        <Animated.View
          style={[styles.sheetContainer, { transform: [{ translateY: sheetOffset }] }]}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* Cover Banner */}
            <View style={[styles.cover, { backgroundColor: coverBg }]}>
              {/* Decorative circle element */}
              <View style={styles.coverDecor} />

              {/* Close Button */}
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => dismiss()}
                hitSlop={10}
                accessibilityLabel="Close profile"
                accessibilityRole="button"
              >
                <Icon name="close" size={18} color={Colors.ink} />
              </TouchableOpacity>

              {/* Match Badge */}
              <View style={styles.matchBadge}>
                <Icon name="spark" size={12} color={Colors.lavenderDark} />
                <Text style={styles.matchText}>{student.match}% match</Text>
              </View>
            </View>

            {/* Profile Body Content */}
            <View style={styles.body}>
              {/* Avatar overlapping bottom of cover */}
              <View style={styles.avatarWrap}>
                {student.image ? (
                  <Image source={{ uri: student.image }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <Text style={styles.avatarInitial}>
                      {student.name.slice(0, 1).toUpperCase() || '?'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Identity */}
              <View style={styles.nameRow}>
                <Text style={styles.name} accessibilityRole="header">{student.name}</Text>
                {followStatus === 'mutual' && (
                  <Tag tone="green">Mutual</Tag>
                )}
                {followStatus === 'follower' && (
                  <Tag tone="gray">Mengikutimu</Tag>
                )}
              </View>
              <Text style={styles.subtitle}>
                {[student.major, student.year].filter(Boolean).join(' · ') || 'Mahasiswa'}
              </Text>

              {followSummary && (
                <Text style={styles.followCounts}>
                  {`${followSummary.followersCount} Followers · ${followSummary.followingCount} Following`}
                </Text>
              )}

              {/* Stats row: rating & completed swaps */}
              {(student.rating || student.ratingCount !== undefined || student.sessions !== undefined) && (
                <View style={styles.statsRow}>
                  {student.rating && (
                    <View style={styles.ratingBadge}>
                      <Icon name="star" size={14} color="#f0b64d" />
                      <Text style={styles.ratingText}>{student.rating}</Text>
                    </View>
                  )}
                  {student.rating && (student.ratingCount !== undefined || student.sessions !== undefined) && (
                    <Text style={styles.statDot}>·</Text>
                  )}
                  {student.ratingCount !== undefined ? (
                    <Text style={styles.sessionsText}>
                      {student.ratingCount} ratings
                    </Text>
                  ) : student.sessions !== undefined && (
                    <Text style={styles.sessionsText}>
                      {student.sessions} completed swaps
                    </Text>
                  )}
                </View>
              )}

              {/* Bio */}
              <Text style={styles.bio}>{student.bio || 'Belum ada bio.'}</Text>

              {/* Skill Grid */}
              <View style={styles.skillGrid}>
                <View style={styles.skillSection}>
                  <Text style={styles.skillLabel}>CAN TEACH</Text>
                  <View style={styles.tagWrap}>
                    {student.teaches.map((skill) => (
                      <Tag key={skill} tone="lavender">
                        {skill}
                      </Tag>
                    ))}
                  </View>
                </View>

                <View style={styles.skillSection}>
                  <Text style={styles.skillLabel}>WANTS TO LEARN</Text>
                  <View style={styles.tagWrap}>
                    {student.learns.map((skill) => (
                      <Tag key={skill} tone="blue">
                        {skill}
                      </Tag>
                    ))}
                  </View>
                </View>
              </View>

              {/* Availability */}
              <View style={styles.availability}>
                <View style={styles.availIcon}>
                  <Icon name="clock" size={18} color={Colors.lavenderDark} />
                </View>
                <View style={styles.availInfo}>
                  <Text style={styles.availLabel}>USUALLY AVAILABLE</Text>
                  <Text style={styles.availValue}>
                    {student.availability || 'Belum diatur'}
                  </Text>
                </View>
              </View>

              {/* Action buttons */}
              <View style={styles.ctaRow}>
                {onToggleFollow && (
                  <TouchableOpacity
                    style={[
                      styles.followButton,
                      followStatus === 'none' && styles.followButtonNone,
                      followStatus === 'following' && styles.followButtonFollowing,
                      followStatus === 'follower' && styles.followButtonFollower,
                      followStatus === 'mutual' && styles.followButtonMutual,
                      followBusy && styles.followButtonBusy,
                    ]}
                    onPress={onToggleFollow}
                    disabled={followBusy}
                    activeOpacity={0.82}
                    accessibilityRole="button"
                    accessibilityLabel={
                      followStatus === 'mutual'
                        ? `Berhenti mengikuti ${student.name} (saling mengikuti)`
                        : followStatus === 'following'
                          ? `Berhenti mengikuti ${student.name}`
                          : followStatus === 'follower'
                            ? `Follow balik ${student.name}`
                            : `Follow ${student.name}`
                    }
                  >
                    {followStatus === 'mutual' && (
                      <Icon name="check" size={15} color={Colors.blueDark} />
                    )}
                    <Text
                      style={[
                        styles.followButtonText,
                        followStatus === 'none' && styles.followTextNone,
                        followStatus === 'following' && styles.followTextFollowing,
                        followStatus === 'follower' && styles.followTextFollower,
                        followStatus === 'mutual' && styles.followTextMutual,
                      ]}
                      numberOfLines={1}
                    >
                      {followLabel}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.requestButton}
                  onPress={() => dismiss(onRequest)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                >
                  <Text style={styles.requestButtonText} numberOfLines={1}>
                    {onToggleFollow ? 'Request swap' : 'Request a skill swap'}
                  </Text>
                  <Icon name="arrow" size={16} color={Colors.white} />
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          <SafeAreaView edges={['bottom']} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(20, 21, 29, 0.52)',
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    backgroundColor: Colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    alignSelf: 'center',
    ...Shadow.shell,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  cover: {
    height: 110,
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  coverDecor: {
    position: 'absolute',
    right: -25,
    top: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...Shadow.card,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    zIndex: 10,
    ...Shadow.card,
  },
  matchText: {
    fontFamily: Typography.fontFamily,
    color: Colors.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  body: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  avatarWrap: {
    position: 'relative',
    width: 78,
    height: 78,
    marginTop: -39,
    marginBottom: 10,
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 3.5,
    borderColor: Colors.white,
    backgroundColor: Colors.gray,
    ...Shadow.card,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Typography.fontFamily,
    fontSize: 30,
    fontWeight: '800',
    color: Colors.lavenderDark,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  name: {
    fontFamily: Typography.fontFamily,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: Colors.ink,
    flexShrink: 1,
  },
  subtitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.muted,
    marginTop: 3,
  },
  followCounts: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.muted,
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  statDot: {
    fontSize: 14,
    color: Colors.muted,
  },
  sessionsText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.muted,
    fontWeight: '500',
  },
  bio: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    lineHeight: 21,
    color: '#525361',
    paddingVertical: 14,
    marginVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.line,
  },
  skillGrid: {
    gap: 16,
  },
  skillSection: {
    gap: 8,
  },
  skillLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: Colors.muted,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  availability: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 16,
    padding: 14,
    marginTop: 18,
    marginBottom: 20,
    ...Shadow.card,
  },
  availIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  availInfo: {
    flex: 1,
  },
  availLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.muted,
  },
  availValue: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
    marginTop: 2,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  followButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 15,
    minHeight: 48,
    borderWidth: 1,
    flexShrink: 0,
  },
  followButtonNone: {
    backgroundColor: Colors.lavenderLight,
    borderColor: Colors.lavender,
  },
  followButtonFollowing: {
    backgroundColor: Colors.white,
    borderColor: Colors.line,
  },
  followButtonFollower: {
    backgroundColor: Colors.lavender,
    borderColor: Colors.lavender,
  },
  followButtonMutual: {
    backgroundColor: Colors.blueLight,
    borderColor: Colors.blue,
  },
  followButtonBusy: {
    opacity: 0.7,
  },
  followButtonText: {
    fontFamily: Typography.fontFamily,
    fontSize: 14,
    fontWeight: '700',
  },
  followTextNone: {
    color: Colors.lavenderDark,
  },
  followTextFollowing: {
    color: Colors.ink,
  },
  followTextFollower: {
    color: Colors.white,
  },
  followTextMutual: {
    color: Colors.blueDark,
  },
  requestButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.ink,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 15,
    minHeight: 48,
    ...Shadow.button,
  },
  requestButtonText: {
    fontFamily: Typography.fontFamily,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.white,
  },
});
