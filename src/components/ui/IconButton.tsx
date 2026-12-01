/**
 * IconButton - reusable circular icon button replacing duplicated iconButton styles.
 */
import { StyleSheet, TouchableOpacity, type TouchableOpacityProps } from 'react-native';
import { Colors, Shadow } from '@/constants/theme';
import { Icon, type IconName } from '@/components/Icon';

type Props = TouchableOpacityProps & {
  icon: IconName;
  size?: number;
  color?: string;
  active?: boolean;
};

export function IconButton({ icon, size = 20, color, active = false, style, ...rest }: Props) {
  return (
    <TouchableOpacity
      style={[styles.button, active && styles.buttonActive, style]}
      activeOpacity={0.8}
      {...rest}
    >
      <Icon
        name={icon}
        size={size}
        color={color ?? (active ? Colors.lavenderDark : Colors.ink)}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  buttonActive: {
    backgroundColor: Colors.lavenderLight,
    borderColor: '#cfcaf8',
  },
});
