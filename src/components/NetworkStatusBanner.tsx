import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Typography } from '@/constants/theme';

type Props = {
  isOffline: boolean;
};

export function NetworkStatusBanner({ isOffline }: Props) {
  const [isShowingReconnect, setIsShowingReconnect] = useState(false);
  const wasOffline = useRef(isOffline);

  useEffect(() => {
    if (isOffline) {
      wasOffline.current = true;
      return;
    }
    if (!wasOffline.current) return;

    wasOffline.current = false;
    setIsShowingReconnect(true);
    const timeout = setTimeout(() => setIsShowingReconnect(false), 3500);
    return () => clearTimeout(timeout);
  }, [isOffline]);

  if (!isOffline && !isShowingReconnect) return null;

  return (
    <View
      style={[styles.banner, isShowingReconnect && styles.reconnected]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={[styles.message, isShowingReconnect && styles.reconnectMessage]}>
        {isOffline
          ? 'Tidak ada koneksi internet. Perubahan data mungkin belum tersimpan.'
          : 'Koneksi pulih. Memuat ulang data terbaru...'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#fff0e9',
    borderBottomWidth: 1,
    borderBottomColor: '#f4c9b9',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  reconnected: {
    backgroundColor: '#eaf7ef',
    borderBottomColor: '#b8e3c7',
  },
  message: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: '#81351d',
    textAlign: 'center',
  },
  reconnectMessage: { color: '#23633c' },
});
