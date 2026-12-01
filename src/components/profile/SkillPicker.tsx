/**
 * SkillPicker - Skill selection grid for profile editing.
 * Extracted from ProfileScreen.
 */
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radius } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import { EditorActions } from './EditorActions';
import { skillCatalog } from '@/constants/data';

type Props = {
  section: 'teaches' | 'learns';
  selected: string[];
  onToggle: (skill: string) => void;
  onCancel: () => void;
  onSave: () => void;
};

export function SkillPicker({ section, selected, onToggle, onCancel, onSave }: Props) {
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
              accessibilityRole="checkbox"
              accessibilityLabel={skill}
              accessibilityState={{ checked: active }}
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
      {!selected.length && <Text style={styles.pickerError}>Select at least one skill.</Text>}
      <EditorActions onCancel={onCancel} onSave={onSave} />
    </View>
  );
}

const styles = StyleSheet.create({
  inlineEditor: { gap: 12 },
  pickerHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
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
    minHeight: 48,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  teachSelected: { backgroundColor: Colors.lavenderLight, borderColor: Colors.lavender },
  learnSelected: { backgroundColor: Colors.blueLight, borderColor: Colors.blue },
  skillChipText: { fontSize: 12, fontWeight: '600', color: Colors.muted },
  teachChipText: { color: Colors.lavenderDark },
  learnChipText: { color: Colors.blueDark },
  pickerError: { fontSize: 12, color: Colors.danger },
});
