/**
 * StudentCard - reusable card displaying a student's profile summary.
 * Exactly matches prototype's .student-card design.
 */
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import type { FollowStatus, Student } from '@/constants/types';
import { Icon } from '@/components/Icon';
import { Tag } from '@/components/Tag';

type StudentCardProps = {
  student: Student;
  followStatus?: FollowStatus;
  onView: () => void;
  featured?: boolean;
};

export function StudentCard({
  student,
  followStatus = 'none',
  onView,
  featured = false,
}: StudentCardProps) {
  return (
    <View style={[styles.card, featured && styles.featuredCard]}>
      {/* Top row: avatar + summary */}
      <View style={styles.cardTop}>
        <View style={styles.avatarWrap}>
          {student.image ? (
            <Image
              source={{ uri: student.image }}
              style={featured ? styles.avatarLg : styles.avatarMd}
            />
          ) : (
            <View style={[featured ? styles.avatarLg : styles.avatarMd, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>{student.name.slice(0, 1).toUpperCase() || '?'}</Text>
            </View>
          )}
        </View>
        <View style={styles.summary}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={2}>
              {student.name}
            </Text>
            <View style={styles.matchBadge}>
              <Icon name="spark" size={11} color={Colors.lavenderDark} />
              <Text style={styles.matchText}>{student.match}%</Text>
            </View>
          </View>
          <Text style={styles.meta} numberOfLines={2}>
            {student.major} · {student.year}
          </Text>
          {(student.rating ||
            student.ratingCount !== undefined ||
            student.sessions !== undefined ||
            followStatus !== 'none') && (
            <View style={styles.ratingRow}>
              {student.rating && <Icon name="star" size={13} color="#f0b64d" />}
              {student.rating && <Text style={styles.ratingText}>{student.rating}</Text>}
              {student.ratingCount !== undefined ? (
                <Text style={styles.sessionsText}>
                  {student.rating ? '· ' : ''}{student.ratingCount} ratings
                </Text>
              ) : student.sessions !== undefined && (
                <Text style={styles.sessionsText}>
                  {student.rating ? '· ' : ''}{student.sessions} swaps
                </Text>
              )}
              {followStatus === 'mutual' && <Tag tone="green">Mutual</Tag>}
              {followStatus === 'following' && <Tag tone="blue">Mengikuti</Tag>}
              {followStatus === 'follower' && <Tag tone="gray">Mengikutimu</Tag>}
            </View>
          )}
        </View>
      </View>

      {/* Skill pair (split with top & bottom borders) */}
      <View style={styles.skillPair}>
        <View style={styles.skillRow}>
          <Text style={styles.skillLabel}>CAN TEACH</Text>
          <View style={styles.tags}>
            {student.teaches.slice(0, 2).map((skill) => (
              <Tag key={skill} tone="lavender">
                {skill}
              </Tag>
            ))}
          </View>
        </View>
        <View style={styles.skillRow}>
          <Text style={styles.skillLabel}>WANTS TO LEARN</Text>
          <View style={styles.tags}>
            {student.learns.slice(0, 2).map((skill) => (
              <Tag key={skill} tone="blue">
                {skill}
              </Tag>
            ))}
          </View>
        </View>
      </View>

      {/* View button with dark arrow circle */}
      <TouchableOpacity
        style={styles.viewButton}
        onPress={onView}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`View ${student.name}'s profile`}
        accessibilityHint="Opens this student's profile and swap options"
      >
        <Text style={styles.viewButtonText}>View profile</Text>
        <View style={styles.arrowCircle}>
          <Icon name="arrow" size={14} color={Colors.white} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    padding: 14,
    ...Shadow.card,
  },
  featuredCard: {
    borderColor: Colors.line,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  avatarWrap: {
    position: 'relative',
    flexShrink: 0,
  },
  avatarMd: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    borderColor: Colors.white,
    backgroundColor: Colors.gray,
  },
  avatarLg: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    borderColor: Colors.white,
    backgroundColor: Colors.gray,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Typography.fontFamily,
    fontSize: 22,
    fontWeight: '800',
    color: Colors.lavenderDark,
  },
  summary: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  name: {
    fontFamily: Typography.fontFamily,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.25,
    color: Colors.ink,
    flex: 1,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.lavenderLight,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 20,
  },
  matchText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.lavenderDark,
  },
  meta: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 4,
    marginBottom: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  ratingText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  sessionsText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    fontWeight: '500',
  },
  skillPair: {
    marginVertical: 11,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.line,
    gap: 8,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skillLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    color: Colors.muted,
    width: 96,
    flexShrink: 0,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    flex: 1,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  viewButtonText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  arrowCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
