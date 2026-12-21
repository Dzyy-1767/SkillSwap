import type { MeetingCoordinate } from '@/constants/types';

export type MeetingLocationPickerProps = {
  initialCoordinate: MeetingCoordinate | null;
  onCancel: () => void;
  onConfirm: (coordinate: MeetingCoordinate) => void;
};
