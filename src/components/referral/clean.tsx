import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ChatText } from '../chat/primitives/ChatText';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../theme/theme';
import { Appear, DURATION, EASE_IN_OUT, PressableScale } from './motion';

/**
 * Calm building blocks for the tracking screens: grouped rows instead of stacked
 * cards, one status block per screen, and detail hidden one level deeper.
 */

// ---------------------------------------------------------------------------
// Grouped rows (iOS inset-grouped list)
// ---------------------------------------------------------------------------

export function Group({ title, children, footer, testID }: { title?: string; children: ReactNode; footer?: string; testID?: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.groupWrap} testID={testID}>
      {title ? (
        <ChatText variant="titleSmall" color="textSecondary" style={styles.groupTitle} accessibilityRole="header">
          {title}
        </ChatText>
      ) : null}
      <View style={styles.group}>{children}</View>
      {footer ? (
        <ChatText variant="bodyXSmall" color="textSecondary" style={styles.groupFooter}>
          {footer}
        </ChatText>
      ) : null}
    </View>
  );
}

export interface RowProps {
  label: string;
  /** Second line under the label. */
  caption?: string;
  /** Right-aligned value text. */
  value?: string;
  /** Right-aligned custom content (e.g. a status chip). */
  accessory?: ReactNode;
  icon?: LucideIcon;
  /** Leading element in place of an icon (e.g. initials). */
  leading?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  emphasis?: boolean;
  valueColor?: 'textPrimary' | 'textSecondary' | 'accentSuccess' | 'accentPrimary' | 'accentDanger';
  testID?: string;
  accessibilityLabel?: string;
}

/** One row of a group. Pressable rows get a chevron and press feedback; static rows don't pretend to be buttons. */
export function Row({ label, caption, value, accessory, icon: Icon, leading, onPress, last, emphasis, valueColor = 'textPrimary', testID, accessibilityLabel }: RowProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const content = (
    <>
      {leading ?? (Icon ? (
        <View style={styles.rowIcon}>
          <Icon size={18} color={colors.textPrimary} strokeWidth={1.75} />
        </View>
      ) : null)}
      <View style={styles.rowText}>
        <ChatText variant={emphasis ? 'title' : 'bodySmall'} numberOfLines={1}>
          {label}
        </ChatText>
        {caption ? (
          <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={2}>
            {caption}
          </ChatText>
        ) : null}
      </View>
      {value ? (
        <ChatText variant={emphasis ? 'labelLarge' : 'bodySmall'} color={valueColor} style={styles.value}>
          {value}
        </ChatText>
      ) : null}
      {accessory}
      {onPress ? <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} /> : null}
    </>
  );
  const rowStyle = [styles.row, !last && styles.divider];
  if (!onPress) {
    return (
      <View style={rowStyle} testID={testID} accessible accessibilityLabel={accessibilityLabel ?? [label, caption, value].filter(Boolean).join(', ')}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [label, caption, value].filter(Boolean).join(', ')}
      testID={testID}
      style={rowStyle}
      pressedStyle={styles.pressed}
      scaleTo={0.985}
    >
      {content}
    </PressableScale>
  );
}

// ---------------------------------------------------------------------------
// Disclosure — detail one level deeper
// ---------------------------------------------------------------------------

/**
 * Collapsed by default. The chevron turns (on-screen movement → ease-in-out) and
 * the content fades in; height is not animated, so nothing reflows mid-frame.
 */
export function Disclosure({ title, children, testID }: { title: string; children: ReactNode; testID?: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);
  const turn = useSharedValue(0);
  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));

  const toggle = () => {
    const next = !open;
    setOpen(next);
    turn.set(withTiming(next ? 1 : 0, { duration: DURATION.indicator, easing: EASE_IN_OUT }));
  };

  return (
    <View style={styles.group} testID={testID}>
      <PressableScale
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        testID={testID ? `${testID}-toggle` : undefined}
        style={[styles.row, open && styles.divider]}
        pressedStyle={styles.pressed}
        scaleTo={0.985}
      >
        <ChatText variant="bodySmall" style={styles.rowText}>
          {title}
        </ChatText>
        <Animated.View style={chevronStyle}>
          <ChevronDown size={18} color={colors.textSecondary} strokeWidth={2} />
        </Animated.View>
      </PressableScale>
      {open ? (
        <Appear duration={DURATION.crossfade} distance={4}>
          {children}
        </Appear>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// FAQ — questions in one group, each opens in place
// ---------------------------------------------------------------------------

export interface FaqItem {
  question: string;
  answer: string;
}

function FaqRow({ item, testID }: { item: FaqItem; testID?: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);
  const turn = useSharedValue(0);
  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));

  const toggle = () => {
    const next = !open;
    setOpen(next);
    turn.set(withTiming(next ? 1 : 0, { duration: DURATION.indicator, easing: EASE_IN_OUT }));
  };

  return (
    <View style={styles.faqItem} testID={testID}>
      <PressableScale
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={item.question}
        testID={testID ? `${testID}-toggle` : undefined}
        style={styles.faqTrigger}
        pressedStyle={styles.faqPressed}
        scaleTo={1}
      >
        <ChatText variant="titleSmall" style={styles.rowText}>
          {item.question}
        </ChatText>
        <Animated.View style={chevronStyle}>
          <ChevronDown size={18} color={colors.textSecondary} strokeWidth={2} />
        </Animated.View>
      </PressableScale>
      {open ? (
        <Appear duration={DURATION.crossfade} distance={4} style={styles.faqAnswer}>
          <ChatText variant="body" color="textSecondary">
            {item.answer}
          </ChatText>
        </Appear>
      ) : null}
    </View>
  );
}

/**
 * A plain accordion: no card, just questions separated by hairlines. Tapping one
 * reveals its answer underneath. Several can be open at once.
 */
export function FaqList({ items, testID }: { items: FaqItem[]; testID?: string }) {
  return (
    <View testID={testID}>
      {items.map((item, index) => (
        <FaqRow key={item.question} item={item} testID={testID ? `${testID}-${index}` : undefined} />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Status block — the one thing a screen is about
// ---------------------------------------------------------------------------

export interface StatusBlockProps {
  tone: Tone;
  icon: LucideIcon;
  /** Short label above the headline, e.g. the stage name. */
  eyebrow?: ReactNode;
  headline: string;
  /** A key figure (an amount) shown right under the headline, before the explanation. */
  figure?: ReactNode;
  body?: string;
  /** Extra line (reason card, expiry) under the body. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Leads the screen with a sentence, not a form: an icon in its tone, a headline
 * that says what is happening, and one supporting line.
 */
export function StatusBlock({ tone, icon: Icon, eyebrow, headline, figure, body, children, style, testID }: StatusBlockProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, tone);
  return (
    // Not grouped as one accessible element: it can hold buttons, which must stay reachable.
    <View style={[styles.status, style]} testID={testID}>
      <View style={styles.statusTop}>
        <View style={[styles.statusIcon, { backgroundColor: container }]}>
          <Icon size={20} color={foreground} strokeWidth={2} />
        </View>
        {eyebrow}
      </View>
      <ChatText style={styles.headline} accessibilityRole="header">
        {headline}
      </ChatText>
      {figure}
      {body ? (
        <ChatText variant="body" color="textSecondary">
          {body}
        </ChatText>
      ) : null}
      {children}
    </View>
  );
}

/** Large money figure with tabular digits. */
export function Amount({ value, size = 'lg', color }: { value: string; size?: 'md' | 'lg'; color?: string }) {
  const styles = useThemedStyles(createStyles);
  return <ChatText style={[size === 'lg' ? styles.amountLg : styles.amountMd, color ? { color } : null]}>{value}</ChatText>;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    groupWrap: { gap: theme.spacing.md },
    groupTitle: { paddingHorizontal: theme.spacing.xs },
    groupFooter: { paddingHorizontal: theme.spacing.xs },
    group: {
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      minHeight: 52,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      backgroundColor: theme.colors.surface,
    },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outline },
    pressed: { backgroundColor: theme.colors.surfaceContainer },
    rowIcon: {
      width: 32,
      height: 32,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowText: { flex: 1, gap: 1 },
    faqItem: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outline },
    faqTrigger: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, minHeight: 52, paddingVertical: theme.spacing.lg },
    faqPressed: { opacity: 0.6 },
    faqAnswer: { paddingBottom: theme.spacing.lg, paddingRight: theme.spacing.xxl },
    value: { fontVariant: ['tabular-nums'], textAlign: 'right' },
    status: {
      gap: theme.spacing.md,
      padding: theme.spacing.xl,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.outline,
    },
    statusTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md },
    statusIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    headline: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 22,
      lineHeight: 28,
      letterSpacing: -0.3,
      color: theme.colors.textPrimary,
    },
    amountLg: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 36,
      lineHeight: 42,
      letterSpacing: -0.8,
      fontVariant: ['tabular-nums'],
      color: theme.colors.textPrimary,
    },
    amountMd: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 22,
      lineHeight: 28,
      letterSpacing: -0.3,
      fontVariant: ['tabular-nums'],
      color: theme.colors.textPrimary,
    },
  });
