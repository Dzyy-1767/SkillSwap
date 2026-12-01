import * as Calendar from 'expo-calendar';
import { Platform } from 'react-native';
import type { Student, SwapRequest } from '@/constants/types';

export type CalendarFormResult = 'opened' | 'cancelled';

export async function addSwapToDeviceCalendar(
  request: SwapRequest,
  partner: Student
): Promise<CalendarFormResult> {
  if (Platform.OS === 'web') {
    throw new Error('Kalender perangkat hanya tersedia di aplikasi Android atau iOS.');
  }
  if (!request.scheduledAt) {
    throw new Error('Jadwal swap belum ditentukan.');
  }

  const permission = await Calendar.requestCalendarPermissions(Platform.OS === 'ios');
  if (permission.status !== 'granted') {
    throw new Error('Izin kalender belum diberikan. Ubah izin aplikasi di pengaturan perangkat.');
  }

  let calendar: Calendar.ExpoCalendar | undefined;
  if (Platform.OS === 'ios') {
    calendar = Calendar.getDefaultCalendarSync();
  } else {
    const calendars = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
    calendar = calendars.find((item) => item.allowsModifications && item.isPrimary)
      ?? calendars.find((item) => item.allowsModifications);
  }
  if (!calendar) {
    throw new Error('Tidak ditemukan kalender perangkat yang bisa ditulis.');
  }

  const startDate = new Date(request.scheduledAt);
  if (Number.isNaN(startDate.getTime())) {
    throw new Error('Jadwal swap tidak valid.');
  }
  if (startDate.getTime() <= Date.now()) {
    throw new Error('Jadwal swap sudah lewat. Perbarui jadwal sebelum menambahkannya.');
  }
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
  const result = await calendar.addEventWithForm({
    title: `Skill swap dengan ${partner.name}`,
    startDate,
    endDate,
    location: request.meetingMode === 'Offline' ? request.meetingDetail : undefined,
    notes: [
      `${request.give} ↔ ${request.get}`,
      request.meetingMode === 'Online' ? request.meetingDetail : '',
      `SkillSwap swap ID: ${request.id}`,
    ].filter(Boolean).join('\n'),
  });

  return result.action === Calendar.CalendarDialogResultActions.canceled
    ? 'cancelled'
    : 'opened';
}
