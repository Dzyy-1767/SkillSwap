/**
 * Profile screen - editable user profile.
 * Route: /(tabs)/profile
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CameraView,
  useCameraPermissions,
  type CameraCapturedPicture,
  type CameraView as CameraViewInstance,
} from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import { skillCatalog } from '@/constants/data';
import { useAppContext } from '@/context/AppContext';
import { Icon } from '@/components/Icon';
import { Tag } from '@/components/Tag';
import { Toast } from '@/components/Toast';

type EditSection = 'identity' | 'bio' | 'teaches' | 'learns' | 'availability' | null;

export default function ProfileScreen() {
  const {
    profile,
    profileRating,
    profileRatingLoading,
    profileRatingError,
    ownFollowSummary,
    ownFollowLoading,
    refreshFollowSummaries,
    profileLoading,
    profileError,
    reloadProfile,
    refreshProfileRating,
    reloadSwaps,
    requests,
    saveProfile,
    saveAvatar,
    showToast,
    toast,
    logout,
  } = useAppContext();
  const [editing, setEditing] = useState<EditSection>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [majorDraft, setMajorDraft] = useState(profile.major);
  const [yearDraft, setYearDraft] = useState(profile.year);
  const [availDraft, setAvailDraft] = useState(profile.availability);
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [teachDraft, setTeachDraft] = useState<string[]>(profile.teaches);
  const [learnDraft, setLearnDraft] = useState<string[]>(profile.learns);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<CameraCapturedPicture | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasFocusedOnce = useRef(false);
  const isBusyRef = useRef(false);
  const cameraRef = useRef<CameraViewInstance | null>(null);

  useEffect(() => {
    isBusyRef.current = editing !== null || cameraOpen;
  }, [cameraOpen, editing]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        reloadProfile({ silent: true }),
        refreshProfileRating({ silent: true }),
        refreshFollowSummaries({ silent: true }),
        reloadSwaps({ silent: true }),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshFollowSummaries, refreshProfileRating, reloadProfile, reloadSwaps]);

  useFocusEffect(
    useCallback(() => {
      if (!hasFocusedOnce.current) {
        hasFocusedOnce.current = true;
        return;
      }
      if (isBusyRef.current) return;
      void Promise.all([
        reloadProfile({ silent: true }),
        refreshProfileRating({ silent: true }),
        refreshFollowSummaries({ silent: true }),
        reloadSwaps({ silent: true }),
      ]);
    }, [refreshFollowSummaries, refreshProfileRating, reloadProfile, reloadSwaps])
  );

  const openAvatarCamera = async () => {
    if (profileLoading || isSavingAvatar) return;
    try {
      const permission = cameraPermission?.granted
        ? cameraPermission
        : await requestCameraPermission();
      if (!permission.granted) {
        showToast('Izin kamera diperlukan untuk mengambil foto profil.');
        return;
      }
      setCapturedPhoto(null);
      setCameraReady(false);
      setCameraOpen(true);
    } catch {
      showToast('Kamera belum dapat dibuka. Periksa izin kamera perangkat.');
    }
  };

  const captureAvatar = async () => {
    if (!cameraRef.current || !cameraReady || isCapturing) return;
    setIsCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.65,
        base64: true,
        exif: false,
      });
      if (!photo?.base64) throw new Error('Foto tidak dapat diproses.');
      setCapturedPhoto(photo);
    } catch {
      showToast('Foto belum berhasil diambil. Coba lagi.');
    } finally {
      setIsCapturing(false);
    }
  };

  const saveCapturedAvatar = async () => {
    if (!capturedPhoto?.base64 || isSavingAvatar) return;
    setIsSavingAvatar(true);
    const saved = await saveAvatar(capturedPhoto.base64);
    setIsSavingAvatar(false);
    if (saved) {
      setCameraOpen(false);
      setCapturedPhoto(null);
    }
  };

  const startEditing = (section: NonNullable<EditSection>) => {
    if (profileLoading || isSaving) return;
    setNameDraft(profile.name);
    setMajorDraft(profile.major);
    setYearDraft(profile.year);
    setAvailDraft(profile.availability);
    setBioDraft(profile.bio);
    setTeachDraft(profile.teaches);
    setLearnDraft(profile.learns);
    setEditing(section);
  };

  const saveEditing = async () => {
    if (!editing || isSaving) return;
    let updated = profile;
    if (editing === 'identity') {
      const name = nameDraft.trim();
      const major = majorDraft.trim();
      const year = yearDraft.trim();
      if (name.length < 2 || name.length > 80 || major.length > 120 || year.length > 40) {
        showToast('Periksa nama, jurusan, dan tahun studi sebelum menyimpan.');
        return;
      }
      updated = { ...profile, name, major, year };
    } else if (editing === 'bio') {
      if (bioDraft.trim().length > 1000) {
        showToast('Bio maksimal 1000 karakter.');
        return;
      }
      updated = { ...profile, bio: bioDraft.trim() };
    } else if (editing === 'availability') {
      if (availDraft.trim().length > 240) {
        showToast('Jadwal ketersediaan maksimal 240 karakter.');
        return;
      }
      updated = { ...profile, availability: availDraft.trim() };
    } else if (editing === 'teaches') {
      if (!teachDraft.length) {
        showToast('Pilih minimal satu skill yang bisa diajarkan.');
        return;
      }
      updated = { ...profile, teaches: teachDraft };
    } else if (editing === 'learns') {
      if (!learnDraft.length) {
        showToast('Pilih minimal satu skill yang ingin dipelajari.');
        return;
      }
      updated = { ...profile, learns: learnDraft };
    }

    setIsSaving(true);
    const saved = await saveProfile(updated);
    setIsSaving(false);
    if (saved) setEditing(null);
  };

  const toggleSkill = (section: 'teaches' | 'learns', skill: string) => {
    if (section === 'teaches') {
      setTeachDraft((prev) =>
        prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
      );
    } else {
      setLearnDraft((prev) =>
        prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
      );
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/login');
    } catch {
      showToast('Logout gagal. Periksa koneksi lalu coba lagi.');
    }
  };

  const completedSwapCount = requests.filter((request) => request.status === 'Completed').length;
  const skillCount = profile.teaches.length + profile.learns.length;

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
        {profileLoading && (
          <Text style={styles.profileNotice}>Memuat profil dari Supabase...</Text>
        )}
        {profileError && (
          <TouchableOpacity
            style={styles.profileError}
            onPress={() => { void reloadProfile(); }}
            accessibilityRole="button"
          >
            <Text style={styles.profileErrorText}>{profileError} Ketuk untuk mencoba lagi.</Text>
          </TouchableOpacity>
        )}
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>YOUR SPACE</Text>
            <Text style={styles.pageTitle}>Profile</Text>
          </View>
          <TouchableOpacity
            style={[styles.iconButton, editing === 'identity' && styles.iconButtonActive]}
            onPress={() => startEditing('identity')}
            accessibilityLabel="Edit profile information"
          >
            <Icon name="edit" size={18} color={editing === 'identity' ? Colors.lavenderDark : Colors.ink} />
          </TouchableOpacity>
        </View>

        {/* Profile hero */}
        <View style={styles.profileCard}>
          <View style={styles.banner}>
            <View style={styles.bannerMark}>
              <Icon name="spark" size={30} color="rgba(255,255,255,0.5)" />
            </View>
          </View>
          <View style={styles.profileIdentity}>
            <TouchableOpacity
              style={styles.ownAvatarWrap}
              onPress={() => { void openAvatarCamera(); }}
              disabled={profileLoading || isSavingAvatar}
              accessibilityRole="button"
              accessibilityLabel="Ambil atau ganti foto profil"
            >
              {profile.image ? (
                <Image source={{ uri: profile.image }} style={styles.ownAvatar} />
              ) : (
                <View style={[styles.ownAvatar, styles.avatarPlaceholder]}>
                  <Text style={styles.avatarInitial}>
                    {profile.name.slice(0, 1).toUpperCase() || '?'}
                  </Text>
                </View>
              )}
              <View style={styles.avatarEditBadge}>
                {isSavingAvatar
                  ? <ActivityIndicator size="small" color={Colors.white} />
                  : <Icon name="edit" size={12} color={Colors.lavenderDark} />}
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.changePhotoButton}
              onPress={() => { void openAvatarCamera(); }}
              disabled={profileLoading || isSavingAvatar}
              accessibilityRole="button"
            >
              <Text style={styles.changePhotoText}>Ambil atau ganti foto</Text>
            </TouchableOpacity>

            {editing === 'identity' ? (
              <View style={styles.identityEditor}>
                <View style={styles.inputField}>
                  <Text style={styles.inputLabel}>Full name</Text>
                  <TextInput
                    style={styles.textInput}
                    value={nameDraft}
                    onChangeText={setNameDraft}
                    autoFocus
                  />
                </View>
                <View style={styles.inputField}>
                  <Text style={styles.inputLabel}>Major</Text>
                  <TextInput
                    style={styles.textInput}
                    value={majorDraft}
                    onChangeText={setMajorDraft}
                  />
                </View>
                <View style={styles.inputField}>
                  <Text style={styles.inputLabel}>Year</Text>
                  <TextInput
                    style={styles.textInput}
                    value={yearDraft}
                    onChangeText={setYearDraft}
                    placeholder="3rd year"
                    placeholderTextColor={Colors.muted}
                  />
                </View>
                <EditorActions onCancel={() => setEditing(null)} onSave={saveEditing} />
              </View>
            ) : (
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{profile.name}</Text>
                <Text style={styles.profileMeta}>{profile.major} · {profile.year}</Text>
                <Text style={styles.followCounts}>
                  {ownFollowLoading
                    ? '… Followers · … Following'
                    : `${ownFollowSummary.followersCount} Followers · ${ownFollowSummary.followingCount} Following`}
                </Text>
              </View>
            )}

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {profileRatingLoading
                    ? '…'
                    : profileRating?.average === null || profileRating?.average === undefined
                      ? '—'
                      : profileRating.average.toFixed(1)}
                </Text>
                <Text style={styles.statLabel}>
                  {profileRating?.count ? `Rating · ${profileRating.count}` : 'Rating'}
                </Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{completedSwapCount}</Text>
                <Text style={styles.statLabel}>Swaps</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{skillCount}</Text>
                <Text style={styles.statLabel}>Skills</Text>
              </View>
            </View>
            {profileRatingError && (
              <Text style={styles.profileNotice}>{profileRatingError}</Text>
            )}
          </View>
        </View>

        {/* About me */}
        <View style={[styles.section, editing === 'bio' && styles.sectionEditing]}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>About me</Text>
            {editing !== 'bio' && (
              <TouchableOpacity style={styles.editLink} onPress={() => startEditing('bio')}>
                <Icon name="edit" size={14} color={Colors.lavenderDark} />
                <Text style={styles.editLinkText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
          {editing === 'bio' ? (
            <View style={styles.inlineEditor}>
              <TextInput
                style={styles.textArea}
                value={bioDraft}
                onChangeText={setBioDraft}
                multiline
                maxLength={240}
                autoFocus
                textAlignVertical="top"
              />
              <View style={styles.textAreaMeta}>
                <Text style={styles.charCount}>{bioDraft.length}/240</Text>
                <EditorActions onCancel={() => setEditing(null)} onSave={saveEditing} />
              </View>
            </View>
          ) : (
            <Text style={styles.bodyText}>{profile.bio}</Text>
          )}
        </View>

        {/* Can teach */}
        <View style={[styles.section, editing === 'teaches' && styles.sectionEditing]}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Can teach</Text>
            {editing !== 'teaches' && (
              <TouchableOpacity style={styles.editLink} onPress={() => startEditing('teaches')}>
                <Icon name="edit" size={14} color={Colors.lavenderDark} />
                <Text style={styles.editLinkText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
          {editing === 'teaches' ? (
            <SkillPicker
              section="teaches"
              selected={teachDraft}
              onToggle={(s) => toggleSkill('teaches', s)}
              onCancel={() => setEditing(null)}
              onSave={saveEditing}
            />
          ) : (
            <View style={styles.tagWrap}>
              {profile.teaches.map((s) => (
                <Tag key={s} tone="lavender">{s}</Tag>
              ))}
            </View>
          )}
        </View>

        {/* Want to learn */}
        <View style={[styles.section, editing === 'learns' && styles.sectionEditing]}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Want to learn</Text>
            {editing !== 'learns' && (
              <TouchableOpacity style={styles.editLink} onPress={() => startEditing('learns')}>
                <Icon name="edit" size={14} color={Colors.lavenderDark} />
                <Text style={styles.editLinkText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
          {editing === 'learns' ? (
            <SkillPicker
              section="learns"
              selected={learnDraft}
              onToggle={(s) => toggleSkill('learns', s)}
              onCancel={() => setEditing(null)}
              onSave={saveEditing}
            />
          ) : (
            <View style={styles.tagWrap}>
              {profile.learns.map((s) => (
                <Tag key={s} tone="blue">{s}</Tag>
              ))}
            </View>
          )}
        </View>

        {/* Availability */}
        <View style={[styles.section, editing === 'availability' && styles.sectionEditing]}>
          {editing === 'availability' ? (
            <View style={styles.availEditor}>
              <View style={styles.availTitle}>
                <View style={styles.availIcon}>
                  <Icon name="calendar" size={18} color={Colors.lavenderDark} />
                </View>
                <View>
                  <Text style={styles.sectionTitle}>Availability</Text>
                  <Text style={styles.availSub}>Let others know when you are free to swap.</Text>
                </View>
              </View>
              <View style={styles.inputField}>
                <Text style={styles.inputLabel}>Your preferred schedule</Text>
                <TextInput
                  style={styles.textInput}
                  value={availDraft}
                  onChangeText={setAvailDraft}
                  placeholder="e.g. Weekdays after 4 PM"
                  placeholderTextColor={Colors.muted}
                  autoFocus
                />
              </View>
              <View style={styles.suggestions}>
                {['Weekdays after 4 PM', 'Weekend mornings', 'Flexible'].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.suggestion, availDraft === opt && styles.suggestionActive]}
                    onPress={() => setAvailDraft(opt)}
                  >
                    <Text style={[styles.suggestionText, availDraft === opt && styles.suggestionTextActive]}>
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <EditorActions onCancel={() => setEditing(null)} onSave={saveEditing} />
            </View>
          ) : (
            <TouchableOpacity
              style={styles.availRow}
              onPress={() => startEditing('availability')}
              activeOpacity={0.75}
            >
              <View style={styles.availIcon}>
                <Icon name="calendar" size={18} color={Colors.lavenderDark} />
              </View>
              <View style={styles.availInfo}>
                <Text style={styles.sectionTitle}>Availability</Text>
                <Text style={styles.availValue}>{profile.availability}</Text>
              </View>
              <Icon name="chevron" size={18} color={Colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Icon name="close" size={16} color={Colors.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      {toast ? <Toast message={toast} /> : null}
      <Modal
        visible={cameraOpen}
        animationType="slide"
        onRequestClose={() => {
          if (!isSavingAvatar) {
            setCameraOpen(false);
            setCapturedPhoto(null);
          }
        }}
        statusBarTranslucent
      >
        <View style={styles.cameraScreen}>
          <SafeAreaView style={styles.cameraSafeArea} edges={['top', 'bottom']}>
            <View style={styles.cameraHeader}>
              <TouchableOpacity
                style={styles.cameraHeaderButton}
                onPress={() => {
                  if (!isSavingAvatar) {
                    setCameraOpen(false);
                    setCapturedPhoto(null);
                  }
                }}
                disabled={isSavingAvatar}
                accessibilityRole="button"
                accessibilityLabel="Tutup kamera"
              >
                <Icon name="close" size={20} color={Colors.white} />
              </TouchableOpacity>
              <Text style={styles.cameraTitle}>
                {capturedPhoto ? 'Pratinjau foto' : 'Foto profil'}
              </Text>
              <View style={styles.cameraHeaderButton} />
            </View>

            {capturedPhoto ? (
              <Image
                source={{ uri: capturedPhoto.uri }}
                style={styles.cameraPreview}
                resizeMode="contain"
              />
            ) : (
              <CameraView
                ref={cameraRef}
                style={styles.cameraPreview}
                facing="front"
                onCameraReady={() => setCameraReady(true)}
              />
            )}

            {capturedPhoto ? (
              <View style={styles.photoActions}>
                <TouchableOpacity
                  style={styles.photoSecondaryButton}
                  onPress={() => {
                    setCapturedPhoto(null);
                    setCameraReady(false);
                  }}
                  disabled={isSavingAvatar}
                  accessibilityRole="button"
                >
                  <Text style={styles.photoSecondaryText}>Ambil ulang</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.photoPrimaryButton}
                  onPress={() => { void saveCapturedAvatar(); }}
                  disabled={isSavingAvatar}
                  accessibilityRole="button"
                >
                  {isSavingAvatar
                    ? <ActivityIndicator color={Colors.white} />
                    : <Text style={styles.photoPrimaryText}>Gunakan foto</Text>}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.captureActions}>
                <Text style={styles.cameraHint}>Posisikan wajah di tengah layar</Text>
                <TouchableOpacity
                  style={[styles.captureButton, (!cameraReady || isCapturing) && styles.captureButtonDisabled]}
                  onPress={() => { void captureAvatar(); }}
                  disabled={!cameraReady || isCapturing}
                  accessibilityRole="button"
                  accessibilityLabel="Ambil foto"
                >
                  {isCapturing
                    ? <ActivityIndicator color={Colors.ink} />
                    : <View style={styles.captureButtonInner} />}
                </TouchableOpacity>
              </View>
            )}
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

function EditorActions({
  onCancel,
  onSave,
}: {
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <View style={styles.editorActions}>
      <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
        <Icon name="close" size={13} color={Colors.muted} />
        <Text style={styles.cancelText}>Cancel</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.saveButton} onPress={onSave}>
        <Icon name="check" size={13} color={Colors.white} />
        <Text style={styles.saveText}>Save</Text>
      </TouchableOpacity>
    </View>
  );
}

function SkillPicker({
  section,
  selected,
  onToggle,
  onCancel,
  onSave,
}: {
  section: 'teaches' | 'learns';
  selected: string[];
  onToggle: (skill: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <View style={styles.inlineEditor}>
      <View style={styles.pickerHeading}>
        <View>
          <Text style={styles.pickerTitle}>Select skills</Text>
          <Text style={styles.pickerSub}>
            {section === 'teaches'
              ? 'Choose everything you can confidently teach.'
              : 'Pick the skills you are interested in learning.'}
          </Text>
        </View>
        <Text style={styles.selectedCount}>{selected.length} selected</Text>
      </View>
      <View style={styles.skillGrid}>
        {skillCatalog.map((skill) => {
          const active = selected.includes(skill);
          const activeTone = section === 'teaches' ? styles.teachSelected : styles.learnSelected;
          return (
            <TouchableOpacity
              key={skill}
              style={[styles.skillChip, active && activeTone]}
              onPress={() => onToggle(skill)}
              activeOpacity={0.75}
            >
              {active && (
                <Icon
                  name="check"
                  size={11}
                  color={section === 'teaches' ? Colors.lavenderDark : Colors.blueDark}
                />
              )}
              <Text
                style={[
                  styles.skillChipText,
                  active && (section === 'teaches' ? styles.teachChipText : styles.learnChipText),
                ]}
              >
                {skill}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {!selected.length && (
        <Text style={styles.pickerError}>Select at least one skill.</Text>
      )}
      <EditorActions onCancel={onCancel} onSave={onSave} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.paper },
  safeTop: { backgroundColor: Colors.paper },
  scroll: { flex: 1 },
  content: { padding: 20, paddingTop: 12, paddingBottom: 140, gap: 14 },
  profileNotice: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.muted,
    textAlign: 'center',
  },
  profileError: {
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: '#fff5f5',
    borderWidth: 1,
    borderColor: '#fcdada',
  },
  profileErrorText: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  eyebrow: { fontFamily: Typography.fontFamily, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, color: Colors.muted },
  pageTitle: { fontFamily: Typography.fontFamily, fontSize: 28, fontWeight: '800', letterSpacing: -0.9, color: Colors.ink, marginTop: 4 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  iconButtonActive: { backgroundColor: Colors.lavenderLight, borderColor: '#cfcaf8' },
  profileCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.line,
    overflow: 'hidden',
    ...Shadow.card,
  },
  banner: {
    height: 95,
    backgroundColor: '#b8b0f7',
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    paddingRight: 20,
    paddingBottom: 14,
  },
  bannerMark: { opacity: 0.7 },
  profileIdentity: { padding: 20, paddingTop: 0, gap: 14, alignItems: 'center' },
  ownAvatarWrap: {
    position: 'relative',
    width: 86,
    height: 86,
    marginTop: -43,
    alignSelf: 'center',
  },
  changePhotoButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 10,
    marginTop: -12,
  },
  changePhotoText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.lavenderDark,
  },
  ownAvatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 4,
    borderColor: Colors.white,
    backgroundColor: Colors.gray,
    ...Shadow.card,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Typography.fontFamily,
    fontSize: 32,
    fontWeight: '800',
    color: Colors.lavenderDark,
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.ink,
    borderWidth: 3,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  cameraScreen: { flex: 1, backgroundColor: '#11131a' },
  cameraSafeArea: { flex: 1 },
  cameraHeader: {
    minHeight: 58,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cameraHeaderButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraTitle: {
    fontFamily: Typography.fontFamily,
    color: Colors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  cameraPreview: { flex: 1, width: '100%' },
  captureActions: { alignItems: 'center', paddingTop: 16, paddingBottom: 24 },
  cameraHint: {
    fontFamily: Typography.fontFamily,
    color: '#e5e3ed',
    fontSize: 13,
    marginBottom: 20,
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonDisabled: { opacity: 0.55 },
  captureButtonInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.white,
  },
  photoActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 18,
    paddingBottom: 24,
  },
  photoSecondaryButton: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#6f7180',
  },
  photoSecondaryText: {
    fontFamily: Typography.fontFamily,
    color: Colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  photoPrimaryButton: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Colors.lavenderDark,
  },
  photoPrimaryText: {
    fontFamily: Typography.fontFamily,
    color: Colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  profileInfo: { alignItems: 'center', gap: 4, width: '100%' },
  profileName: {
    fontFamily: Typography.fontFamily,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: Colors.ink,
    textAlign: 'center',
  },
  profileMeta: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.muted,
    textAlign: 'center',
  },
  followCounts: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#f7f6fb',
    borderRadius: Radius.md,
    paddingVertical: 14,
    paddingHorizontal: 8,
    justifyContent: 'space-around',
    width: '100%',
  },
  statItem: { alignItems: 'center', gap: 2 },
  statValue: { fontSize: 18, fontWeight: '800', color: Colors.ink },
  statLabel: { fontSize: 12, color: Colors.muted, fontWeight: '600' },
  statDivider: { width: 1, backgroundColor: Colors.line },
  section: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    gap: 12,
    ...Shadow.card,
  },
  sectionEditing: {
    borderColor: Colors.lavender,
    backgroundColor: Colors.lavenderLight,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontFamily: Typography.fontFamily, fontSize: 16, fontWeight: '700', color: Colors.ink },
  editLink: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  editLinkText: { fontFamily: Typography.fontFamily, fontSize: 13, fontWeight: '700', color: Colors.lavenderDark },
  bodyText: { fontFamily: Typography.fontFamily, fontSize: 14, lineHeight: 22, color: Colors.ink },
  inlineEditor: { gap: 12 },
  textArea: {
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    padding: 12,
    fontSize: 13,
    color: Colors.ink,
    minHeight: 100,
    backgroundColor: Colors.white,
  },
  textAreaMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  charCount: { fontFamily: Typography.fontFamily, fontSize: 12, color: Colors.muted },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  editorActions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  cancelText: { fontFamily: Typography.fontFamily, fontSize: 13, fontWeight: '600', color: Colors.muted },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.lavenderDark,
  },
  saveText: { fontFamily: Typography.fontFamily, fontSize: 13, fontWeight: '700', color: Colors.white },
  identityEditor: { gap: 12 },
  inputField: { gap: 6 },
  inputLabel: { fontFamily: Typography.fontFamily, fontSize: 13, fontWeight: '600', color: Colors.ink },
  textInput: {
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.ink,
    backgroundColor: Colors.white,
  },
  pickerHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  pickerTitle: { fontSize: 13, fontWeight: '700', color: Colors.ink },
  pickerSub: { fontSize: 12, color: Colors.muted, marginTop: 2 },
  selectedCount: { fontSize: 12, fontWeight: '700', color: Colors.lavenderDark },
  skillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  teachSelected: {
    backgroundColor: Colors.lavenderLight,
    borderColor: Colors.lavender,
  },
  learnSelected: {
    backgroundColor: Colors.blueLight,
    borderColor: Colors.blue,
  },
  skillChipText: { fontSize: 12, fontWeight: '600', color: Colors.muted },
  teachChipText: { color: Colors.lavenderDark },
  learnChipText: { color: Colors.blueDark },
  pickerError: { fontSize: 12, color: Colors.danger },
  availRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  availIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.lavenderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  availInfo: { flex: 1 },
  availValue: { fontFamily: Typography.fontFamily, fontSize: 14, color: Colors.muted, marginTop: 2 },
  availEditor: { gap: 12 },
  availTitle: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  availSub: { fontSize: 12, color: Colors.muted, marginTop: 2 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggestion: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  suggestionActive: { backgroundColor: Colors.lavenderDark, borderColor: Colors.lavenderDark },
  suggestionText: { fontSize: 12, fontWeight: '600', color: Colors.muted },
  suggestionTextActive: { color: Colors.white },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.lg,
    backgroundColor: '#fff5f5',
    borderWidth: 1,
    borderColor: '#fcdada',
    marginTop: 8,
  },
  logoutText: {
    fontFamily: Typography.fontFamily,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.danger,
  },
});
