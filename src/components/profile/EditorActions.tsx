/**
 * EditorActions - Save/Cancel action buttons for inline profile editing.
 * Extracted from ProfileScreen.
 */
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radius, Typography } from '@/constants/theme';
import { Icon } from '@/components/Icon';

type Props = {
  onCancel: () => void;
  onSave: () => void;
  saving?: boolean;
};

export function EditorActions({ onCancel, onSave, saving = false }: Props) {
  return (
    <View style={styles.editorActions}>
      <TouchableOpacity style={styles.cancelButton} onPress={onCancel} accessibilityRole="button">
        <Icon name="close" size={13} color={Colors.muted} />
        <Text style={styles.cancelText}>Cancel</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.saveButton} onPress={onSave} accessibilityRole="button" disabled={saving}>
        <Icon name="check" size={13} color={Colors.white} />
        <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  editorActions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 48,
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
    minHeight: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.lavenderDark,
  },
  saveText: { fontFamily: Typography.fontFamily, fontSize: 13, fontWeight: '700', color: Colors.white },
});
