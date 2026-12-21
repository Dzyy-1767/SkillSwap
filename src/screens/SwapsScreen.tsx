/**
 * Swaps screen - shows active swaps and incoming requests.
 * Route: /(tabs)/swaps
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import { useAppContext } from '@/context/AppContext';
import type { MeetingCoordinate, Student, SwapRequest } from '@/constants/types';
import { addSwapToDeviceCalendar } from '@/services/calendarService';
import { Icon } from '@/components/Icon';
import { Tag } from '@/components/Tag';
import { Toast } from '@/components/Toast';
import { RatingModal } from '@/components/RatingModal';
import { useChatOverlay } from '@/components/swap/ChatOverlayContext';
import { MeetingLocationPicker } from '@/components/swap/MeetingLocationPicker';
import { SwapDateTimePicker, type SwapDateTimePickerMode } from '@/components/ui/SwapDateTimePicker';

type Tab = 'Active' | 'Completed' | 'Requests';
type MeetingMode = 'Offline' | 'Online';

function getFallbackPartner(id: string): Student {
  return {
    id,
    name: 'Mitra SkillSwap',
    major: '',
    year: '',
    image: '',
    teaches: [],
    learns: [],
    match: 0,
    bio: '',
    availability: '',
    color: '#e4e0ff',
  };
}

function getDefaultScheduleDate(): Date {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  date.setSeconds(0, 0);
  return date;
}

function formatSchedule(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Jadwal belum valid'
    : date.toLocaleString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

function formatLocalDate(value: Date): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

function formatLocalTime(value: Date): string {
  return `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;
}

function parseLocalDate(value: string, current: Date): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(current);
  date.setFullYear(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) return null;
  return date;
}

function parseLocalTime(value: string, current: Date): Date | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  const date = new Date(current);
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

export default function SwapsScreen() {
  const {
    requests,
    swapPartners,
    authUser,
    swapsLoading,
    swapsError,
    reloadSwaps,
    toast,
    respondToRequest,
    cancelRequest,
    completeSwap,
    rateSwap,
    showToast,
  } = useAppContext();
  const [tab, setTab] = useState<Tab>('Active');
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [refreshing, setRefreshing] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const hasFocusedOnce = useRef(false);
  const [meetingSheetOffset] = useState(() => new Animated.Value(Dimensions.get('window').height));
  const [meetingBackdropOpacity] = useState(() => new Animated.Value(0));
  const isMeetingClosing = useRef(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reloadSwaps({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }, [reloadSwaps]);

  useFocusEffect(
    useCallback(() => {
      if (!hasFocusedOnce.current) {
        hasFocusedOnce.current = true;
        return;
      }
      void reloadSwaps({ silent: true });
    }, [reloadSwaps])
  );
  const [accepting, setAccepting] = useState<SwapRequest | null>(null);
  const [meetingMode, setMeetingMode] = useState<MeetingMode | null>(null);
  const [meetingDetail, setMeetingDetail] = useState('');
  const [meetingCoordinates, setMeetingCoordinates] = useState<MeetingCoordinate | null>(null);
  const [isMapPickerVisible, setIsMapPickerVisible] = useState(false);
  const [meetingError, setMeetingError] = useState('');
  const [scheduledAt, setScheduledAt] = useState(getDefaultScheduleDate);
  const [scheduleDateInput, setScheduleDateInput] = useState(() => formatLocalDate(getDefaultScheduleDate()));
  const [scheduleTimeInput, setScheduleTimeInput] = useState(() => formatLocalTime(getDefaultScheduleDate()));
  const [schedulePicker, setSchedulePicker] = useState<SwapDateTimePickerMode | null>(null);
  const [ratingTarget, setRatingTarget] = useState<SwapRequest | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const { openChat } = useChatOverlay();

  const getPartner = (id: string) => swapPartners[id] ?? getFallbackPartner(id);
  const updateScheduledAt = (value: Date) => {
    setScheduledAt(value);
    setScheduleDateInput(formatLocalDate(value));
    setScheduleTimeInput(formatLocalTime(value));
  };

  const declineRequest = async (id: string) => {
    await respondToRequest(id, 'declined');
  };

  const visible = requests.filter((r) => {
    if (tab === 'Requests') {
      return r.direction === 'incoming' && r.status === 'Pending';
    }
    if (tab === 'Completed') {
      return r.status === 'Completed';
    }
    return r.status === 'Accepted' || (r.direction === 'outgoing' && r.status === 'Pending');
  });

  const pendingRequestsCount = requests.filter(
    (r) => r.direction === 'incoming' && r.status === 'Pending'
  ).length;

  const completedCount = requests.filter((r) => r.status === 'Completed').length;

  const closeMeeting = (afterClose?: () => void) => {
    if (!accepting || isMeetingClosing.current) return;
    isMeetingClosing.current = true;
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(meetingSheetOffset, {
        toValue: Dimensions.get('window').height,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(meetingBackdropOpacity, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished) {
        isMeetingClosing.current = false;
        return;
      }
      setAccepting(null);
      setMeetingMode(null);
      setMeetingDetail('');
      setMeetingCoordinates(null);
      setIsMapPickerVisible(false);
      setMeetingError('');
      setSchedulePicker(null);
      isMeetingClosing.current = false;
      afterClose?.();
    });
  };

  useEffect(() => {
    if (!accepting) return;
    isMeetingClosing.current = false;
    meetingSheetOffset.setValue(Dimensions.get('window').height);
    meetingBackdropOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(meetingSheetOffset, {
        toValue: 0,
        damping: 26,
        stiffness: 230,
        mass: 0.9,
        useNativeDriver: true,
      }),
      Animated.timing(meetingBackdropOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [accepting, meetingBackdropOpacity, meetingSheetOffset]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const startAccepting = (request: SwapRequest) => {
    setAccepting(request);
    setMeetingMode(null);
    setMeetingDetail('');
    setMeetingCoordinates(null);
    setIsMapPickerVisible(false);
    setMeetingError('');
    updateScheduledAt(getDefaultScheduleDate());
    setSchedulePicker(null);
  };

  const confirmMeeting = async () => {
    if (!accepting || !meetingMode) {
      setMeetingError('Choose how you want to meet.');
      return;
    }
    if (!meetingDetail.trim()) {
      setMeetingError(
        meetingMode === 'Offline'
          ? 'Enter a meeting location.'
          : 'Enter a Zoom or Google Meet link.'
      );
      return;
    }
    if (
      meetingMode === 'Online' &&
      !/^https?:\/\/.+/i.test(meetingDetail.trim())
    ) {
      setMeetingError('Enter a complete link starting with http:// or https://.');
      return;
    }
    if (
      Platform.OS === 'web' &&
      (!parseLocalDate(scheduleDateInput, scheduledAt) ||
        !parseLocalTime(scheduleTimeInput, scheduledAt))
    ) {
      setMeetingError('Masukkan tanggal YYYY-MM-DD dan waktu HH:mm yang valid.');
      return;
    }
    if (scheduledAt.getTime() <= Date.now()) {
      setMeetingError('Pilih tanggal dan waktu yang masih akan datang.');
      return;
    }
    const accepted = await respondToRequest(accepting.id, 'accepted', {
      mode: meetingMode,
      detail: meetingDetail.trim(),
      scheduledAt: scheduledAt.toISOString(),
      coordinates: meetingMode === 'Offline' ? meetingCoordinates ?? undefined : undefined,
    });
    if (!accepted) {
      setMeetingError('Permintaan belum tersimpan. Periksa koneksi dan coba lagi.');
      return;
    }
    closeMeeting(() => setTab('Active'));
  };

  const openMeetingMap = async (coordinate: MeetingCoordinate) => {
    const query = encodeURIComponent(`${coordinate.latitude},${coordinate.longitude}`);
    try {
      await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
    } catch {
      showToast('Peta tidak dapat dibuka pada perangkat ini.');
    }
  };

  const addToCalendar = async (request: SwapRequest) => {
    try {
      const result = await addSwapToDeviceCalendar(request, getPartner(request.studentId));
      showToast(result === 'cancelled'
        ? 'Penambahan acara ke kalender dibatalkan.'
        : 'Dialog kalender ditutup. Pastikan acara tersimpan di perangkat.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Acara belum dapat ditambahkan ke kalender.');
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeTop} edges={['top']} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { void handleRefresh(); }}
            tintColor={Colors.lavenderDark}
            colors={[Colors.lavenderDark]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>KEEP LEARNING</Text>
          <Text style={styles.pageTitle}>My swaps</Text>
        </View>

        {/* Segmented control */}
        <View style={styles.segmented}>
          {(['Active', 'Completed', 'Requests'] as Tab[]).map((t) => {
            const hasBadge =
              (t === 'Requests' && pendingRequestsCount > 0) ||
              (t === 'Completed' && completedCount > 0);
            const badgeCount =
              t === 'Requests' ? pendingRequestsCount : completedCount;

            return (
              <TouchableOpacity
                key={t}
                style={[styles.segment, tab === t && styles.segmentActive]}
                onPress={() => setTab(t)}
                activeOpacity={0.8}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === t }}
              >
                <Text style={[styles.segmentText, tab === t && styles.segmentTextActive]}>
                  {t}
                </Text>
                {hasBadge && (
                  <View style={[styles.segmentBadge, t === 'Completed' && styles.completedBadge]}>
                    <Text style={styles.segmentBadgeText}>{badgeCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Swap cards */}
        <View style={styles.cardList}>
          {swapsLoading && <Text style={styles.emptyBody}>Memuat data swap...</Text>}
          {swapsError && (
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => { void reloadSwaps(); }}
              accessibilityRole="button"
            >
              <Text style={styles.emptyBody}>{swapsError} Ketuk untuk mencoba lagi.</Text>
            </TouchableOpacity>
          )}
          {!swapsLoading && !swapsError && visible.map((request) => {
            const student = getPartner(request.studentId);
            return (
              <View key={request.id} style={styles.swapCard}>
                {/* Person row */}
                <View style={styles.personRow}>
                  {student.image ? (
                    <Image source={{ uri: student.image }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                      <Text style={styles.avatarInitial}>
                        {student.name.slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.personInfo}>
                    <Text style={styles.personName}>{student.name}</Text>
                    <Text style={styles.personSub}>
                      {request.status === 'Completed'
                        ? 'Sesi selesai'
                        : request.direction === 'incoming'
                        ? 'Wants to swap with you'
                        : 'Your skill swap'}
                    </Text>
                  </View>
                  <Tag
                    tone={
                      request.status === 'Accepted'
                        ? 'blue'
                        : request.status === 'Completed'
                        ? 'green'
                        : request.status === 'Declined'
                        ? 'gray'
                        : request.status === 'Cancelled'
                        ? 'gray'
                        : 'lavender'
                    }
                  >
                    {request.status}
                  </Tag>
                </View>

                {/* Exchange */}
                <View style={styles.exchange}>
                  <View style={styles.exchangeSide}>
                    <Text style={styles.exchangeLabel}>YOU SHARE</Text>
                    <Text style={styles.exchangeValue}>{request.give}</Text>
                  </View>
                  <View style={styles.exchangeIcon}>
                    <Icon name="swap" size={17} color={Colors.lavenderDark} />
                  </View>
                  <View style={styles.exchangeSide}>
                    <Text style={styles.exchangeLabel}>YOU LEARN</Text>
                    <Text style={styles.exchangeValue}>{request.get}</Text>
                  </View>
                </View>

                {/* Meeting summary (accepted with detail) */}
                {(request.status === 'Accepted' || request.status === 'Completed') && request.meetingMode && (
                  <View style={styles.meetingSummary}>
                    <Icon
                      name={request.meetingMode === 'Offline' ? 'mapPin' : 'video'}
                      size={16}
                      color={Colors.lavenderDark}
                    />
                    <View style={styles.meetingSummaryCopy}>
                      <Text style={styles.meetingMode}>{request.meetingMode} session</Text>
                      <Text style={styles.meetingDetail}>{request.meetingDetail}</Text>
                      {request.scheduledAt && (
                        <Text style={styles.meetingDetail}>
                          {formatSchedule(request.scheduledAt)}
                        </Text>
                      )}
                      {request.meetingCoordinates && (
                        <Text style={styles.meetingDetail}>
                          Pin titik temu dipilih
                        </Text>
                      )}
                    </View>
                  </View>
                )}

                {(request.status === 'Accepted' || request.status === 'Completed') && (
                  <View style={styles.swapFeatureActions}>
                    <TouchableOpacity
                      style={styles.featureAction}
                      onPress={() => {
                        if (!authUser) return;
                        openChat({
                          swapId: request.id,
                          partnerName: student.name,
                          userId: authUser.id,
                          readOnly: request.status === 'Completed',
                        });
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Chat dengan ${student.name}`}
                    >
                      <Icon name="message" size={15} color={Colors.lavenderDark} />
                      <Text style={styles.featureActionText}>
                        {request.status === 'Completed' ? 'Riwayat chat' : 'Chat dengan mitra'}
                      </Text>
                    </TouchableOpacity>
                    {request.status === 'Accepted' &&
                      request.scheduledAt &&
                      Platform.OS !== 'web' && (
                        <TouchableOpacity
                          style={styles.featureAction}
                          onPress={() => { void addToCalendar(request); }}
                          accessibilityRole="button"
                        >
                          <Icon name="calendar" size={15} color={Colors.lavenderDark} />
                          <Text style={styles.featureActionText}>Tambah kalender</Text>
                        </TouchableOpacity>
                      )}
                    {request.meetingCoordinates && (
                      <TouchableOpacity
                        style={styles.featureAction}
                        onPress={() => {
                          if (request.meetingCoordinates) {
                            void openMeetingMap(request.meetingCoordinates);
                          }
                        }}
                        accessibilityRole="button"
                      >
                        <Icon name="mapPin" size={15} color={Colors.lavenderDark} />
                        <Text style={styles.featureActionText}>Lihat titik temu</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Completed Swap Review / Rating Section */}
                {request.status === 'Completed' && (
                  <View style={styles.reviewBox}>
                    {request.rating ? (
                      <>
                        <View style={styles.reviewHeader}>
                          <View style={styles.starsDisplay}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Icon
                                key={star}
                                name="star"
                                size={15}
                                color={star <= request.rating! ? '#f0b64d' : '#dbdbe5'}
                              />
                            ))}
                            <Text style={styles.reviewScore}>{request.rating}.0</Text>
                          </View>
                          <TouchableOpacity
                            style={styles.editRatingBtn}
                            onPress={() => {
                              setRatingTarget(request);
                              setIsCompleting(false);
                            }}
                            hitSlop={8}
                          >
                            <Text style={styles.editRatingText}>Edit Rating</Text>
                          </TouchableOpacity>
                        </View>

                        {request.review ? (
                          <Text style={styles.reviewComment}>{`"${request.review}"`}</Text>
                        ) : null}

                        {request.feedbackTags && request.feedbackTags.length > 0 && (
                          <View style={styles.reviewTagsRow}>
                            {request.feedbackTags.map((tag) => (
                              <View key={tag} style={styles.feedbackChip}>
                                <Text style={styles.feedbackChipText}>{tag}</Text>
                              </View>
                            ))}
                          </View>
                        )}
                      </>
                    ) : (
                      <View style={styles.unratedBox}>
                        <Text style={styles.unratedText}>
                          Sesi telah selesai. Belum memberikan rating.
                        </Text>
                        <TouchableOpacity
                          style={styles.rateNowBtn}
                          onPress={() => {
                            setRatingTarget(request);
                            setIsCompleting(false);
                          }}
                          activeOpacity={0.8}
                        >
                          <Icon name="star" size={14} color="#f0b64d" />
                          <Text style={styles.rateNowText}>⭐ Beri Rating</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}

                {/* Footer */}
                <View style={styles.swapFooter}>
                  <View style={styles.dateRow}>
                    <Icon
                      name={
                        request.status === 'Accepted'
                          ? 'calendar'
                          : request.status === 'Completed'
                          ? 'check'
                          : 'clock'
                      }
                      size={14}
                      color={request.status === 'Completed' ? '#2e7d4f' : Colors.muted}
                    />
                    <Text style={styles.dateText}>
                      {request.status === 'Completed'
                        ? `Selesai (${request.completedAt || request.date})`
                        : request.date}
                    </Text>
                  </View>

                  {/* Incoming pending actions */}
                  {request.direction === 'incoming' && request.status === 'Pending' && (
                    <View style={styles.actionButtons}>
                      <TouchableOpacity
                        style={styles.declineButton}
                        onPress={() => { void declineRequest(request.id); }}
                      >
                        <Text style={styles.declineText}>Decline</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.acceptButton}
                        onPress={() => startAccepting(request)}
                      >
                        <Text style={styles.acceptText}>Accept</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {request.direction === 'outgoing' && request.status === 'Pending' && (
                    <TouchableOpacity
                      style={styles.declineButton}
                      onPress={() => { void cancelRequest(request.id); }}
                    >
                      <Text style={styles.declineText}>Cancel request</Text>
                    </TouchableOpacity>
                  )}

                  {/* Accepted status: Complete & Rate Button */}
                  {request.status === 'Accepted' && (
                    <TouchableOpacity
                      style={styles.completeButton}
                      onPress={() => {
                        setRatingTarget(request);
                        setIsCompleting(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <Icon name="check" size={13} color={Colors.white} />
                      <Text style={styles.completeText}>Selesaikan Swap</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}

          {!swapsLoading && !swapsError && visible.length === 0 && (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Icon name="swap" size={28} color={Colors.muted} />
              </View>
              <Text style={styles.emptyTitle}>
                {tab === 'Requests'
                  ? 'No incoming requests'
                  : tab === 'Completed'
                  ? 'No completed swaps yet'
                  : 'No active swaps yet'}
              </Text>
              <Text style={styles.emptyBody}>
                {tab === 'Requests'
                  ? "You'll see swap requests from other students here."
                  : tab === 'Completed'
                  ? 'Swaps you finish will appear here along with your reviews and ratings.'
                  : 'Start discovering students and send a swap request!'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Meeting modal */}
      {accepting && (
        <Modal
          visible
          transparent
          animationType="none"
          onRequestClose={() => closeMeeting()}
          statusBarTranslucent
        >
          <View style={styles.modalRoot}>
            <TouchableWithoutFeedback onPress={() => closeMeeting()}>
              <Animated.View style={[styles.backdrop, { opacity: meetingBackdropOpacity }]} />
            </TouchableWithoutFeedback>

            <KeyboardAvoidingView
              style={[styles.keyboardWrap, { paddingTop: insets.top }]}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              pointerEvents="box-none"
            >
              <Animated.View
                style={[
                  styles.modal,
                  {
                    maxHeight: Math.max(320, windowHeight - insets.top - 24),
                    transform: [{ translateY: meetingSheetOffset }],
                  },
                ]}
              >
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={[
                    styles.modalScrollContent,
                    { paddingBottom: keyboardVisible ? 16 : Math.max(insets.bottom, 20) },
                  ]}
                >
              {/* Modal header */}
              <View style={styles.modalHeader}>
                <View style={styles.modalIcon}>
                  <Icon name="swap" size={20} color={Colors.lavenderDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eyebrow}>ACCEPT SKILL SWAP</Text>
                  <Text style={styles.modalTitle}>How will you meet?</Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => closeMeeting()}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup pilihan cara bertemu"
                >
                  <Icon name="close" size={18} color={Colors.muted} />
                </TouchableOpacity>
              </View>

              <Text style={styles.modalIntro}>
                Choose a learning format with{' '}
                {getPartner(accepting.studentId).name} and add the session
                details.
              </Text>

              {/* Mode options */}
              <View style={styles.meetingOptions}>
                <TouchableOpacity
                  style={[styles.meetingOption, meetingMode === 'Offline' && styles.meetingOptionActive]}
                  onPress={() => {
                    setMeetingMode('Offline');
                    setMeetingDetail('');
                    setMeetingCoordinates(null);
                    setMeetingError('');
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.meetingOptionIcon}>
                    <Icon name="mapPin" size={22} color={meetingMode === 'Offline' ? Colors.lavenderDark : Colors.muted} />
                  </View>
                  <Text style={styles.meetingOptionTitle}>Offline</Text>
                  <Text style={styles.meetingOptionSub}>Meet at a campus location</Text>
                  {meetingMode === 'Offline' && (
                    <View style={styles.meetingCheck}>
                      <Icon name="check" size={12} color={Colors.lavenderDark} />
                    </View>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.meetingOption, meetingMode === 'Online' && styles.meetingOptionActive]}
                  onPress={() => {
                    setMeetingMode('Online');
                    setMeetingDetail('');
                    setMeetingCoordinates(null);
                    setMeetingError('');
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.meetingOptionIcon}>
                    <Icon name="video" size={22} color={meetingMode === 'Online' ? Colors.lavenderDark : Colors.muted} />
                  </View>
                  <Text style={styles.meetingOptionTitle}>Online</Text>
                  <Text style={styles.meetingOptionSub}>Meet by video call</Text>
                  {meetingMode === 'Online' && (
                    <View style={styles.meetingCheck}>
                      <Icon name="check" size={12} color={Colors.lavenderDark} />
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.scheduleField}>
                <Text style={styles.fieldLabel}>Tanggal dan waktu sesi</Text>
                {Platform.OS === 'ios' && (
                  <SwapDateTimePicker
                    value={scheduledAt}
                    mode="datetime"
                    onChange={updateScheduledAt}
                    onDismiss={() => undefined}
                  />
                )}
                {Platform.OS === 'android' && (
                  <>
                    <View style={styles.scheduleButtons}>
                      <TouchableOpacity
                        style={styles.scheduleButton}
                        onPress={() => setSchedulePicker('date')}
                        accessibilityRole="button"
                      >
                        <Icon name="calendar" size={16} color={Colors.lavenderDark} />
                        <Text style={styles.scheduleButtonText}>
                          {scheduledAt.toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.scheduleButton}
                        onPress={() => setSchedulePicker('time')}
                        accessibilityRole="button"
                      >
                        <Icon name="clock" size={16} color={Colors.lavenderDark} />
                        <Text style={styles.scheduleButtonText}>
                          {scheduledAt.toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {schedulePicker && (
                      <SwapDateTimePicker
                        value={scheduledAt}
                        mode={schedulePicker}
                        onChange={(pickedDate) => {
                          const next = new Date(scheduledAt);
                          if (schedulePicker === 'date') {
                            next.setFullYear(
                              pickedDate.getFullYear(),
                              pickedDate.getMonth(),
                              pickedDate.getDate()
                            );
                          } else if (schedulePicker === 'time') {
                            next.setHours(
                              pickedDate.getHours(),
                              pickedDate.getMinutes(),
                              0,
                              0
                            );
                          }
                          updateScheduledAt(next);
                          setSchedulePicker(null);
                        }}
                        onDismiss={() => setSchedulePicker(null)}
                      />
                    )}
                  </>
                )}
                {Platform.OS === 'web' && (
                  <View style={styles.scheduleButtons}>
                    <TextInput
                      style={styles.scheduleInput}
                      value={scheduleDateInput}
                      onChangeText={(value) => {
                        setScheduleDateInput(value);
                        const next = parseLocalDate(value, scheduledAt);
                        if (next) setScheduledAt(next);
                      }}
                      placeholder="YYYY-MM-DD"
                      accessibilityLabel="Tanggal sesi"
                    />
                    <TextInput
                      style={styles.scheduleInput}
                      value={scheduleTimeInput}
                      onChangeText={(value) => {
                        setScheduleTimeInput(value);
                        const next = parseLocalTime(value, scheduledAt);
                        if (next) setScheduledAt(next);
                      }}
                      placeholder="HH:mm"
                      accessibilityLabel="Waktu sesi"
                    />
                  </View>
                )}
                <Text style={styles.fieldHint}>
                  Jadwal ini tersimpan untuk kedua peserta swap.
                </Text>
              </View>

              {/* Detail input */}
              {meetingMode && (
                <View style={styles.meetingField}>
                  <Text style={styles.fieldLabel}>
                    {meetingMode === 'Offline' ? 'Meeting location' : 'Meeting link'}
                  </Text>
                  <View style={[styles.inputWrap, meetingError && styles.inputError]}>
                    <Icon
                      name={meetingMode === 'Offline' ? 'mapPin' : 'video'}
                      size={17}
                      color={Colors.muted}
                    />
                    <TextInput
                      style={styles.meetingInput}
                      value={meetingDetail}
                      onChangeText={(v) => { setMeetingDetail(v); setMeetingError(''); }}
                      placeholder={
                        meetingMode === 'Offline'
                          ? 'e.g. Main Library, Study Room 2'
                          : 'https://meet.google.com/...'
                      }
                      placeholderTextColor={Colors.muted}
                      keyboardType={meetingMode === 'Online' ? 'url' : 'default'}
                      autoCapitalize="none"
                    />
                  </View>
                  <Text style={styles.fieldHint}>
                    {meetingMode === 'Offline'
                      ? 'Use a safe, public campus location.'
                      : 'Add a Zoom or Google Meet invitation link.'}
                  </Text>
                  {meetingMode === 'Offline' && Platform.OS !== 'web' && (
                    <View style={styles.meetingLocationActions}>
                      <TouchableOpacity
                        style={styles.chooseLocationButton}
                        onPress={() => {
                          setMeetingError('');
                          Keyboard.dismiss();
                          setIsMapPickerVisible(true);
                        }}
                        accessibilityRole="button"
                      >
                        <Icon name="mapPin" size={16} color={Colors.lavenderDark} />
                        <Text style={styles.chooseLocationText}>
                          {meetingCoordinates ? 'Ubah titik di peta' : 'Pilih titik di peta'}
                        </Text>
                      </TouchableOpacity>
                      {meetingCoordinates && (
                        <Text style={styles.selectedCoordinate}>
                          Pin dipilih: {meetingCoordinates.latitude.toFixed(5)}, {meetingCoordinates.longitude.toFixed(5)}
                        </Text>
                      )}
                    </View>
                  )}
                  {meetingMode === 'Offline' && Platform.OS === 'web' && (
                    <Text style={styles.fieldHint}>
                      Pemilihan pin tersedia di aplikasi Android dan iOS.
                    </Text>
                  )}
                </View>
              )}

              {meetingError ? (
                <Text style={styles.meetingError}>{meetingError}</Text>
              ) : null}

              {/* Actions */}
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.declineButton} onPress={() => closeMeeting()}>
                  <Text style={styles.declineText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.acceptButton} onPress={confirmMeeting}>
                  <Text style={styles.acceptText}>Confirm & accept</Text>
                  <Icon name="arrow" size={15} color={Colors.white} />
                </TouchableOpacity>
              </View>
                </ScrollView>
              </Animated.View>
            </KeyboardAvoidingView>
            {isMapPickerVisible && (
              <MeetingLocationPicker
                initialCoordinate={meetingCoordinates}
                onCancel={() => setIsMapPickerVisible(false)}
                onConfirm={(coordinate) => {
                  setMeetingCoordinates(coordinate);
                  setIsMapPickerVisible(false);
                  setMeetingError('');
                }}
              />
            )}
          </View>
        </Modal>
      )}

      {/* Rating & Completion Modal */}
      <RatingModal
        visible={!!ratingTarget}
        swap={ratingTarget}
        student={ratingTarget ? getPartner(ratingTarget.studentId) : undefined}
        onClose={() => {
          setRatingTarget(null);
          setIsCompleting(false);
        }}
        onSubmit={async (rating, review, tags) => {
          if (!ratingTarget) return false;
          let saved: boolean;
          if (isCompleting) {
            saved = await completeSwap(ratingTarget.id, rating, review, tags);
            if (saved) setTab('Completed');
          } else {
            saved = await rateSwap(ratingTarget.id, rating, review, tags);
          }
          return saved;
        }}
        onCompleteWithoutRating={
          isCompleting
            ? async () => {
                if (!ratingTarget) return false;
                const saved = await completeSwap(ratingTarget.id);
                if (saved) setTab('Completed');
                return saved;
              }
            : undefined
        }
        isExistingRating={!isCompleting && !!ratingTarget?.rating}
      />

      {toast ? <Toast message={toast} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.paper },
  safeTop: { backgroundColor: Colors.paper },
  scroll: { flex: 1 },
  content: { padding: 20, paddingTop: 12, paddingBottom: 140 },
  header: { marginBottom: 20 },
  eyebrow: { fontFamily: Typography.fontFamily, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, color: Colors.muted },
  pageTitle: { fontFamily: Typography.fontFamily, fontSize: 28, fontWeight: '800', letterSpacing: -0.9, color: Colors.ink, marginTop: 4 },
  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.gray,
    borderRadius: Radius.lg,
    padding: 3,
    marginBottom: 20,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radius.md,
    gap: 6,
  },
  segmentActive: {
    backgroundColor: Colors.white,
    ...Shadow.card,
  },
  segmentText: { fontFamily: Typography.fontFamily, fontSize: 14, fontWeight: '600', color: Colors.muted },
  segmentTextActive: { color: Colors.ink, fontWeight: '700' },
  segmentBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.lavenderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBadgeText: { color: Colors.white, fontSize: 12, fontWeight: '800' },
  cardList: { gap: 13 },
  retryButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  swapCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 14,
    gap: 12,
    ...Shadow.card,
  },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.lavenderLight,
  },
  avatarInitial: {
    fontFamily: Typography.fontFamily,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.lavenderDark,
  },
  personInfo: { flex: 1 },
  personName: { fontFamily: Typography.fontFamily, fontSize: 15, fontWeight: '700', color: Colors.ink },
  personSub: { fontFamily: Typography.fontFamily, fontSize: 12, color: Colors.muted, marginTop: 2 },
  exchange: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.paper,
    borderRadius: Radius.md,
    padding: 12,
    gap: 8,
  },
  exchangeSide: { flex: 1, gap: 4 },
  exchangeLabel: { fontFamily: Typography.fontFamily, fontSize: 12, fontWeight: '800', letterSpacing: 1, color: Colors.muted },
  exchangeValue: { fontFamily: Typography.fontFamily, fontSize: 14, fontWeight: '700', color: Colors.ink },
  exchangeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meetingSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.blueLight,
    borderRadius: Radius.md,
    padding: 12,
  },
  meetingSummaryCopy: { flex: 1 },
  meetingMode: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: Colors.muted },
  meetingDetail: { fontSize: 12, fontWeight: '700', color: Colors.ink, marginTop: 2 },
  swapFeatureActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  featureActionText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  swapFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateText: { fontSize: 12, color: Colors.muted },
  actionButtons: { flexDirection: 'row', gap: 8 },
  declineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  declineText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.muted,
  },
  acceptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.ink,
    backgroundColor: Colors.ink,
  },
  acceptText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.white,
  },
  emptyState: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.gray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontFamily: Typography.fontFamily, fontSize: 18, fontWeight: '700', color: Colors.ink },
  emptyBody: { fontFamily: Typography.fontFamily, fontSize: 13, color: Colors.muted, textAlign: 'center', paddingHorizontal: 20 },
  // Meeting modal
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(33,34,45,0.5)',
  },
  keyboardWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modal: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    flexShrink: 1,
    backgroundColor: Colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    ...Shadow.shell,
  },
  modalScrollContent: {
    padding: 20,
    gap: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Colors.ink, marginTop: 3 },
  modalIntro: { fontSize: 13, lineHeight: 20, color: Colors.muted },
  meetingOptions: { flexDirection: 'row', gap: 10 },
  meetingOption: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    padding: 14,
    gap: 6,
    alignItems: 'center',
    backgroundColor: Colors.white,
    position: 'relative',
  },
  meetingOptionActive: {
    borderColor: Colors.lavenderDark,
    backgroundColor: Colors.lavenderLight,
  },
  meetingOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meetingOptionTitle: { fontSize: 13, fontWeight: '700', color: Colors.ink },
  meetingOptionSub: { fontSize: 12, color: Colors.muted, textAlign: 'center' },
  meetingCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleField: { gap: 8 },
  scheduleButtons: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  scheduleButton: {
    minHeight: 44,
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  scheduleButtonText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  scheduleInput: {
    flex: 1,
    minWidth: 120,
    minHeight: 44,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    paddingHorizontal: 12,
    color: Colors.ink,
    fontFamily: Typography.fontFamily,
  },
  meetingField: { gap: 6 },
  meetingLocationActions: { gap: 5, alignItems: 'flex-start' },
  chooseLocationButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.lavenderLight,
  },
  chooseLocationText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.lavenderDark,
  },
  selectedCoordinate: {
    fontFamily: Typography.fontFamily,
    fontSize: 11,
    color: Colors.muted,
  },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: Colors.ink },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: Colors.paper,
  },
  inputError: { borderColor: '#f4845f' },
  meetingInput: { flex: 1, fontSize: 14, color: Colors.ink },
  fieldHint: { fontSize: 12, color: Colors.muted },
  meetingError: { fontSize: 12, color: Colors.danger, fontWeight: '500' },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  completedBadge: {
    backgroundColor: '#2e7d4f',
  },
  completeButton: {
    backgroundColor: Colors.ink,
    paddingVertical: 7,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  completeText: {
    fontFamily: Typography.fontFamily,
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  reviewBox: {
    backgroundColor: '#fbfaff',
    borderRadius: Radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: '#eceaff',
    gap: 8,
    marginTop: 2,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  starsDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  reviewScore: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '800',
    color: Colors.goldDark,
    marginLeft: 4,
  },
  editRatingBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  editRatingText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.lavenderDark,
  },
  reviewComment: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontStyle: 'italic',
    color: Colors.ink,
    lineHeight: 17,
  },
  reviewTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  feedbackChip: {
    backgroundColor: Colors.lavenderLight,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Radius.full,
  },
  feedbackChipText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.lavenderDark,
  },
  unratedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  unratedText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    flex: 1,
  },
  rateNowBtn: {
    backgroundColor: '#fff9ea',
    borderWidth: 1,
    borderColor: '#f9e3a3',
    paddingVertical: 6,
    paddingHorizontal: 10,
    minHeight: 44,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rateNowText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.goldDark,
  },
  rateButton: {
    backgroundColor: '#fff9ea',
    borderWidth: 1,
    borderColor: '#f9e3a3',
    paddingVertical: 6,
    paddingHorizontal: 10,
    minHeight: 44,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rateButtonText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.goldDark,
  },
});
