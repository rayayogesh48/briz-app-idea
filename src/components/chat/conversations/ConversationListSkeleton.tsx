import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';

export interface ConversationListSkeletonProps {
  /** Number of placeholder rows. */
  rows?: number;
}

// Varied widths so the placeholder doesn't read as a table.
const NAME_WIDTHS = ['46%', '58%', '38%', '52%', '44%', '60%'] as const;
const PREVIEW_WIDTHS = ['78%', '62%', '84%', '70%', '56%', '74%'] as const;

/** Placeholder rows shown while the chat list loads. The pulse is skipped under reduced motion. */
export function ConversationListSkeleton({ rows = 6 }: ConversationListSkeletonProps) {
  const styles = useThemedStyles(createStyles);
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.set(withRepeat(withTiming(0.45, { duration: 800 }), -1, true));
  }, [pulse]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View
      style={pulseStyle}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading conversations"
      testID="conversation-list-skeleton"
    >
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.row}>
          <View style={styles.avatar} />
          <View style={styles.text}>
            <View style={[styles.bar, styles.nameBar, { width: NAME_WIDTHS[index % NAME_WIDTHS.length] }]} />
            <View style={[styles.bar, { width: PREVIEW_WIDTHS[index % PREVIEW_WIDTHS.length] }]} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: theme.spacing.lg,
      paddingStart: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
    },
    avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: theme.colors.skeleton },
    text: {
      flex: 1,
      gap: theme.spacing.md,
      justifyContent: 'center',
      paddingEnd: theme.spacing.xl,
      paddingBottom: theme.spacing.lg,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    bar: { height: 12, borderRadius: theme.radius.sm, backgroundColor: theme.colors.skeleton },
    nameBar: { height: 14 },
  });
