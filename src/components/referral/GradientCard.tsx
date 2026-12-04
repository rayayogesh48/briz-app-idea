import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { HERO_GRADIENT, HERO_LIGHT } from './theme';

/**
 * A card painted with the Refer & Earn hero gradient, so money surfaces read as
 * the same place as the main page: deep navy top-left to Briz blue bottom-right,
 * with a soft glow in the corner. Content sits on top in white.
 */
export function GradientCard({ children, style, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const uid = useId().replace(/:/g, '');
  const fillId = `card-fill-${uid}`;
  const glowId = `card-glow-${uid}`;
  return (
    <View style={[styles.card, style]} testID={testID}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={fillId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={HERO_GRADIENT[2]} />
            <Stop offset="0.55" stopColor={HERO_GRADIENT[1]} />
            <Stop offset="1" stopColor={HERO_GRADIENT[0]} />
          </LinearGradient>
          <RadialGradient id={glowId} cx="1" cy="0" r="0.9">
            <Stop offset="0" stopColor={HERO_LIGHT} stopOpacity="0.28" />
            <Stop offset="1" stopColor={HERO_LIGHT} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${fillId})`} />
        <Rect width="100%" height="100%" fill={`url(#${glowId})`} />
      </Svg>
      </View>
      {children}
    </View>
  );
}

/** Light-on-gradient tokens for text, dividers and tracks inside a GradientCard. */
export const ON_GRADIENT = {
  text: '#FFFFFF',
  soft: 'rgba(255, 255, 255, 0.78)',
  divider: 'rgba(255, 255, 255, 0.18)',
  track: 'rgba(255, 255, 255, 0.22)',
  pressed: 'rgba(255, 255, 255, 0.08)',
} as const;

const styles = StyleSheet.create({
  card: { borderRadius: 20, overflow: 'hidden' },
});
