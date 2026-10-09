import { Pressable, StyleSheet, View } from 'react-native';

import { useSimulatedPlayback } from '../../../hooks/useSimulatedPlayback';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import { formatDuration } from '../../../utils/format';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { PlayPauseButton } from './PlayPauseButton';
import { Waveform } from './Waveform';

export interface VoiceMessageProps {
  durationSeconds: number;
  /** Normalised amplitudes, 0–1. */
  waveform: readonly number[];
  /** Notified whenever the simulated play state toggles. */
  onPlaybackToggle?: (isPlaying: boolean) => void;
}

const BUTTON_SIZE = 40;
const RATE_CHIP_WIDTH = 40;

/**
 * Voice note with waveform, elapsed time and playback-speed control.
 * Playback is simulated with a timer and produces no audio.
 */
export function VoiceMessage({ durationSeconds, waveform, onPlaybackToggle }: VoiceMessageProps) {
  const { colors, spacing, layout } = useTheme();
  const { contentWidth, tone } = useBubble();
  const styles = useThemedStyles(createStyles);
  const playback = useSimulatedPlayback(durationSeconds);
  const accent = getToneColors(colors, tone).foreground;
  const width = Math.min(contentWidth, 252);
  const waveformWidth = width - BUTTON_SIZE - RATE_CHIP_WIDTH - spacing.md * 2;
  const started = playback.isPlaying || playback.positionSeconds > 0;
  const rateSlop = (layout.touchTarget - 24) / 2;

  const handleToggle = () => {
    onPlaybackToggle?.(!playback.isPlaying);
    playback.toggle();
  };

  return (
    <View style={[styles.row, { width }]}>
      <PlayPauseButton
        isPlaying={playback.isPlaying}
        onPress={handleToggle}
        size={BUTTON_SIZE}
        subject="voice message"
      />
      <View style={styles.middle}>
        <Waveform
          samples={waveform}
          progress={playback.progress}
          playedColor={accent}
          unplayedColor={colors.surfaceOverlay}
          width={waveformWidth}
        />
        <ChatText
          variant="caption"
          color="textSecondary"
          accessibilityLabel={`Voice message, ${formatDuration(durationSeconds)}`}
          style={styles.time}
        >
          {formatDuration(started ? playback.positionSeconds : durationSeconds)}
        </ChatText>
      </View>
      <Pressable
        onPress={playback.cycleRate}
        hitSlop={{ top: rateSlop, bottom: rateSlop, left: 2, right: 2 }}
        accessibilityRole="button"
        accessibilityLabel={`Playback speed ${playback.rate}x`}
        accessibilityHint="Changes playback speed"
        style={({ pressed }) => [styles.rate, { backgroundColor: colors.surfaceOverlay }, pressed && styles.pressed]}
      >
        <ChatText variant="labelSmall" color="textSecondary" allowFontScaling={false}>
          {playback.rate}×
        </ChatText>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xxs },
    middle: { flex: 1, gap: theme.spacing.xxs },
    time: { fontVariant: ['tabular-nums'] },
    rate: {
      width: RATE_CHIP_WIDTH,
      height: 24,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.6 },
  });
