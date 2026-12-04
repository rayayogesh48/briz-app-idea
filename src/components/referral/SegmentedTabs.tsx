import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ChatText } from '../chat/primitives/ChatText';
import { useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import { DURATION, EASE_IN_OUT } from './motion';

export interface SegmentedTabsProps<T extends string> {
  tabs: readonly { id: T; label: string; badge?: string }[];
  value: T;
  onChange: (id: T) => void;
  testIDPrefix?: string;
}

/**
 * Two-to-four segment switcher. The selected pill slides between segments
 * (movement on screen → ease-in-out, under 250ms); selection is also carried
 * by weight and contrast, never by the pill alone.
 */
export function SegmentedTabs<T extends string>({ tabs, value, onChange, testIDPrefix }: SegmentedTabsProps<T>) {
  const styles = useThemedStyles(createStyles);
  const [width, setWidth] = useState(0);
  const index = Math.max(0, tabs.findIndex((tab) => tab.id === value));
  const segment = width > 0 ? (width - 2 * PAD) / tabs.length : 0;
  const x = useSharedValue(0);

  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  useEffect(() => {
    if (segment > 0) {
      x.set(withTiming(index * segment, { duration: DURATION.indicator, easing: EASE_IN_OUT, reduceMotion: ReduceMotion.System }));
    }
  }, [index, segment, x]);

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    setWidth(next);
    // First layout: place the pill without animating it in from the left.
    x.set(index * ((next - 2 * PAD) / tabs.length));
  };

  const select = (id: T, nextIndex: number) => {
    if (id !== value) triggerHaptic('selection');
    x.set(withTiming(nextIndex * segment, { duration: DURATION.indicator, easing: EASE_IN_OUT, reduceMotion: ReduceMotion.System }));
    onChange(id);
  };

  return (
    <View style={styles.track} onLayout={onLayout} accessibilityRole="tablist">
      {segment > 0 ? <Animated.View style={[styles.indicator, { width: segment }, indicatorStyle]} /> : null}
      {tabs.map((tab, tabIndex) => {
        const selected = tab.id === value;
        return (
          <Pressable
            key={tab.id}
            onPress={() => select(tab.id, tabIndex)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={tab.badge ? `${tab.label}, ${tab.badge}` : tab.label}
            testID={testIDPrefix ? `${testIDPrefix}-${tab.id}` : undefined}
            style={styles.segment}
          >
            <ChatText variant="titleSmall" color={selected ? 'textPrimary' : 'textSecondary'}>
              {tab.label}
            </ChatText>
            {tab.badge ? (
              <ChatText variant="caption" color={selected ? 'textPrimary' : 'textSecondary'} style={styles.badge}>
                {tab.badge}
              </ChatText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const PAD = 4;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      padding: PAD,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    indicator: {
      position: 'absolute',
      top: PAD,
      bottom: PAD,
      left: PAD,
      borderRadius: theme.radius.lg - PAD,
      backgroundColor: theme.colors.surface,
      boxShadow: theme.shadows.sm,
    },
    segment: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      minHeight: 36,
    },
    badge: { fontVariant: ['tabular-nums'], opacity: 0.85 },
  });
