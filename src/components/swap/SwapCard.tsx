/**
 * SwapCard - displays an individual swap exchange card.
 * Can be used in My Swaps and other swap history lists.
 */
import { Image, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import type { Student, SwapRequest } from '@/constants/types';
import { Icon } from '@/components/Icon';
import { Tag } from '@/components/Tag';

type Props = {
  request: SwapRequest;
  student: Student;
  children?: React.ReactNode; // actions / footer slot
};

export function SwapCard({ request, student, children }: Props) {
  return (
    <View style={styles.swapCard}>
      {/* Person row */}
      <View style={styles.personRow}>
        <Image source={{ uri: student.image }} style={styles.avatar} />
        <View style={styles.personInfo}>
          <Text style={styles.personName}>{student.name}</Text>
          <Text style={styles.personSub}>
            {request.status === 'Completed'
              ? 'Sesi selesai'
              : request.direction === 'incoming'
              ? 'Wants to swap with you'
              : 'Your skill swap'}
          </Text>
        </View>
        <Tag
          tone={
            request.status === 'Accepted'
              ? 'blue'
              : request.status === 'Completed'
              ? 'green'
              : request.status === 'Declined'
              ? 'gray'
              : 'lavender'
          }
        >
          {request.status}
        </Tag>
      </View>

      {/* Exchange */}
      <View style={styles.exchange}>
        <View style={styles.exchangeSide}>
          <Text style={styles.exchangeLabel}>YOU SHARE</Text>
          <Text style={styles.exchangeValue}>{request.give}</Text>
        </View>
        <View style={styles.exchangeIcon}>
          <Icon name="swap" size={17} color={Colors.lavenderDark} />
        </View>
        <View style={styles.exchangeSide}>
          <Text style={styles.exchangeLabel}>YOU LEARN</Text>
          <Text style={styles.exchangeValue}>{request.get}</Text>
        </View>
      </View>

      {/* Meeting summary */}
      {request.status === 'Accepted' && request.meetingMode && (
        <View style={styles.meetingSummary}>
          <Icon
            name={request.meetingMode === 'Offline' ? 'mapPin' : 'video'}
            size={16}
            color={Colors.lavenderDark}
          />
          <View>
            <Text style={styles.meetingMode}>{request.meetingMode} session</Text>
            <Text style={styles.meetingDetail}>{request.meetingDetail}</Text>
          </View>
        </View>
      )}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  swapCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 14,
    gap: 12,
    ...Shadow.card,
  },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  personInfo: { flex: 1 },
  personName: { fontFamily: Typography.fontFamily, fontSize: 15, fontWeight: '700', color: Colors.ink },
  personSub: { fontFamily: Typography.fontFamily, fontSize: 12, color: Colors.muted, marginTop: 2 },
  exchange: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.paper,
    borderRadius: Radius.md,
    padding: 12,
    gap: 8,
  },
  exchangeSide: { flex: 1, gap: 4 },
  exchangeLabel: { fontFamily: Typography.fontFamily, fontSize: 12, fontWeight: '800', letterSpacing: 1, color: Colors.muted },
  exchangeValue: { fontFamily: Typography.fontFamily, fontSize: 14, fontWeight: '700', color: Colors.ink },
  exchangeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meetingSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.blueLight,
    borderRadius: Radius.md,
    padding: 12,
  },
  meetingMode: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: Colors.muted },
  meetingDetail: { fontSize: 12, fontWeight: '700', color: Colors.ink, marginTop: 2 },
});
