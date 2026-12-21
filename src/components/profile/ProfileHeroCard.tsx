/**
 * ProfileHeroCard - Profile banner + avatar + identity display/edit.
 * Extracted from ProfileScreen.
 */
import { Image, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import { Icon } from '@/components/Icon';

type Props = {
  name: string;
  major: string;
  year: string;
  image: string;
  followersCount?: number;
  followingCount?: number;
  rating?: string;
  swapCount?: number;
  skillCount?: number;
  children?: React.ReactNode; // slot for identity editor
};

export function ProfileHeroCard({
  name,
  major,
  year,
  image,
  followersCount,
  followingCount,
  rating = '4.9',
  swapCount = 14,
  skillCount = 6,
  children,
}: Props) {
  return (
    <View style={styles.profileCard}>
      <View style={styles.banner}>
        <View style={styles.bannerMark}>
          <Icon name="spark" size={30} color="rgba(255,255,255,0.5)" />
        </View>
      </View>
      <View style={styles.profileIdentity}>
        <View style={styles.ownAvatarWrap}>
          {image ? (
            <Image source={{ uri: image }} style={styles.ownAvatar} accessibilityLabel="Foto profil" />
          ) : (
            <View style={[styles.ownAvatar, styles.avatarPlaceholder]}>
              <Text style={styles.profileName}>{name.slice(0, 1).toUpperCase() || '?'}</Text>
            </View>
          )}
          <View style={styles.avatarEditBadge}>
            <Icon name="edit" size={12} color={Colors.lavenderDark} />
          </View>
        </View>

        {children ?? (
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{name}</Text>
            <Text style={styles.profileMeta}>
              {major} · {year}
            </Text>
            {followersCount !== undefined && followingCount !== undefined && (
              <Text style={styles.followCounts}>
                {`${followersCount} Followers · ${followingCount} Following`}
              </Text>
            )}
          </View>
        )}

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{rating}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{swapCount}</Text>
            <Text style={styles.statLabel}>Swaps</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{skillCount}</Text>
            <Text style={styles.statLabel}>Skills</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.line,
    overflow: 'hidden',
    ...Shadow.card,
  },
  banner: {
    height: 95,
    backgroundColor: '#b8b0f7',
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    paddingRight: 20,
    paddingBottom: 14,
  },
  bannerMark: { opacity: 0.7 },
  profileIdentity: { padding: 20, paddingTop: 0, gap: 14, alignItems: 'center' },
  ownAvatarWrap: { position: 'relative', width: 86, height: 86, marginTop: -43, alignSelf: 'center' },
  ownAvatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 4,
    borderColor: Colors.white,
    backgroundColor: Colors.gray,
    ...Shadow.card,
  },
  avatarPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.ink,
    borderWidth: 3,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  profileInfo: { alignItems: 'center', gap: 4, width: '100%' },
  profileName: {
    fontFamily: Typography.fontFamily,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: Colors.ink,
    textAlign: 'center',
  },
  profileMeta: { fontFamily: Typography.fontFamily, fontSize: 13, color: Colors.muted, textAlign: 'center' },
  followCounts: { fontFamily: Typography.fontFamily, fontSize: 12, fontWeight: '600', color: Colors.muted, textAlign: 'center', marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#f7f6fb',
    borderRadius: Radius.md,
    paddingVertical: 14,
    paddingHorizontal: 8,
    justifyContent: 'space-around',
    width: '100%',
  },
  statItem: { alignItems: 'center', gap: 2 },
  statValue: { fontSize: 18, fontWeight: '800', color: Colors.ink },
  statLabel: { fontSize: 12, color: Colors.muted, fontWeight: '600' },
  statDivider: { width: 1, backgroundColor: Colors.line },
});
