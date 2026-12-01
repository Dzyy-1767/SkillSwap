import { StyleSheet, Text, View } from 'react-native';
import { Colors, Typography } from '@/constants/theme';
import type { SwapDateTimePickerMode } from './SwapDateTimePicker';

type Props = {
  value: Date;
  mode: SwapDateTimePickerMode;
  onChange: (value: Date) => void;
  onDismiss: () => void;
};

export function SwapDateTimePicker({ value, mode, onChange, onDismiss }: Props) {
  void value;
  void mode;
  void onChange;
  void onDismiss;
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Pilih jadwal swap melalui aplikasi Android atau iOS.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 8 },
  text: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
  },
});
