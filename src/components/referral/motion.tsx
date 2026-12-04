import { useEffect, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeProvider';

/**
 * Motion vocabulary for Refer & Earn (Apple fluid-interface + Emil Kowalski rules):
 * - entering and press feedback: strong ease-out, so movement starts immediately
 * - on-screen movement (tab indicator): ease-in-out
 * - gesture release / sheet snap: critically damped or momentum-seeded springs
 * - screen push / pop: the iOS drawer curve, exit faster than enter
 * Nothing scales from 0, nothing uses ease-in, and only transform / opacity animate.
 */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const EASE_DRAWER = Easing.bezier(0.32, 0.72, 0, 1);

export const SPRING_SETTLE = { duration: 360, dampingRatio: 1 } as const;
export const SPRING_RELEASE = { duration: 320, dampingRatio: 0.85 } as const;

export const DURATION = {
  pressIn: 100,
  pressOut: 150,
  indicator: 220,
  crossfade: 160,
  pushEnter: 320,
  popExit: 240,
} as const;

const PRESSED_SCALE = 0.97;
const PRESS_RETENTION = { top: 12, bottom: 12, left: 12, right: 12 } as const;

/** Apple soft-boundary rubber-banding for gesture overshoots. */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  'worklet';
  if (overshoot <= 0 || dimension <= 0) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/** Apple exponential-decay momentum projection (Designing Fluid Interfaces). */
export function project(velocity: number, decelerationRate = 0.996): number {
  'worklet';
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Style for the outer touch target (layout: alignSelf, flex, margins). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Style applied while pressed (e.g. a background tint). */
  pressedStyle?: StyleProp<ViewStyle>;
  /** Scale while pressed; keep it subtle (0.95–0.98). */
  scaleTo?: number;
  children: ReactNode;
}

/**
 * Pressable whose surface dips on press-down — instant feedback the moment the
 * finger lands, not on release. Runs on the UI thread and honours Reduced Motion.
 */
export function PressableScale({ style, containerStyle, pressedStyle, scaleTo = PRESSED_SCALE, children, onPressIn, onPressOut, disabled, ...rest }: PressableScaleProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : 1 - pressed.get() * (1 - scaleTo) }],
  }));
  return (
    <Pressable
      {...rest}
      style={containerStyle}
      disabled={disabled}
      pressRetentionOffset={PRESS_RETENTION}
      onPressIn={(event) => {
        pressed.set(withTiming(1, { duration: DURATION.pressIn, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.set(withTiming(0, { duration: DURATION.pressOut, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
        onPressOut?.(event);
      }}
    >
      {({ pressed: isPressed }) => <Animated.View style={[style, animatedStyle, isPressed && pressedStyle]}>{children}</Animated.View>}
    </Pressable>
  );
}

/**
 * Progress bar that fills once when it first appears (transform only: scaleX
 * from the left edge). It encodes the value without relying on colour.
 */
export function AnimatedProgress({
  progress,
  color,
  trackColor,
  height = 8,
  accessibilityLabel,
  testID,
}: {
  progress: number;
  color?: string;
  /** Unfilled part; defaults to a faint overlay. */
  trackColor?: string;
  height?: number;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const { colors, radius } = useTheme();
  const reduceMotion = useReducedMotion();
  const clamped = Math.min(1, Math.max(0, progress));
  const fill = useSharedValue(reduceMotion ? clamped : 0);

  useEffect(() => {
    fill.set(withTiming(clamped, { duration: 700, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
  }, [clamped, fill]);

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.value }] }));

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      testID={testID}
      style={{ height, borderRadius: radius.pill, backgroundColor: trackColor ?? colors.surfaceOverlay, overflow: 'hidden' }}
    >
      <Animated.View
        style={[
          { height, width: '100%', borderRadius: radius.pill, backgroundColor: color ?? colors.accentPrimary, transformOrigin: 'left' },
          fillStyle,
        ]}
      />
    </Animated.View>
  );
}

/**
 * Entrance for in-flow content: fade + short rise (or a small scale-up), driven
 * by shared values. Layout-animation `entering` props take content out of flow on
 * the web, so in-flow entrances use this instead. Respects reduced motion.
 */
export function Appear({
  children,
  delay = 0,
  duration = 320,
  distance = 10,
  scaleFrom = 1,
  style,
  ...rest
}: Omit<ViewProps, 'style'> & {
  children: ReactNode;
  delay?: number;
  duration?: number;
  /** Vertical travel in points; keep it short. */
  distance?: number;
  /** Start scale; clamped >= 0.9 — nothing appears from nothing. */
  scaleFrom?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReducedMotion();
  const safeScale = Math.max(0.9, scaleFrom);
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    progress.set(withDelay(delay, withTiming(1, { duration, easing: EASE_OUT, reduceMotion: ReduceMotion.System })));
  }, [delay, duration, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p,
      transform: [
        { translateY: reduceMotion ? 0 : (1 - p) * distance },
        { scale: reduceMotion ? 1 : safeScale + (1 - safeScale) * p },
      ],
    };
  });

  return (
    <Animated.View {...rest} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}
