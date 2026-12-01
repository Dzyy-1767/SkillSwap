/**
 * PageHeader - reusable eyebrow + title header replacing duplicated header pattern.
 */
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Typography } from '@/constants/theme';

type Props = {
  eyebrow?: string;
  title: string;
  right?: ReactNode;
};

export function PageHeader({ eyebrow, title, right }: Props) {
  return (
    <View style={styles.header}>
      <View>
        {eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text style={styles.pageTitle}>{title}</Text>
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
    marginBottom: 20,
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
});
