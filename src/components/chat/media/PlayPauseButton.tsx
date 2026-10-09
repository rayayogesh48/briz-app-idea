import { Pause, Play } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import { getToneColors } from '../../../theme/theme';
import { useBubble } from '../primitives/BubbleContext';

export interface PlayPauseButtonProps {
  isPlaying: boolean;
  /** Omit to render a non-interactive glyph (the parent handles the press). */
  onPress?: () => void;
  /** Visible diameter. The touch target is padded to the theme minimum. */
  size?: number;
  /** `accent` sits on bubble surfaces; `overlay` sits on top of media. */
  appearance?: 'accent' | 'overlay';
  /** What is being played, for screen readers, e.g. "voice message". */
  subject?: string;
}

export function PlayPauseButton({
  isPlaying,
  onPress,
  size = 40,
  appearance = 'accent',
  subject = 'media',
}: PlayPauseButtonProps) {
  const { colors, layout } = useTheme();
  const { tone } = useBubble();
  const backgroundColor = appearance === 'accent' ? getToneColors(colors, tone).foreground : colors.mediaOverlay;
  const foreground = appearance === 'accent' ? colors.textOnAccent : colors.textOnMedia;
  const Glyph = isPlaying ? Pause : Play;
  const slop = Math.max(0, (layout.touchTarget - size) / 2);

  const circle = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor,
        alignItems: 'center',
        justifyContent: 'center',
        // The play triangle looks off-centre unless nudged toward its point.
        paddingStart: isPlaying ? 0 : size * 0.06,
      }}
    >
      <Glyph size={size * 0.45} color={foreground} fill={foreground} strokeWidth={2} />
    </View>
  );

  if (!onPress) return circle;

  return (
    <Pressable
      onPress={onPress}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={`${isPlaying ? 'Pause' : 'Play'} ${subject}`}
      style={({ pressed }) => pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] }}
    >
      {circle}
    </Pressable>
  );
}
