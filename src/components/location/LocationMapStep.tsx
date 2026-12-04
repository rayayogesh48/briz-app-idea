import { ArrowLeft, Bookmark, LocateFixed, MapPin, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { FAR_MAP_SPOT, MAP_SPOTS, type AppLocation } from '../../mocks/locations';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import { ChatText } from '../chat/primitives/ChatText';
import { MessageActionButton } from '../chat/primitives/MessageActionButton';
import { BrandButtons } from './BrandButtons';

export interface LocationMapStepProps {
  /** Starts with the pin a long way from the user, to show the distance warning. */
  startFarAway?: boolean;
  topInset?: number;
  bottomInset?: number;
  onBack: () => void;
  /** "Change": go back to searching by text. */
  onChangeAddress: () => void;
  /** Continue to naming and saving the pinned address. */
  onSave: (spot: AppLocation) => void;
  /** Shop from the pinned address without saving it. */
  onUseOnce: (spot: AppLocation) => void;
}

/** How far the drawn map shifts for each spot, so moving the pin looks like the map slid under it. */
const MAP_SHIFT = [
  { x: 0, y: 0 },
  { x: -46, y: 28 },
  { x: 38, y: -34 },
  { x: -24, y: -52 },
] as const;

/** Stylised roads and blocks. A stand-in for a map SDK: it does not depict any real place. */
function MockMap({ shift }: { shift: { x: number; y: number } }) {
  const { colors } = useTheme();
  return (
    <Svg width="100%" height="100%" viewBox={`${-shift.x} ${-shift.y} 390 560`} preserveAspectRatio="xMidYMid slice">
      <Rect x="-200" y="-200" width="800" height="1000" fill={colors.surfaceContainer} />
      <Rect x="24" y="70" width="120" height="80" rx="10" fill={colors.accentSuccessContainer} />
      <Rect x="238" y="330" width="130" height="96" rx="10" fill={colors.accentPrimaryContainer} />
      <Rect x="40" y="380" width="96" height="70" rx="10" fill={colors.surfaceDim} />
      <Rect x="250" y="96" width="100" height="64" rx="10" fill={colors.surfaceDim} />
      <Path d="M250 -220L520 240" stroke={colors.surface} strokeWidth="30" />
      <Path d="M-200 210H600" stroke={colors.surface} strokeWidth="16" />
      <Path d="M176 -200V800" stroke={colors.surface} strokeWidth="12" />
      <Path d="M-200 318C40 300 150 360 240 300S470 250 620 290" stroke={colors.surface} strokeWidth="10" fill="none" />
      <Path d="M70 -200C80 60 60 220 96 380S130 620 110 800" stroke={colors.surface} strokeWidth="8" fill="none" />
      <Path
        d="M-200 500C20 470 130 560 250 520S480 540 620 500"
        stroke={colors.accentPrimaryContainer}
        strokeWidth="14"
        fill="none"
      />
      <Path d="M300 200V600" stroke={colors.surface} strokeWidth="8" />
    </Svg>
  );
}

/**
 * Step two of choosing a location: confirm the exact spot with a pin. There is
 * no map SDK here, so "moving" the pin is simulated: tapping the map settles
 * the pin on the next mock building and the address below updates.
 */
export function LocationMapStep({
  startFarAway = false,
  topInset = 0,
  bottomInset = 0,
  onBack,
  onChangeAddress,
  onSave,
  onUseOnce,
}: LocationMapStepProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [index, setIndex] = useState(0);
  const [far, setFar] = useState(startFarAway);
  const spot = far ? FAR_MAP_SPOT : (MAP_SPOTS[index] ?? FAR_MAP_SPOT);
  const shift = far ? { x: 60, y: 60 } : (MAP_SHIFT[index % MAP_SHIFT.length] ?? MAP_SHIFT[0]);

  // The pin lifts and drops when it settles somewhere new.
  const lift = useSharedValue(0);
  const pinStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.value }] }));
  const settle = () => {
    lift.value = withSequence(withTiming(10, { duration: 110 }), withTiming(0, { duration: 160 }));
    triggerHaptic('selection');
  };

  const movePin = () => {
    setFar(false);
    setIndex((current) => (far ? 0 : (current + 1) % MAP_SPOTS.length));
    settle();
  };

  const recenter = () => {
    setFar(false);
    setIndex(0);
    settle();
  };

  return (
    <View style={styles.screen} testID="location-map-step">
      <Pressable
        onPress={movePin}
        accessibilityRole="button"
        accessibilityLabel="Map. Move the pin to another spot"
        testID="location-map"
        style={styles.map}
      >
        <MockMap shift={shift} />
        <View style={styles.pinLayer} pointerEvents="none">
          <View style={styles.tooltip}>
            <ChatText variant="labelMedium" color="textOnAccent">
              Move pin to your exact location
            </ChatText>
          </View>
          <View style={styles.tooltipTail} />
          <Animated.View style={[styles.pin, pinStyle]}>
            <View style={styles.pinHead}>
              <Bookmark size={16} color={colors.textOnAccent} fill={colors.textOnAccent} strokeWidth={2} />
            </View>
            <View style={styles.pinStem} />
          </Animated.View>
          <View style={styles.pinShadow} />
        </View>
      </Pressable>

      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back"
        testID="location-map-back"
        style={({ pressed }) => [styles.round, styles.back, { top: topInset + 12 }, pressed && styles.pressed]}
      >
        <ArrowLeft size={22} color={colors.textPrimary} strokeWidth={2} />
      </Pressable>

      <View style={[styles.panel, { paddingBottom: styles.panel.paddingBottom + bottomInset }]}>
        <Pressable
          onPress={recenter}
          accessibilityRole="button"
          accessibilityLabel="Back to my current location"
          testID="location-map-recenter"
          style={({ pressed }) => [styles.round, styles.recenter, pressed && styles.pressed]}
        >
          <LocateFixed size={22} color={colors.textPrimary} strokeWidth={2} />
        </Pressable>

        <View style={styles.panelText}>
          <ChatText variant="titleLarge" accessibilityRole="header">
            Help us find you easily
          </ChatText>
          <ChatText variant="bodySmall" color="textSecondary">
            Move the pin to your exact location to save the address.
          </ChatText>
        </View>

        <View style={styles.address}>
          <MapPin size={20} color={colors.textSecondary} strokeWidth={2} />
          <ChatText variant="bodySmall" style={styles.fill} numberOfLines={2} testID="location-map-address">
            {spot.address}
          </ChatText>
          <ChatText
            variant="labelMedium"
            color="textSecondary"
            onPress={onChangeAddress}
            accessibilityRole="link"
            style={styles.change}
          >
            Change
          </ChatText>
        </View>

        {spot.farAwayKm ? (
          <View style={styles.warning} accessibilityRole="alert" testID="location-map-far">
            <TriangleAlert size={18} color={colors.accentWarning} strokeWidth={2} />
            <ChatText variant="bodyXSmall" color="textSecondary" style={styles.fill}>
              This address is {spot.farAwayKm} km away from your current location.{' '}
              <ChatText variant="labelMedium" color="textPrimary" onPress={recenter} accessibilityRole="link">
                Use current location
              </ChatText>
            </ChatText>
          </View>
        ) : null}

        <BrandButtons>
          <View style={styles.actions}>
            <MessageActionButton
              label="Save address"
              variant="primary"
              onPress={() => onSave(spot)}
              testID="location-map-save"
            />
            <MessageActionButton
              label="Use once"
              variant="secondary"
              onPress={() => onUseOnce(spot)}
              testID="location-map-use-once"
            />
          </View>
        </BrandButtons>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.surfaceContainer },
    map: { flex: 1 },
    pinLayer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
    tooltip: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.textPrimary,
    },
    tooltipTail: {
      width: 10,
      height: 10,
      marginTop: -5,
      marginBottom: theme.spacing.xs,
      transform: [{ rotate: '45deg' }],
      backgroundColor: theme.colors.textPrimary,
    },
    pin: { alignItems: 'center' },
    pinHead: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentPrimary,
    },
    pinStem: { width: 3, height: 12, borderRadius: 2, backgroundColor: theme.colors.accentPrimary },
    pinShadow: { width: 10, height: 4, borderRadius: 5, backgroundColor: theme.colors.scrim },
    round: {
      position: 'absolute',
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
      boxShadow: theme.shadows.sm,
    },
    back: { start: theme.spacing.xl },
    // Rides just above the panel, so it never covers the address.
    recenter: { end: theme.spacing.xl, top: -(theme.layout.touchTarget + theme.spacing.lg) },
    pressed: { opacity: 0.7 },
    panel: {
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.xl,
      paddingBottom: theme.spacing.xl,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      boxShadow: theme.shadows.lg,
    },
    panelText: { gap: theme.spacing.xxs },
    address: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      minHeight: 52,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    fill: { flex: 1 },
    change: { textDecorationLine: 'underline' },
    warning: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.accentWarningContainer,
    },
    actions: { gap: theme.spacing.md },
  });
