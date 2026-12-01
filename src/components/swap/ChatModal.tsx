import { useCallback, useEffect, useRef, useState } from 'react';
import * as Network from 'expo-network';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  type ScrollViewInstance,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import { chatService, type SwapMessage } from '@/services/chatService';
import { Icon } from '@/components/Icon';
import { getApiErrorMessage } from '@/services/apiError';

type Props = {
  swapId: string;
  partnerName: string;
  userId: string;
  onClose: () => void;
};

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

export function ChatModal({ swapId, partnerName, userId, onClose }: Props) {
  const networkState = Network.useNetworkState();
  const isOffline = networkState.isConnected === false || networkState.isInternetReachable === false;
  const [messages, setMessages] = useState<SwapMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const wasOffline = useRef(isOffline);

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
        'Pesan belum terkirim. Pastikan swap sudah diterima dan coba lagi.'
      ));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.panel}>
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Icon name="message" size={19} color={Colors.lavenderDark} />
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>SWAP CHAT</Text>
              <Text style={styles.title} numberOfLines={1}>{partnerName}</Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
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
              <Text style={styles.stateText}>Belum ada pesan. Sapa mitra swap Anda.</Text>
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

          <View style={styles.composer}>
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
          </View>
          <SafeAreaView edges={['bottom']} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(20, 21, 29, 0.52)',
  },
  panel: {
    height: '82%',
    maxHeight: 760,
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
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    backgroundColor: Colors.white,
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
