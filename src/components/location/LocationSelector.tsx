import { ChevronDown, ShoppingBag } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useSelectedLocation } from '../../location/LocationProvider';
import { getShoppingFromText } from '../../mocks/locations';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { ChatText } from '../chat/primitives/ChatText';

/** The shopping-bag pink of the web location switch. The chat theme has no pink token. */
const BAG_PINK = '#E93D82';

export interface LocationSelectorProps {
  /** Opens the location picker. */
  onPress: () => void;
  /** The bar behind it is the accent colour, so text and icons turn light. */
  onAccent?: boolean;
  /** Draws the switch as its own rounded container instead of bare text. */
  contained?: boolean;
  /** One line that reads as a phrase: "Shopping from Patan, Lalitpur". The place carries the weight. */
  inline?: boolean;
}

/**
 * The app bar's location switch, matching Briz Web: a pink shopping bag and
 * "Shopping from" on the first line, the selected place and a chevron on the
 * second. The whole block is one button; only the second line changes.
 */
export function LocationSelector({
  onPress,
  onAccent = false,
  contained = false,
  inline = false,
}: LocationSelectorProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { selected } = useSelectedLocation();
  const place = getShoppingFromText(selected);
  const titleColor = onAccent ? colors.textOnAccent : colors.textPrimary;
  // On the accent bar the grey would fail contrast, so the place is a softened white instead.
  const placeColor = onAccent ? colors.textOnAccent : colors.textSecondary;

  if (inline) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Shopping from ${place}`}
        accessibilityHint="Opens the location picker"
        testID="location-selector"
        style={({ pressed }) => [styles.selector, styles.inline, pressed && styles.pressed]}
      >
        <View style={styles.fixed}>
          <ShoppingBag size={18} color={onAccent ? colors.textOnAccent : BAG_PINK} strokeWidth={2.25} />
        </View>
        <ChatText
          variant="bodySmall"
          numberOfLines={1}
          style={[styles.fixed, { color: placeColor }, onAccent && styles.softened]}
        >
          Shopping from
        </ChatText>
        {/* Keyed by location, so a change fades the new place in. */}
        <Animated.View key={selected.id} entering={FadeIn.duration(220)} style={styles.placeRow}>
          <ChatText
            variant="titleSmall"
            numberOfLines={1}
            style={[styles.place, { color: titleColor }]}
            testID="location-selector-address"
          >
            {place}
          </ChatText>
          <View style={styles.fixed}>
            <ChevronDown size={16} color={titleColor} strokeWidth={2.5} />
          </View>
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Shopping from ${place}`}
      accessibilityHint="Opens the location picker"
      testID="location-selector"
      style={({ pressed }) => [styles.selector, contained && styles.contained, pressed && styles.pressed]}
    >
      <View style={styles.titleRow}>
        <ShoppingBag size={18} color={onAccent ? colors.textOnAccent : BAG_PINK} strokeWidth={2.25} />
        <ChatText style={[styles.title, { color: titleColor }]} numberOfLines={1}>
          Shopping from
        </ChatText>
      </View>
      {/* Keyed by location, so a change fades the new place in. */}
      <Animated.View key={selected.id} entering={FadeIn.duration(220)} style={styles.placeRow}>
        <ChatText
          variant="bodySmall"
          numberOfLines={1}
          style={[styles.place, { color: placeColor }, onAccent && styles.softened]}
          testID="location-selector-address"
        >
          {place}
        </ChatText>
        <ChevronDown size={16} color={placeColor} strokeWidth={2.25} />
      </Animated.View>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    selector: {
      // Takes the free width and no more, so a long place truncates instead of pushing the icons out.
      flex: 1,
      minWidth: 0,
      minHeight: 48,
      justifyContent: 'center',
      gap: theme.spacing.xxs,
    },
    contained: {
      // Hugs its content rather than filling the bar.
      flexGrow: 0,
      flexShrink: 1,
      flexBasis: 'auto',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    // "Shopping from" keeps its width; only the place gives way when space runs out.
    inline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: theme.spacing.sm },
    fixed: { flexShrink: 0 },
    softened: { opacity: 0.88 },
    pressed: { opacity: 0.6 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    // The title size in bold.
    title: { ...theme.typography.title, fontFamily: theme.typography.labelLarge.fontFamily, flexShrink: 1 },
    // The chevron sits right after the text and only reaches the edge when the text is truncated.
    placeRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xxs, flexShrink: 1, minWidth: 0 },
    place: { flexShrink: 1 },
  });
