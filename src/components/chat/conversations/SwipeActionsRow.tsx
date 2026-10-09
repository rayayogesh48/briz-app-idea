import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** `leading` is revealed by swiping right, `trailing` by swiping left. */
export type SwipeSide = 'leading' | 'trailing';

export interface SwipeActionsRowProps {
  /** Which side is revealed. Controlled, so a list can keep one row open at a time. */
  openSide: SwipeSide | null;
  /** Called after every drag settles, even when the side is unchanged. */
  onOpenSideChange: (side: SwipeSide | null) => void;
  /** Actions revealed by swiping right, laid out `leadingWidth` wide. */
  leading?: ReactNode;
  leadingWidth?: number;
  /** Actions revealed by swiping left, laid out `trailingWidth` wide. */
  trailing?: ReactNode;
  trailingWidth?: number;
  /** Row content. It needs an opaque background so it covers the actions while closed. */
  children: ReactNode;
}

const SPRING = { damping: 26, stiffness: 320 };
const FLING_VELOCITY = 500;
const OVERDRAG = 16;

/**
 * Row with actions hidden behind either edge. The content follows the finger,
 * then settles open on one side or closed. Only clearly horizontal drags are
 * claimed, so vertical list scrolling is unaffected. Requires a
 * `GestureHandlerRootView` ancestor.
 */
export function SwipeActionsRow({
  openSide,
  onOpenSideChange,
  leading,
  leadingWidth = 0,
  trailing,
  trailingWidth = 0,
  children,
}: SwipeActionsRowProps) {
  const translateX = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const maxLeading = leading ? leadingWidth : 0;
  const maxTrailing = trailing ? trailingWidth : 0;

  useEffect(() => {
    const target = openSide === 'leading' ? maxLeading : openSide === 'trailing' ? -maxTrailing : 0;
    translateX.set(withSpring(target, SPRING));
  }, [openSide, maxLeading, maxTrailing, translateX]);

  const notify = (side: SwipeSide | null) => onOpenSideChange(side);

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-10, 10])
    .onBegin(() => {
      dragStart.set(translateX.value);
    })
    .onUpdate((event) => {
      const next = dragStart.value + event.translationX;
      const min = maxTrailing > 0 ? -maxTrailing - OVERDRAG : 0;
      const max = maxLeading > 0 ? maxLeading + OVERDRAG : 0;
      translateX.set(Math.min(max, Math.max(min, next)));
    })
    .onEnd((event) => {
      const x = translateX.value;
      const velocity = event.velocityX;
      let side: SwipeSide | null = null;
      if (maxLeading > 0 && (x > maxLeading / 2 || (velocity > FLING_VELOCITY && x > 0))) side = 'leading';
      else if (maxTrailing > 0 && (x < -maxTrailing / 2 || (velocity < -FLING_VELOCITY && x < 0))) side = 'trailing';
      // A fling back toward the centre closes an open side.
      if (side === 'leading' && velocity < -FLING_VELOCITY) side = null;
      if (side === 'trailing' && velocity > FLING_VELOCITY) side = null;

      const target = side === 'leading' ? maxLeading : side === 'trailing' ? -maxTrailing : 0;
      translateX.set(withSpring(target, SPRING));
      scheduleOnRN(notify, side);
    });

  const contentStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

  const renderSide = (side: SwipeSide, content: ReactNode, width: number) => {
    const isOpen = openSide === side;
    return (
      <View
        style={[styles.actions, side === 'leading' ? styles.leading : styles.trailing, { width }]}
        pointerEvents={isOpen ? 'auto' : 'none'}
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
      >
        {content}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {leading ? renderSide('leading', leading, leadingWidth) : null}
      {trailing ? renderSide('trailing', trailing, trailingWidth) : null}
      <GestureDetector gesture={pan}>
        <Animated.View style={contentStyle}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  actions: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row' },
  leading: { left: 0 },
  trailing: { right: 0 },
});
