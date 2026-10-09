import { Send, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { formatDuration } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';

export interface VoiceRecording {
  durationSeconds: number;
}

export interface VoiceRecorderBarProps {
  /** Discards the recording. */
  onCancel: () => void;
  /** Finishes the recording. */
  onSend: (recording: VoiceRecording) => void;
}

const TICK_MS = 100;
const BAR_COUNT = 48;
const BAR_HEIGHT = 22;

/** Placeholder level meter: a deterministic shape that scrolls with time. It does not reflect real input. */
function getLevel(index: number, tick: number): number {
  const position = index + tick;
  return 0.2 + 0.8 * Math.abs(Math.sin(position * 0.9) * Math.cos(position * 0.37));
}

/**
 * Recording state of the composer: cancel, elapsed time, level meter and send.
 * It only keeps time — no microphone is opened. Start and stop your recorder
 * alongside it and attach the audio in `onSend`.
 */
export function VoiceRecorderBar({ onCancel, onSend }: VoiceRecorderBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [ticks, setTicks] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTicks((current) => current + 1), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const elapsedSeconds = (ticks * TICK_MS) / 1000;

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel="Discard recording"
        testID="composer-voice-cancel"
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      >
        <Trash2 size={22} color={colors.accentDanger} strokeWidth={1.75} />
      </Pressable>

      <View
        style={styles.meter}
        accessible
        accessibilityRole="timer"
        accessibilityLabel={`Recording voice message, ${formatDuration(elapsedSeconds)}`}
      >
        <View style={styles.dot} />
        <ChatText variant="bodySmall" style={styles.time} allowFontScaling={false}>
          {formatDuration(elapsedSeconds)}
        </ChatText>
        <View style={styles.bars}>
          {Array.from({ length: BAR_COUNT }, (_, index) => (
            <View key={index} style={[styles.bar, { height: Math.max(3, getLevel(index, ticks) * BAR_HEIGHT) }]} />
          ))}
        </View>
      </View>

      <Pressable
        onPress={() => onSend({ durationSeconds: Math.max(1, Math.round(elapsedSeconds)) })}
        accessibilityRole="button"
        accessibilityLabel="Send voice message"
        testID="composer-voice-send"
        style={({ pressed }) => [styles.send, pressed && styles.pressedScale]}
      >
        <Send size={20} color={colors.textOnAccent} strokeWidth={2.25} />
      </Pressable>
    </View>
  );
}

const createStyles = (theme: Theme) => {
  const target = theme.layout.touchTarget;
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    iconButton: {
      width: target,
      height: target,
      borderRadius: target / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    meter: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      height: target,
      paddingHorizontal: theme.spacing.xl,
      borderRadius: target / 2,
      backgroundColor: theme.colors.surfaceContainer,
      overflow: 'hidden',
    },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.accentDanger },
    time: { fontVariant: ['tabular-nums'], minWidth: 36 },
    bars: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2, overflow: 'hidden' },
    bar: { width: 3, borderRadius: 1.5, backgroundColor: theme.colors.textSecondary },
    send: {
      width: target,
      height: target,
      borderRadius: target / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentPrimary,
    },
    pressed: { backgroundColor: theme.colors.surfaceContainer },
    pressedScale: { transform: [{ scale: 0.94 }] },
  });
};
