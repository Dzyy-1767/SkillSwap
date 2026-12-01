/**
 * Reusable Tag/Badge chip component.
 */
import { StyleSheet, Text } from 'react-native';
import { Colors, Typography } from '@/constants/theme';

type TagTone = 'gray' | 'lavender' | 'blue' | 'dark' | 'green';

type TagProps = {
  children: string;
  tone?: TagTone;
};

export function Tag({ children, tone = 'gray' }: TagProps) {
  return <Text style={[styles.base, styles[tone]]}>{children}</Text>;
}

const styles = StyleSheet.create({
  base: {
    fontFamily: Typography.fontFamily,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
  },
  gray: {
    backgroundColor: Colors.gray,
    color: Colors.ink,
  },
  lavender: {
    backgroundColor: Colors.lavenderLight,
    color: Colors.lavenderDark,
  },
  blue: {
    backgroundColor: Colors.blueLight,
    color: Colors.blueDark,
  },
  dark: {
    backgroundColor: Colors.ink,
    color: Colors.white,
  },
  green: {
    backgroundColor: '#e7f7ed',
    color: '#2e7d4f',
  },
});
