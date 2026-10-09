import { View } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';

export interface ProgressBarProps {
  /** 0–1 */
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
  accessibilityLabel?: string;
}

export function ProgressBar({ progress, color, trackColor, height = 4, accessibilityLabel }: ProgressBarProps) {
  const { colors, radius } = useTheme();
  const clamped = Math.min(1, Math.max(0, progress));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{
        height,
        borderRadius: radius.pill,
        backgroundColor: trackColor ?? colors.surfaceOverlay,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          height,
          borderRadius: radius.pill,
          backgroundColor: color ?? colors.accentPrimary,
        }}
      />
    </View>
  );
}
