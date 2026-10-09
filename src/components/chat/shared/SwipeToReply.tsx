import { CornerUpLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '../../../theme/ThemeProvider';
import { triggerHaptic } from '../../../utils/haptics';

export interface SwipeToReplyProps {
  /** Fired once when the row is released past the threshold. */
  onReply?: () => void;
  children: ReactNode;
}

const MAX_TRANSLATION = 72;
const TRIGGER_DISTANCE = 56;
const SPRING = { damping: 22, stiffness: 260 };

/**
 * Swipe-right-to-reply wrapper. The gesture only claims clearly horizontal
 * drags, so vertical list scrolling is unaffected. Requires a
 * `GestureHandlerRootView` ancestor.
 */
export function SwipeToReply({ onReply, children }: SwipeToReplyProps) {
  const { colors } = useTheme();
  const translateX = useSharedValue(0);
  const armed = useSharedValue(false);

  const notifyArmed = () => triggerHaptic('impact');
  const notifyReply = () => onReply?.();

  const pan = Gesture.Pan()
    .enabled(onReply !== undefined)
    .activeOffsetX(14)
    .failOffsetX(-14)
    .failOffsetY([-12, 12])
    .onUpdate((event) => {
      translateX.value = Math.min(MAX_TRANSLATION, Math.max(0, event.translationX));
      const isPastThreshold = translateX.value >= TRIGGER_DISTANCE;
      if (isPastThreshold && !armed.value) scheduleOnRN(notifyArmed);
      armed.value = isPastThreshold;
    })
    .onEnd(() => {
      if (armed.value) scheduleOnRN(notifyReply);
    })
    .onFinalize(() => {
      armed.value = false;
      translateX.value = withSpring(0, SPRING);
    });

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, TRIGGER_DISTANCE], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(translateX.value, [0, TRIGGER_DISTANCE], [0.5, 1], 'clamp') }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View>
        <Animated.View style={[styles.icon, iconStyle]} pointerEvents="none">
          <View style={[styles.iconCircle, { backgroundColor: colors.surfaceContainer }]}>
            <CornerUpLeft size={16} color={colors.textSecondary} strokeWidth={2.25} />
          </View>
        </Animated.View>
        <Animated.View style={rowStyle}>{children}</Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  icon: { position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' },
  iconCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
