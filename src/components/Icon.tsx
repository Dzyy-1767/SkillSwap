/**
 * Inline SVG-like icon component using React Native path drawing.
 * Uses simple emoji or unicode fallbacks for cross-platform compatibility.
 * For production, consider @expo/vector-icons or react-native-svg.
 */
import { Svg, Path, Circle, Rect } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'search'
  | 'swap'
  | 'user'
  | 'bell'
  | 'arrow'
  | 'star'
  | 'clock'
  | 'check'
  | 'close'
  | 'chevron'
  | 'spark'
  | 'edit'
  | 'calendar'
  | 'eye'
  | 'eyeOff'
  | 'mail'
  | 'lock'
  | 'mapPin'
  | 'video'
  | 'message';

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
};

export function Icon({ name, size = 20, color = 'currentColor' }: IconProps) {
  const strokeProps = {
    stroke: color,
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  const renderPaths = () => {
    switch (name) {
      case 'home':
        return (
          <>
            <Path d="M3 10.5 12 3l9 7.5" {...strokeProps} />
            <Path d="M5 9.5V21h14V9.5M9 21v-7h6v7" {...strokeProps} />
          </>
        );
      case 'search':
        return (
          <>
            <Circle cx={11} cy={11} r={7} {...strokeProps} />
            <Path d="m20 20-4-4" {...strokeProps} />
          </>
        );
      case 'swap':
        return <Path d="M7 7h13l-3-3m3 3-3 3M17 17H4l3 3m-3-3 3-3" {...strokeProps} />;
      case 'user':
        return (
          <>
            <Circle cx={12} cy={8} r={4} {...strokeProps} />
            <Path d="M4 21c.7-4 3.4-6 8-6s7.3 2 8 6" {...strokeProps} />
          </>
        );
      case 'bell':
        return (
          <>
            <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" {...strokeProps} />
            <Path d="M10 21h4" {...strokeProps} />
          </>
        );
      case 'arrow':
        return (
          <>
            <Path d="M5 12h14M14 7l5 5-5 5" {...strokeProps} />
          </>
        );
      case 'star':
        return (
          <Path
            d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"
            {...strokeProps}
          />
        );
      case 'clock':
        return (
          <>
            <Circle cx={12} cy={12} r={9} {...strokeProps} />
            <Path d="M12 7v5l3 2" {...strokeProps} />
          </>
        );
      case 'check':
        return <Path d="m5 12 4 4L19 6" {...strokeProps} />;
      case 'close':
        return <Path d="m6 6 12 12M18 6 6 18" {...strokeProps} />;
      case 'chevron':
        return <Path d="m9 6 6 6-6 6" {...strokeProps} />;
      case 'spark':
        return (
          <>
            <Path d="m12 3 1.3 4.2L17 9l-3.7 1.8L12 15l-1.3-4.2L7 9l3.7-1.8L12 3Z" {...strokeProps} />
            <Path d="m19 15 .6 2 1.9.8-1.9.8-.6 2-.6-2-1.9-.8 1.9-.8.6-2Z" {...strokeProps} />
          </>
        );
      case 'edit':
        return (
          <>
            <Path d="m4 20 4.2-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" {...strokeProps} />
            <Path d="m13.5 7.5 3 3" {...strokeProps} />
          </>
        );
      case 'calendar':
        return (
          <>
            <Rect x={3} y={5} width={18} height={16} rx={3} {...strokeProps} />
            <Path d="M8 3v4M16 3v4M3 10h18" {...strokeProps} />
          </>
        );
      case 'eye':
        return (
          <>
            <Path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" {...strokeProps} />
            <Circle cx={12} cy={12} r={2.5} {...strokeProps} />
          </>
        );
      case 'eyeOff':
        return (
          <>
            <Path d="m3 3 18 18M10.7 6.1A10.8 10.8 0 0 1 12 6c6 0 9.5 6 9.5 6a15.8 15.8 0 0 1-2.1 2.8M6.5 6.5C4 8.1 2.5 12 2.5 12s3.5 6 9.5 6a9.8 9.8 0 0 0 3-.5M9.9 9.9a3 3 0 0 0 4.2 4.2" {...strokeProps} />
          </>
        );
      case 'mail':
        return (
          <>
            <Rect x={3} y={5} width={18} height={14} rx={3} {...strokeProps} />
            <Path d="m4 7 8 6 8-6" {...strokeProps} />
          </>
        );
      case 'lock':
        return (
          <>
            <Rect x={4} y={10} width={16} height={11} rx={3} {...strokeProps} />
            <Path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" {...strokeProps} />
          </>
        );
      case 'mapPin':
        return (
          <>
            <Path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" {...strokeProps} />
            <Circle cx={12} cy={10} r={2.5} {...strokeProps} />
          </>
        );
      case 'video':
        return (
          <>
            <Rect x={3} y={6} width={13} height={12} rx={3} {...strokeProps} />
            <Path d="m16 10 5-3v10l-5-3" {...strokeProps} />
          </>
        );
      case 'message':
        return (
          <>
            <Path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-5.5a7.5 7.5 0 1 1 17-4Z" {...strokeProps} />
            <Path d="M8 11h8M8 14h5" {...strokeProps} />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {renderPaths()}
    </Svg>
  );
}
