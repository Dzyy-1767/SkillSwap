/**
 * SectionHeader - reusable eyebrow + title header for sections or pages.
 */
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Typography } from '@/constants/theme';

type Props = {
  eyebrow?: string;
  title: string;
  right?: ReactNode;
};

export function SectionHeader({ eyebrow, title, right }: Props) {
  return (
    <View style={styles.header}>
      <View>
        {eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text style={styles.title}>{title}</Text>
      </View>
      {right && <View>{right}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  eyebrow: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: Colors.muted,
  },
  title: {
    fontFamily: Typography.fontFamily,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.45,
    color: Colors.ink,
    marginTop: 4,
  },
});
