import { MapPin } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { useTheme } from '../../../theme/ThemeProvider';

export interface MapPlaceholderProps {
  width: number;
  height: number;
  borderRadius?: number;
}

/**
 * Neutral, offline stand-in for a static map: a few stylised roads and blocks
 * with a pin in the centre. It does not depict the real location.
 */
export function MapPlaceholder({ width, height, borderRadius = 0 }: MapPlaceholderProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[styles.frame, { width, height, borderRadius, backgroundColor: colors.surfaceDim }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Map preview"
    >
      <Svg width={width} height={height} viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice">
        <Rect x="18" y="14" width="78" height="40" rx="6" fill={colors.accentSuccessContainer} />
        <Rect x="196" y="78" width="88" height="40" rx="6" fill={colors.accentPrimaryContainer} />
        <Rect x="120" y="84" width="52" height="32" rx="6" fill={colors.surfaceContainer} />
        <Rect x="206" y="12" width="70" height="38" rx="6" fill={colors.surfaceContainer} />
        <Path d="M-10 66H310" stroke={colors.outline} strokeWidth="12" />
        <Path d="M108 -10V140" stroke={colors.outline} strokeWidth="9" />
        <Path d="M186 -10C186 40 184 70 150 140" stroke={colors.outline} strokeWidth="7" fill="none" />
        <Path d="M-10 108L108 96" stroke={colors.outline} strokeWidth="5" />
      </Svg>
      <View style={styles.pin}>
        <MapPin size={30} color={colors.accentDanger} fill={colors.surface} strokeWidth={2} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  pin: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 14 },
});
