import { StyleSheet, View } from 'react-native';

import { useSimulatedPlayback } from '../../../hooks/useSimulatedPlayback';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import { formatDuration } from '../../../utils/format';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { ProgressBar } from '../primitives/ProgressBar';
import { PlayPauseButton } from './PlayPauseButton';

export interface AudioFileMessageProps {
  title: string;
  artist?: string;
  durationSeconds: number;
  /** Notified whenever the simulated play state toggles. */
  onPlaybackToggle?: (isPlaying: boolean) => void;
}

/**
 * Audio file (music, recording) with title, progress bar and elapsed / total time.
 * Playback is simulated with a timer and produces no audio.
 */
export function AudioFileMessage({ title, artist, durationSeconds, onPlaybackToggle }: AudioFileMessageProps) {
  const { colors } = useTheme();
  const { contentWidth, tone } = useBubble();
  const styles = useThemedStyles(createStyles);
  const playback = useSimulatedPlayback(durationSeconds);

  const handleToggle = () => {
    onPlaybackToggle?.(!playback.isPlaying);
    playback.toggle();
  };

  return (
    <View style={[styles.row, { width: Math.min(contentWidth, 260) }]}>
      <PlayPauseButton isPlaying={playback.isPlaying} onPress={handleToggle} subject={title} />
      <View style={styles.body}>
        <ChatText variant="titleSmall" numberOfLines={1}>
          {title}
        </ChatText>
        {artist ? (
          <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
            {artist}
          </ChatText>
        ) : null}
        <View style={styles.progress}>
          <ProgressBar
            progress={playback.progress}
            color={getToneColors(colors, tone).foreground}
            accessibilityLabel="Playback progress"
          />
        </View>
        <View style={styles.times}>
          <ChatText variant="caption" color="textSecondary" style={styles.tabular}>
            {formatDuration(playback.positionSeconds)}
          </ChatText>
          <ChatText variant="caption" color="textSecondary" style={styles.tabular}>
            {formatDuration(durationSeconds)}
          </ChatText>
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, paddingVertical: theme.spacing.xxs },
    body: { flex: 1 },
    progress: { marginTop: theme.spacing.md },
    times: { flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.spacing.xxs },
    tabular: { fontVariant: ['tabular-nums'] },
  });
