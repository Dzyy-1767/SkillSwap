/**
 * Toast notification - brief status message that auto-dismisses.
 */
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { useEffect } from 'react';
import { Colors, Shadow, Typography } from '@/constants/theme';
import { Icon } from './Icon';

type ToastProps = {
  message: string;
};

export function Toast({ message }: ToastProps) {
  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <View
      style={styles.toast}
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.icon}>
        <Icon name="check" size={15} color={Colors.white} />
      </View>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 115,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.ink,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    zIndex: 999,
    ...Shadow.button,
  },
  icon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.lavenderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.white,
  },
});
