import { memo } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { HERO_GRADIENT, HERO_LIGHT } from './theme';

/** Scallop size of the bottom edge. Small enough to read as texture, not decoration. */
const WAVE_LENGTH = 30;
const WAVE_AMPLITUDE = 5;
const RAYS = 28;

/** Gradient block whose bottom edge is a gentle sine wave. */
function wavePath(width: number, height: number): string {
  const base = height - WAVE_AMPLITUDE;
  // Fit a whole number of waves so both ends meet the edge at the same height.
  const waves = Math.max(1, Math.round(width / WAVE_LENGTH));
  const length = width / waves;
  const points: string[] = [];
  for (let x = width; x >= 0; x -= 2) {
    const y = base + WAVE_AMPLITUDE * Math.cos((2 * Math.PI * x) / length);
    points.push(`L${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M0,0 H${width} ${points.join(' ')} L0,${(base + WAVE_AMPLITUDE).toFixed(1)} Z`;
}

/** Thin light rays fanning out from behind the illustration. */
function raysPath(cx: number, cy: number, radius: number): string {
  const half = Math.PI / RAYS / 2;
  let d = '';
  for (let i = 0; i < RAYS; i += 1) {
    const angle = (i / RAYS) * Math.PI * 2;
    const a1 = angle - half;
    const a2 = angle + half;
    d += `M${cx},${cy} L${(cx + radius * Math.cos(a1)).toFixed(1)},${(cy + radius * Math.sin(a1)).toFixed(1)} L${(cx + radius * Math.cos(a2)).toFixed(1)},${(cy + radius * Math.sin(a2)).toFixed(1)} Z `;
  }
  return d;
}

export interface HeroBackdropProps {
  width: number;
  height: number;
  /** Where the rays and light originate (usually the illustration's centre). */
  focusY: number;
}

/**
 * The Refer & Earn hero: a subtle purple-to-pink gradient, faint rays behind the
 * illustration, and a scalloped bottom edge where it meets the page.
 * Purely decorative and hidden from assistive tech. Static: no looping motion.
 */
export const HeroBackdrop = memo(function HeroBackdrop({ width, height, focusY }: HeroBackdropProps) {
  if (width <= 0 || height <= 0) return null;
  const shape = wavePath(width, height);
  return (
    <View pointerEvents="none" aria-hidden style={{ position: 'absolute', top: 0, left: 0, width, height }}>
      <Svg width={width} height={height}>
        <Defs>
          {/* Darker at the top, brightening toward the scalloped edge. */}
          <LinearGradient id="hero-fill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={HERO_GRADIENT[2]} />
            <Stop offset="0.35" stopColor={HERO_GRADIENT[1]} />
            <Stop offset="1" stopColor={HERO_GRADIENT[0]} />
          </LinearGradient>
          <RadialGradient id="hero-light" cx={width / 2} cy={focusY} r={Math.max(width, height) * 0.6} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={HERO_LIGHT} stopOpacity="0.3" />
            <Stop offset="1" stopColor={HERO_LIGHT} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="hero-rays-fade" cx={width / 2} cy={focusY} r={Math.max(width, height) * 0.75} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.07" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <ClipPath id="hero-clip">
            <Path d={shape} />
          </ClipPath>
        </Defs>
        <Path d={shape} fill="url(#hero-fill)" />
        <G clipPath="url(#hero-clip)">
          <Path d={raysPath(width / 2, focusY, Math.max(width, height) * 1.2)} fill="url(#hero-rays-fade)" />
          <Rect width={width} height={height} fill="url(#hero-light)" />
        </G>
      </Svg>
    </View>
  );
});
