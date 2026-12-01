/**
 * RatingModal - Modal for submitting a rating and review after a skill swap.
 */
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import type { Student, SwapRequest } from '@/constants/types';
import { Icon } from '@/components/Icon';

type Props = {
  visible: boolean;
  swap: SwapRequest | null;
  student?: Student;
  onClose: () => void;
  onSubmit: (rating: number, review: string, tags: string[]) => Promise<boolean>;
  onCompleteWithoutRating?: () => Promise<boolean>;
  isExistingRating?: boolean;
};

const SUGGESTED_TAGS = [
  'Sangat Membantu',
  'Ramah & Asik',
  'Penjelasan Jelas',
  'Tepat Waktu',
  'Sangat Sabar',
  'Materi Berbobot',
];

const RATING_LABELS: Record<number, string> = {
  1: 'Perlu banyak perbaikan',
  2: 'Kurang memuaskan',
  3: 'Cukup baik dan sesuai',
  4: 'Sangat bagus dan bermanfaat',
  5: 'Luar biasa! Sangat direkomendasikan',
};

type InnerProps = {
  swap: SwapRequest;
  student?: Student;
  onClose: () => void;
  onSubmit: (rating: number, review: string, tags: string[]) => Promise<boolean>;
  onCompleteWithoutRating?: () => Promise<boolean>;
  isExistingRating?: boolean;
};

function RatingModalInner({
  swap,
  student,
  onClose,
  onSubmit,
  onCompleteWithoutRating,
  isExistingRating = false,
}: InnerProps) {
  const [rating, setRating] = useState(swap.rating ?? 5);
  const [review, setReview] = useState(swap.review ?? '');
  const [selectedTags, setSelectedTags] = useState<string[]>(
    swap.feedbackTags ?? ['Sangat Membantu']
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    const saved = await onSubmit(rating, review.trim(), selectedTags);
    if (!saved) setIsSubmitting(false);
  };

  const handleCompleteWithoutRating = async () => {
    if (isSubmitting || !onCompleteWithoutRating) return;
    setIsSubmitting(true);
    const saved = await onCompleteWithoutRating();
    if (!saved) setIsSubmitting(false);
  };

  return (
    <View style={styles.modalCard}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <View style={styles.headerIcon}>
            <Icon name="star" size={20} color="#f0b64d" />
          </View>
          <View>
            <Text style={styles.modalTitle} accessibilityRole="header">
              {isExistingRating ? 'Perbarui Rating' : 'Beri Rating Sesi'}
            </Text>
            <Text style={styles.modalSubtitle}>
              Bagaimana sesi skill swap Anda?
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={onClose}
          hitSlop={8}
          accessibilityLabel="Tutup modal rating"
          accessibilityRole="button"
        >
          <Icon name="close" size={16} color={Colors.muted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Student & Swap Partner Info */}
        {student && (
          <View style={styles.partnerCard}>
            <Image source={{ uri: student.image }} style={styles.partnerAvatar} />
            <View style={styles.partnerInfo}>
              <Text style={styles.partnerName}>{student.name}</Text>
              <Text style={styles.partnerSub}>
                {student.major} · {student.year}
              </Text>
            </View>
          </View>
        )}

        {/* Skills Exchanged Summary */}
        <View style={styles.exchangeSummary}>
          <View style={styles.exchangeCol}>
            <Text style={styles.exchangeColLabel}>ANDA AJARKAN</Text>
            <Text style={styles.exchangeColValue}>{swap.give}</Text>
          </View>
          <View style={styles.swapIconWrap}>
            <Icon name="swap" size={14} color={Colors.lavenderDark} />
          </View>
          <View style={styles.exchangeCol}>
            <Text style={styles.exchangeColLabel}>ANDA PELAJARI</Text>
            <Text style={styles.exchangeColValue}>{swap.get}</Text>
          </View>
        </View>

        {/* Star Rating Section */}
        <View style={styles.ratingSection}>
          <Text style={styles.sectionLabel}>Beri Bintang Kepuasan</Text>
          <View
            style={styles.starsRow}
            accessibilityRole="radiogroup"
            accessibilityLabel="Beri rating dari satu sampai lima bintang"
          >
            {[1, 2, 3, 4, 5].map((starVal) => {
              const isFilled = starVal <= rating;
              return (
                <TouchableOpacity
                  key={starVal}
                  onPress={() => setRating(starVal)}
                  style={styles.starTouch}
                  hitSlop={6}
                  activeOpacity={0.7}
                  accessibilityRole="radio"
                  accessibilityLabel={`${starVal} bintang`}
                  accessibilityState={{ checked: starVal === rating }}
                >
                  <Icon
                    name="star"
                    size={34}
                    color={isFilled ? '#f0b64d' : '#dcdce5'}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.ratingScoreText}>
            {rating} / 5 · {RATING_LABELS[rating]}
          </Text>
        </View>

        {/* Feedback Tags */}
        <View style={styles.tagsSection}>
          <Text style={styles.sectionLabel}>Kesan Pembelajaran</Text>
          <View style={styles.tagsGrid}>
            {SUGGESTED_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagChip, active && styles.tagChipActive]}
                  onPress={() => toggleTag(tag)}
                  activeOpacity={0.75}
                  accessibilityRole="checkbox"
                  accessibilityLabel={tag}
                  accessibilityState={{ checked: active }}
                >
                  {active && (
                    <Icon name="check" size={12} color={Colors.lavenderDark} />
                  )}
                  <Text
                    style={[
                      styles.tagChipText,
                      active && styles.tagChipTextActive,
                    ]}
                  >
                    {tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Optional Review Text */}
        <View style={styles.reviewSection}>
          <Text style={styles.sectionLabel}>Catatan / Ulasan Tambahan</Text>
          <TextInput
            style={styles.reviewInput}
            value={review}
            onChangeText={setReview}
            placeholder="Tuliskan pengalaman swap Anda (opsional)..."
            placeholderTextColor={Colors.muted}
            accessibilityLabel="Catatan atau ulasan tambahan"
            accessibilityHint="Opsional, maksimum 250 karakter"
            multiline
            numberOfLines={3}
            maxLength={250}
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>{review.length}/250</Text>
        </View>
      </ScrollView>

      {/* Footer Actions */}
      <View style={styles.footerActions}>
        {onCompleteWithoutRating && !isExistingRating && (
          <TouchableOpacity
            style={[styles.secondaryBtn, isSubmitting && styles.disabledButton]}
            onPress={() => { void handleCompleteWithoutRating(); }}
            disabled={isSubmitting}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryBtnText}>Selesaikan Dulu</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.primaryBtn,
            isSubmitting && styles.disabledButton,
            (!onCompleteWithoutRating || isExistingRating) && styles.primaryBtnFull,
          ]}
          onPress={() => { void handleSubmit(); }}
          disabled={isSubmitting}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Icon name="star" size={16} color={Colors.white} />
          <Text style={styles.primaryBtnText}>
            {isExistingRating ? 'Simpan Rating' : 'Kirim Rating & Selesai'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function RatingModal({
  visible,
  swap,
  student,
  onClose,
  onSubmit,
  onCompleteWithoutRating,
  isExistingRating = false,
}: Props) {
  const [sheetOffset] = useState(() => new Animated.Value(Dimensions.get('window').height));
  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const isClosing = useRef(false);

  useEffect(() => {
    if (!visible || !swap) return;
    isClosing.current = false;
    Animated.parallel([
      Animated.spring(sheetOffset, {
        toValue: 0,
        damping: 25,
        stiffness: 220,
        mass: 0.9,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, sheetOffset, swap, visible]);

  const dismiss = (afterClose: () => void = onClose) => {
    if (isClosing.current) return;
    isClosing.current = true;
    Animated.parallel([
      Animated.timing(sheetOffset, {
        toValue: Dimensions.get('window').height,
        duration: 280,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) afterClose();
      else isClosing.current = false;
    });
  };

  if (!visible || !swap) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => dismiss()}
    >
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={() => dismiss()}>
          <Animated.View
            style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdropOpacity }]}
          />
        </TouchableWithoutFeedback>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrap}
        >
          <Animated.View style={{ transform: [{ translateY: sheetOffset }] }}>
            <RatingModalInner
              key={swap.id}
              swap={swap}
              student={student}
              onClose={() => dismiss()}
              onSubmit={async (rating, review, tags) => {
                const saved = await onSubmit(rating, review, tags);
                if (saved) dismiss();
                return saved;
              }}
              onCompleteWithoutRating={
                onCompleteWithoutRating
                  ? async () => {
                      const saved = await onCompleteWithoutRating();
                      if (saved) dismiss();
                      return saved;
                    }
                  : undefined
              }
              isExistingRating={isExistingRating}
            />
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdrop: {
    backgroundColor: 'rgba(20, 21, 29, 0.55)',
  },
  keyboardWrap: {
    width: '100%',
    maxWidth: 480,
  },
  modalCard: {
    backgroundColor: Colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    maxHeight: '88%',
    ...Shadow.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#fff8e7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.4,
  },
  modalSubtitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  closeBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.line,
  },
  scrollContent: {
    paddingVertical: 14,
    gap: 16,
  },
  partnerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.white,
    padding: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  partnerAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.gray,
  },
  partnerInfo: {
    flex: 1,
  },
  partnerName: {
    fontFamily: Typography.fontFamily,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  partnerSub: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  exchangeSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f6f6f9',
    padding: 12,
    borderRadius: Radius.md,
    gap: 8,
  },
  exchangeCol: {
    flex: 1,
  },
  exchangeColLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.muted,
    letterSpacing: 0.8,
  },
  exchangeColValue: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
    marginTop: 3,
  },
  swapIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingSection: {
    alignItems: 'center',
    backgroundColor: Colors.white,
    padding: 16,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    gap: 4,
  },
  sectionLabel: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
    alignSelf: 'flex-start',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 6,
  },
  starTouch: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingScoreText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
    marginTop: 2,
  },
  tagsSection: {
    backgroundColor: Colors.white,
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    gap: 10,
  },
  tagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    minHeight: 48,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  tagChipActive: {
    backgroundColor: Colors.lavenderLight,
    borderColor: '#cfcaf8',
  },
  tagChipText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.muted,
  },
  tagChipTextActive: {
    color: Colors.lavenderDark,
    fontWeight: '700',
  },
  reviewSection: {
    backgroundColor: Colors.white,
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    gap: 8,
  },
  reviewInput: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.ink,
    minHeight: 70,
    backgroundColor: '#fafafc',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray,
    padding: 10,
  },
  charCount: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    textAlign: 'right',
  },
  footerActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 13,
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.muted,
  },
  primaryBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 13,
    minHeight: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Shadow.button,
  },
  primaryBtnFull: {
    flex: 1,
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryBtnText: {
    fontFamily: Typography.fontFamily,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.white,
  },
});
