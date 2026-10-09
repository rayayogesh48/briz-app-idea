import { I18nManager, StyleSheet } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { useTheme } from '../../../theme/ThemeProvider';
import type { MessageDirection } from '../../../types/messages';

// Geometry from the Briz Figma "Tail" vector (15 × 18). The straight edge tucks
// under the bubble corner; the curve points away from it.
const TAIL_SHAPE =
  'M7.5 4L7.5 0H0V14C3.65938 17.2528 10.6252 17.8604 13.1 17.9739C13.4071 17.988 13.5646 17.6021 13.3479 17.3841C11.7002 15.727 7.5 10.8328 7.5 4Z';
// Region where the outline is visible, i.e. the part not covered by the bubble's own border.
const OUTLINE_REGION =
  'M15 20H1.5V17.1445C3.76587 15.9247 5.60993 14.044 6.78027 11.7471C7.90406 9.54121 8.10979 6.77999 8.14844 2H15V20Z';
const VIEWBOX_HEIGHT = 19;

export interface MessageTailProps {
  direction: MessageDirection;
  /** Fill, normally the bubble background. */
  color: string;
  /** Outline, normally the bubble border color. */
  borderColor: string;
  borderWidth?: number;
}

/** Bubble tail. Absolutely positioned; render it inside the bubble surface. */
export function MessageTail({ direction, color, borderColor, borderWidth }: MessageTailProps) {
  const { layout } = useTheme();
  const strokeWidth = borderWidth ?? layout.borderWidth;
  const overhang = layout.tailWidth / 2;
  // The vector points right. Flip it for incoming bubbles, and again under RTL
  // where `start`/`end` swap sides.
  // `isRTL` is undefined on some platforms (web), so compare against `true` explicitly.
  const isRTL = I18nManager.isRTL === true;
  const pointsLeft = (direction === 'incoming') !== isRTL;

  return (
    <Svg
      width={layout.tailWidth}
      height={VIEWBOX_HEIGHT}
      viewBox={`0 0 ${layout.tailWidth} ${VIEWBOX_HEIGHT}`}
      style={[
        styles.tail,
        { bottom: layout.tailHeight - VIEWBOX_HEIGHT - strokeWidth },
        direction === 'incoming' ? { start: -overhang } : { end: -overhang },
        pointsLeft && styles.flipped,
      ]}
      pointerEvents="none"
    >
      <Defs>
        <ClipPath id="tail-outline-region">
          <Path d={OUTLINE_REGION} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#tail-outline-region)">
        <Path d={TAIL_SHAPE} stroke={borderColor} strokeWidth={strokeWidth * 2} fill="none" />
      </G>
      <Path d={TAIL_SHAPE} fill={color} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  tail: { position: 'absolute' },
  flipped: { transform: [{ scaleX: -1 }] },
});
