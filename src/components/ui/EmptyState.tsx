/**
 * EmptyState - reusable empty state component.
 */
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import { Icon, type IconName } from '@/components/Icon';

type Props = {
  icon: IconName;
  title: string;
  body: string;
  iconColor?: string;
  iconBg?: string;
};

export function EmptyState({ icon, title, body, iconColor = Colors.lavenderDark, iconBg = Colors.lavenderLight }: Props) {
  return (
    <View style={styles.container}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
        <Icon name={icon} size={28} color={iconColor} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  iconWrap: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: Typography.fontFamily, fontSize: 17, fontWeight: '700', color: Colors.ink },
  body: { fontFamily: Typography.fontFamily, fontSize: 12, color: Colors.muted, textAlign: 'center', paddingHorizontal: 20 },
});
