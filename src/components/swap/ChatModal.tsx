import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import * as Network from 'expo-network';
import {
  Animated as RNAnimated,
  BackHandler,
  Dimensions,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  useWindowDimensions,
  type ScrollViewInstance,
  View,
} from 'react-native';
import Reanimated, {
  useAnimatedKeyboard,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import { chatService, type SwapMessage } from '@/services/chatService';
import { Icon } from '@/components/Icon';
import { getApiErrorMessage } from '@/services/apiError';

type Props = {
  swapId: string;
  partnerName: string;
  userId: string;
  readOnly?: boolean;
  onClose: () => void;
};

type FooterRenderer = (props: { restingBottomInset: number }) => ReactNode;

type AndroidKeyboardSheetProps = {
  topInset: number;
  restingBottomInset: number;
  panelHeight: number;
  sheetOffset: RNAnimated.Value;
  renderFooter: (bottomInsetStyle: ReturnType<typeof useAnimatedStyle>) => ReactNode;
  children: ReactNode;
};

function AndroidKeyboardSheet({
  topInset,
  restingBottomInset,
  panelHeight,
  sheetOffset,
  renderFooter,
  children,
}: AndroidKeyboardSheetProps) {
  const keyboard = useAnimatedKeyboard({
    isStatusBarTranslucentAndroid: true,
    isNavigationBarTranslucentAndroid: true,
  });

  const wrapStyle = useAnimatedStyle(() => ({
    paddingBottom: keyboard.height.value,
  }));

  const footerInsetStyle = useAnimatedStyle(() => {
    const progress = Math.min(1, keyboard.height.value / 100);
    return {
      paddingBottom: restingBottomInset + (10 - restingBottomInset) * progress,
    };
  });

  return (
    <Reanimated.View
      style={[styles.keyboardWrap, { paddingTop: topInset }, wrapStyle]}
      pointerEvents="box-none"
    >
      <RNAnimated.View
        style={[
          styles.panel,
          {
            height: panelHeight,
            transform: [{ translateY: sheetOffset }],
          },
        ]}
      >
        {children}
        {renderFooter(footerInsetStyle)}
      </RNAnimated.View>
    </Reanimated.View>
  );
}

function mergeMessages(current: SwapMessage[], incoming: SwapMessage[]): SwapMessage[] {
  const messages = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) messages.set(message.id, message);
  return [...messages.values()].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  );
}

function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function ChatModal({ swapId, partnerName, userId, readOnly = false, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const networkState = Network.useNetworkState();
  const isOffline = networkState.isConnected === false || networkState.isInternetReachable === false;
  const [messages, setMessages] = useState<SwapMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const wasOffline = useRef(isOffline);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sheetOffset] = useState(() => new RNAnimated.Value(Dimensions.get('window').height));
  const [backdropOpacity] = useState(() => new RNAnimated.Value(0));
  const isClosing = useRef(false);

  const dismiss = useCallback(() => {
    if (isClosing.current) return;
    isClosing.current = true;
    Keyboard.dismiss();
    RNAnimated.parallel([
      RNAnimated.timing(sheetOffset, {
        toValue: Dimensions.get('window').height,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      RNAnimated.timing(backdropOpacity, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) onClose();
      else isClosing.current = false;
    });
  }, [backdropOpacity, onClose, sheetOffset]);

  useEffect(() => {
    isClosing.current = false;
    RNAnimated.parallel([
      RNAnimated.spring(sheetOffset, {
        toValue: 0,
        damping: 26,
        stiffness: 230,
        mass: 0.9,
        useNativeDriver: true,
      }),
      RNAnimated.timing(backdropOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, sheetOffset]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => sub.remove();
  }, [dismiss]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () => {
      if (Platform.OS !== 'android') setKeyboardVisible(true);
      if (scrollTimerRef.current !== null) clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = setTimeout(() => {
        scrollTimerRef.current = null;
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 80);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      if (Platform.OS !== 'android') setKeyboardVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
      if (scrollTimerRef.current !== null) {
        clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }
    };
  }, []);

  const loadMessages = useCallback(async (isActive: () => boolean = () => true) => {
    if (isActive()) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const results = await chatService.listMessages(swapId);
      if (isActive()) setMessages((current) => mergeMessages(current, results));
    } catch (cause) {
      if (isActive()) {
        setError(getApiErrorMessage(
          cause,
          'Chat belum dapat dimuat. Periksa setup Sprint 3 lalu coba lagi.'
        ));
      }
    } finally {
      if (isActive()) setIsLoading(false);
    }
  }, [swapId]);

  useEffect(() => {
    let active = true;
    const unsubscribe = chatService.subscribe(
      swapId,
      (message) => {
        if (active) setMessages((current) => mergeMessages(current, [message]));
      },
      () => {
        if (active) setError('Koneksi chat real-time terputus. Tutup lalu buka kembali chat.');
      }
    );

    void Promise.resolve().then(() => loadMessages(() => active));

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadMessages, swapId]);

  useEffect(() => {
    const subscription = Network.addNetworkStateListener((state) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      if (offline) {
        wasOffline.current = true;
      } else if (wasOffline.current) {
        wasOffline.current = false;
        void loadMessages();
      }
    });
    return () => subscription.remove();
  }, [loadMessages]);

  const send = async () => {
    if (readOnly) return;
    const body = draft.trim();
    if (!body || isSending) return;
    setIsSending(true);
    setError(null);
    try {
      const message = await chatService.sendMessage(swapId, userId, body);
      setMessages((current) => mergeMessages(current, [message]));
      setDraft('');
    } catch (cause) {
      setError(getApiErrorMessage(
        cause,
        'Pesan belum terkirim. Pastikan swap masih aktif dan coba lagi.'
      ));
    } finally {
      setIsSending(false);
    }
  };

  const panelHeight = Math.min(760, Math.round(windowHeight * 0.84));
  const restingBottomInset = Math.max(insets.bottom, 12);
  const iosBottomInset = keyboardVisible ? 10 : restingBottomInset;

  const panelBody = (
    <>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Icon name="message" size={19} color={Colors.lavenderDark} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>{readOnly ? 'RIWAYAT CHAT' : 'SWAP CHAT'}</Text>
          <Text style={styles.title} numberOfLines={1}>{partnerName}</Text>
        </View>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={dismiss}
          accessibilityRole="button"
          accessibilityLabel="Tutup chat"
        >
          <Icon name="close" size={19} color={Colors.muted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messageList}
        contentContainerStyle={styles.messageContent}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {isLoading && <Text style={styles.stateText}>Memuat pesan...</Text>}
        {!isLoading && messages.length === 0 && !error && (
          <Text style={styles.stateText}>
            {readOnly
              ? 'Tidak ada riwayat pesan pada sesi swap ini.'
              : 'Belum ada pesan. Sapa mitra swap Anda.'}
          </Text>
        )}
        {messages.map((message) => {
          const isMine = message.sender_id === userId;
          return (
            <View
              key={message.id}
              style={[styles.messageRow, isMine && styles.messageRowMine]}
            >
              <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubblePartner]}>
                <Text style={[styles.messageText, isMine && styles.messageTextMine]}>
                  {message.body}
                </Text>
                <Text style={[styles.messageTime, isMine && styles.messageTimeMine]}>
                  {formatTime(message.created_at)}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {error && (
        <View style={styles.errorRow}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.reloadButton}
            onPress={() => { void loadMessages(); }}
            disabled={isLoading}
            accessibilityRole="button"
          >
            <Text style={styles.reloadButtonText}>
              {isLoading ? 'Memuat...' : 'Muat ulang chat'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </>
  );

  const footerContent = readOnly ? (
    <>
      <Icon name="lock" size={15} color={Colors.muted} />
      <Text style={styles.readOnlyText}>
        Swap sudah selesai. Riwayat chat hanya dapat dibaca.
      </Text>
    </>
  ) : (
    <>
      <TextInput
        style={styles.input}
        value={draft}
        onChangeText={setDraft}
        placeholder="Tulis pesan..."
        placeholderTextColor={Colors.muted}
        multiline
        maxLength={4000}
        editable={!isSending}
        accessibilityLabel="Pesan chat"
        onSubmitEditing={() => { void send(); }}
      />
      <TouchableOpacity
        style={[styles.sendButton, (!draft.trim() || isSending) && styles.sendButtonDisabled]}
        onPress={() => { void send(); }}
        disabled={!draft.trim() || isSending}
        accessibilityRole="button"
        accessibilityLabel="Kirim pesan"
      >
        <Icon name="arrow" size={18} color={Colors.white} />
      </TouchableOpacity>
    </>
  );

  const renderAnimatedFooter = (insetStyle: ReturnType<typeof useAnimatedStyle>) => (
    <Reanimated.View style={[readOnly ? styles.readOnlyBar : styles.composer, insetStyle]}>
      {footerContent}
    </Reanimated.View>
  );

  const renderStaticFooter: FooterRenderer = () => (
    <View style={[readOnly ? styles.readOnlyBar : styles.composer, { paddingBottom: iosBottomInset }]}>
      {footerContent}
    </View>
  );

  return (
    <View style={styles.overlayRoot} accessibilityViewIsModal>
      <TouchableWithoutFeedback onPress={dismiss}>
        <RNAnimated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
      </TouchableWithoutFeedback>

      {Platform.OS === 'android' ? (
        <AndroidKeyboardSheet
          topInset={insets.top}
          restingBottomInset={restingBottomInset}
          panelHeight={panelHeight}
          sheetOffset={sheetOffset}
          renderFooter={renderAnimatedFooter}
        >
          {panelBody}
        </AndroidKeyboardSheet>
      ) : (
        <KeyboardAvoidingView
          style={[styles.keyboardWrap, { paddingTop: insets.top }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          pointerEvents="box-none"
        >
          <RNAnimated.View
            style={[
              styles.panel,
              {
                height: panelHeight,
                transform: [{ translateY: sheetOffset }],
              },
            ]}
          >
            {panelBody}
            {renderStaticFooter({ restingBottomInset })}
          </RNAnimated.View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    elevation: 100,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(20, 21, 29, 0.52)',
  },
  keyboardWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  panel: {
    flexShrink: 1,
    maxHeight: '100%',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: Colors.paper,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    ...Shadow.shell,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    backgroundColor: Colors.white,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: { flex: 1, marginLeft: 12 },
  eyebrow: {
    fontFamily: Typography.fontFamily,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: Colors.muted,
  },
  title: {
    fontFamily: Typography.fontFamily,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
    marginTop: 2,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageList: { flex: 1 },
  messageContent: { padding: 16, gap: 10, flexGrow: 1, justifyContent: 'flex-end' },
  stateText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.muted,
    textAlign: 'center',
    paddingVertical: 18,
  },
  messageRow: { flexDirection: 'row', justifyContent: 'flex-start' },
  messageRowMine: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '84%',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  bubbleMine: { backgroundColor: Colors.ink, borderBottomRightRadius: 5 },
  bubblePartner: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderBottomLeftRadius: 5,
  },
  messageText: {
    fontFamily: Typography.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink,
  },
  messageTextMine: { color: Colors.white },
  messageTime: {
    fontFamily: Typography.fontFamily,
    fontSize: 10,
    color: Colors.muted,
    textAlign: 'right',
    marginTop: 4,
  },
  messageTimeMine: { color: '#d8d6e5' },
  errorText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.danger,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  errorRow: { paddingTop: 6 },
  reloadButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    justifyContent: 'center',
    marginHorizontal: 16,
    paddingHorizontal: 8,
  },
  reloadButtonText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.lavenderDark,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
    paddingHorizontal: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    backgroundColor: Colors.white,
  },
  readOnlyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    backgroundColor: Colors.white,
  },
  readOnlyText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.muted,
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.ink,
    fontFamily: Typography.fontFamily,
    fontSize: 14,
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: { opacity: 0.45 },
});
