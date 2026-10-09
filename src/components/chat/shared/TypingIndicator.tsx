import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Participant } from '../../../types/messages';
import { MessageAvatar } from '../primitives/MessageAvatar';
import { MessageBubble } from '../primitives/MessageBubble';

export interface TypingIndicatorProps {
  /** Who is typing. Used for the avatar and the screen-reader label. */
  sender?: Participant;
  showAvatar?: boolean;
}

const DOT = 7;
const BEAT_MS = 300;

function Dot({ index }: { index: number }) {
  const { colors } = useTheme();
  const lift = useSharedValue(0);

  useEffect(() => {
    // Each dot rises and falls in turn, then the group rests for a beat.
    lift.set(
      withDelay(
        index * (BEAT_MS / 2),
        withRepeat(
          withSequence(
            withTiming(1, { duration: BEAT_MS }),
            withTiming(0, { duration: BEAT_MS }),
            withTiming(0, { duration: BEAT_MS }),
          ),
          -1,
        ),
      ),
    );
  }, [index, lift]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.4 + lift.value * 0.6,
    transform: [{ translateY: -3 * lift.value }],
  }));

  return <Animated.View style={[{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.textSecondary }, style]} />;
}

/**
 * "Someone is typing" row for the end of a conversation: an incoming bubble
 * with three pulsing dots. Under reduced motion the dots are shown still.
 */
export function TypingIndicator({ sender, showAvatar = false }: TypingIndicatorProps) {
  const styles = useThemedStyles(createStyles);
  const label = sender ? `${sender.name} is typing` : 'Typing';

  return (
    <View style={styles.row} accessible accessibilityLabel={label} accessibilityLiveRegion="polite" testID="typing-indicator">
      {showAvatar && sender ? <MessageAvatar name={sender.name} uri={sender.avatarUri} /> : null}
      <MessageBubble direction="incoming">
        <View style={styles.dots}>
          <Dot index={0} />
          <Dot index={1} />
          <Dot index={2} />
        </View>
      </MessageBubble>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
    },
    dots: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, height: 20, paddingHorizontal: theme.spacing.xxs },
  });
