import { Platform } from 'react-native';

/**
 * Shared theme tokens matching the prototype's CSS custom properties.
 */
export const Colors = {
  ink: '#21222d',
  lavender: '#958ce8',
  lavenderLight: '#eeecff',
  lavenderDark: '#665cbe',
  blue: '#acd1fd',
  blueLight: '#eaf4ff',
  blueDark: '#42739f',
  gray: '#dbdbe5',
  paper: '#faf9f7',
  white: '#ffffff',
  muted: '#666773',
  danger: '#b43e48',
  goldDark: '#8a6000',
  line: '#e8e7ec',
  background: '#eeedf2',
  green: '#65bf92',
  yellow: '#f0b64d',
  peach: '#f4845f',
  mint: '#34c98e',
};

const fontStack = Platform.select({
  web: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  default: undefined,
});

export const Typography = {
  fontFamily: fontStack,
  eyebrow: {
    fontFamily: fontStack,
    fontSize: 12,
    letterSpacing: 1.3,
    fontWeight: '800' as const,
    color: Colors.muted,
  },
  title: {
    fontFamily: fontStack,
    fontSize: 27,
    letterSpacing: -0.9,
    fontWeight: '800' as const,
    color: Colors.ink,
  },
  sectionTitle: {
    fontFamily: fontStack,
    fontSize: 20,
    letterSpacing: -0.45,
    fontWeight: '700' as const,
    color: Colors.ink,
  },
  body: {
    fontFamily: fontStack,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.ink,
  },
  small: {
    fontFamily: fontStack,
    fontSize: 12,
    color: Colors.muted,
  },
};

export const Radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  full: 99,
};

export const Shadow = {
  card: {
    shadowColor: '#21222d',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.035,
    shadowRadius: 14,
    elevation: 2,
  },
  button: {
    shadowColor: '#21222d',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 3,
  },
  shell: {
    shadowColor: '#21222d',
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.18,
    shadowRadius: 70,
    elevation: 10,
  },
};
