import DateTimePicker from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';

export type SwapDateTimePickerMode = 'date' | 'time' | 'datetime';

type Props = {
  value: Date;
  mode: SwapDateTimePickerMode;
  onChange: (value: Date) => void;
  onDismiss: () => void;
};

export function SwapDateTimePicker({ value, mode, onChange, onDismiss }: Props) {
  return (
    <DateTimePicker
      value={value}
      mode={mode}
      display={Platform.OS === 'ios' ? 'compact' : 'default'}
      minimumDate={mode === 'time' ? undefined : new Date()}
      is24Hour
      onValueChange={(_event, date) => onChange(date)}
      onDismiss={onDismiss}
    />
  );
}
