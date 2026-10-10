import { Check, CircleAlert, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useAsyncAction } from '../../../hooks/useAsyncAction';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ActionButtonVariant } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { useBubble } from './BubbleContext';
import { ChatText } from './ChatText';

export interface MessageActionButtonProps {
  label: string;
  /**
   * Press handler. Return a promise to get loading → success / error feedback;
   * further presses are ignored until it settles.
   */
  onPress?: () => void | Promise<void>;
  variant?: ActionButtonVariant;
  icon?: LucideIcon;
  disabled?: boolean;
  /** Forces the loading state, for flows driven by external state. */
  loading?: boolean;
  /** Stretch to the container width (default) or hug the label. */
  fullWidth?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

const PRESS_SCALE_DELTA = 0.03;
const PRESS_IN_MS = 80;
const PRESS_OUT_MS = 160;

interface VariantColors {
  background: string;
  foreground: string;
}

function useVariantColors(variant: ActionButtonVariant): VariantColors {
  const { colors } = useTheme();
  const { direction, tone } = useBubble();
  switch (variant) {
    case 'primary':
      return {
        background: tone === 'success' ? colors.accentSuccess : colors.accentPrimary,
        foreground: colors.textOnAccent,
      };
    case 'secondary':
      // Incoming bubbles are already grey, so their neutral button uses a translucent overlay.
      return {
        background: direction === 'incoming' ? colors.surfaceOverlay : colors.surfaceContainer,
        foreground: colors.textPrimary,
      };
    case 'danger':
      return { background: colors.accentDangerContainer, foreground: colors.accentDanger };
    case 'dangerGhost':
      return { background: 'transparent', foreground: colors.accentDanger };
    case 'plain':
      // Text-only row in the bubble's accent, for choices that carry equal weight.
      return {
        background: 'transparent',
        foreground: tone === 'success' ? colors.accentSuccess : colors.accentPrimary,
      };
  }
}

/** Card action button with built-in async feedback and duplicate-press protection. */
export function MessageActionButton({
  label,
  onPress,
  variant = 'secondary',
  icon: Icon,
  disabled = false,
  loading = false,
  fullWidth = true,
  accessibilityLabel,
  testID,
}: MessageActionButtonProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { background, foreground } = useVariantColors(variant);
  const { state, run } = useAsyncAction(onPress);

  const isBusy = loading || state === 'loading';
  const isInert = disabled || isBusy;
  const verticalSlop = Math.max(0, (theme.layout.touchTarget - theme.layout.buttonHeight) / 2);

  // Press feedback runs on the UI thread: the surface dips slightly and darkens.
  // Reanimated skips the transition when the system asks for reduced motion.
  const pressed = useSharedValue(0);
  const surfaceStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - pressed.value * PRESS_SCALE_DELTA }] }));
  const overlayStyle = useAnimatedStyle(() => ({ opacity: pressed.value }));
  const setPressed = (value: 0 | 1) => {
    pressed.set(withTiming(value, { duration: value === 1 ? PRESS_IN_MS : PRESS_OUT_MS }));
  };

  const handlePress = () => {
    triggerHaptic('selection');
    run();
  };

  const renderLeading = () => {
    if (isBusy) return <ActivityIndicator size="small" color={foreground} />;
    if (state === 'success') return <Check size={20} color={foreground} strokeWidth={2.25} />;
    if (state === 'error') return <CircleAlert size={20} color={foreground} strokeWidth={2} />;
    return Icon ? <Icon size={20} color={foreground} strokeWidth={2} /> : null;
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={() => setPressed(1)}
      onPressOut={() => setPressed(0)}
      disabled={isInert}
      hitSlop={{ top: verticalSlop, bottom: verticalSlop }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isInert, busy: isBusy }}
      testID={testID}
      style={fullWidth ? styles.fullWidth : styles.hug}
    >
      <Animated.View
        style={[
          styles.button,
          variant === 'plain' && styles.plain,
          { backgroundColor: background },
          disabled && styles.disabled,
          surfaceStyle,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.surfaceOverlay }, overlayStyle]}
        />
        <View style={styles.content}>
          {renderLeading()}
          <ChatText variant="titleSmall" numberOfLines={1} style={[styles.label, { color: foreground }]}>
            {state === 'error' ? 'Try again' : label}
          </ChatText>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      minHeight: theme.layout.buttonHeight,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      justifyContent: 'center',
      overflow: 'hidden',
    },
    // Plain rows sit edge to edge in their container, so they carry no corners of their own.
    plain: { minHeight: theme.layout.touchTarget, borderRadius: 0 },
    fullWidth: { alignSelf: 'stretch' },
    hug: { alignSelf: 'flex-start' },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    label: { flexShrink: 1 },
    disabled: { opacity: 0.45 },
  });
