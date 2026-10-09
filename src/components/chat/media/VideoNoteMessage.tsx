import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useSimulatedPlayback } from '../../../hooks/useSimulatedPlayback';
import { useTheme } from '../../../theme/ThemeProvider';
import { getToneColors } from '../../../theme/theme';
import { formatDuration } from '../../../utils/format';
import { useBubble } from '../primitives/BubbleContext';
import { ChatImage } from '../shared/ChatImage';
import { MediaBadge } from './MediaBadge';
import { PlayPauseButton } from './PlayPauseButton';

export interface VideoNoteMessageProps {
  thumbnailUri: string;
  durationSeconds: number;
  /** Diameter in points. Clamped to the available bubble width. */
  size?: number;
  /** Notified whenever the simulated play state toggles. */
  onPlaybackToggle?: (isPlaying: boolean) => void;
}

const RING_WIDTH = 3;

/**
 * Circular video note. The play / pause state and progress ring run on a local
 * timer — no video is decoded. Replace the thumbnail with a real player to ship.
 */
export function VideoNoteMessage({ thumbnailUri, durationSeconds, size = 200, onPlaybackToggle }: VideoNoteMessageProps) {
  const { colors, spacing } = useTheme();
  const { contentWidth, tone } = useBubble();
  const playback = useSimulatedPlayback(durationSeconds);
  const diameter = Math.min(size, contentWidth);
  const ringRadius = (diameter - RING_WIDTH) / 2;
  const circumference = 2 * Math.PI * ringRadius;
  const remaining = playback.isPlaying || playback.positionSeconds > 0
    ? durationSeconds - playback.positionSeconds
    : durationSeconds;

  const handlePress = () => {
    onPlaybackToggle?.(!playback.isPlaying);
    playback.toggle();
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${playback.isPlaying ? 'Pause' : 'Play'} video message, ${formatDuration(durationSeconds)}`}
      style={{ width: diameter, height: diameter }}
    >
      <ChatImage
        uri={thumbnailUri}
        width={diameter - RING_WIDTH * 2}
        height={diameter - RING_WIDTH * 2}
        borderRadius={diameter / 2}
        style={{ margin: RING_WIDTH }}
        alt=""
      />
      {/* Rotate the whole canvas so the ring starts at 12 o'clock. */}
      <Svg width={diameter} height={diameter} style={[StyleSheet.absoluteFill, styles.ring]} pointerEvents="none">
        <Circle
          cx={diameter / 2}
          cy={diameter / 2}
          r={ringRadius}
          stroke={getToneColors(colors, tone).foreground}
          strokeWidth={RING_WIDTH}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - playback.progress)}
          fill="none"
        />
      </Svg>
      {playback.isPlaying ? null : (
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <PlayPauseButton isPlaying={false} size={48} appearance="overlay" />
        </View>
      )}
      <MediaBadge label={formatDuration(remaining)} style={{ alignSelf: 'center', bottom: spacing.lg }} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  ring: { transform: [{ rotate: '-90deg' }] },
});
