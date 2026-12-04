import { Check, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type AnimatedProps,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ChatText } from '../chat/primitives/ChatText';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import { EASE_OUT, PressableScale, SPRING_RELEASE, SPRING_SETTLE, project, rubberband } from './motion';

/** Max content width, so screens stay phone-shaped on tablets and the web. */
export const CONTENT_MAX_WIDTH = 560;

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';

export interface ButtonProps {
  label: string;
  /** Return a promise to get loading feedback; presses are ignored until it settles. */
  onPress?: () => void | Promise<void>;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  trailingIcon?: LucideIcon;
  disabled?: boolean;
  size?: 'md' | 'lg';
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

/** Referral CTA button, following `MessageActionButton`'s async + duplicate-press behaviour. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  trailingIcon: Trailing,
  disabled = false,
  size = 'lg',
  fullWidth = true,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { state, run } = useAsyncAction(onPress, { resetAfterMs: 600 });
  const busy = state === 'loading';

  const palette: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    // On the dark Refer & Earn surfaces the primary action is a light pill: highest contrast on the page.
    primary: isDark ? { bg: colors.textPrimary, fg: colors.background } : { bg: colors.accentPrimary, fg: colors.textOnAccent },
    success: { bg: colors.accentSuccess, fg: colors.textOnAccent },
    secondary: { bg: colors.accentPrimaryContainer, fg: colors.accentPrimary },
    outline: { bg: colors.surface, fg: colors.textPrimary, border: colors.outline },
    ghost: { bg: 'transparent', fg: colors.accentPrimary },
    danger: { bg: colors.accentDanger, fg: colors.textOnAccent },
  };
  const { bg, fg, border } = palette[variant];

  return (
    <PressableScale
      onPress={() => {
        triggerHaptic('selection');
        run();
      }}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || busy, busy }}
      testID={testID}
      containerStyle={fullWidth ? styles.stretch : styles.hug}
      style={[
        styles.button,
        size === 'lg' ? styles.buttonLg : styles.buttonMd,
        { backgroundColor: bg },
        border ? { borderWidth: 1, borderColor: border } : null,
        (disabled || busy) && styles.disabled,
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={fg} /> : Icon ? <Icon size={18} color={fg} strokeWidth={2} /> : null}
      <ChatText variant="titleSmall" numberOfLines={1} style={[styles.buttonLabel, { color: fg }]}>
        {label}
      </ChatText>
      {Trailing && !busy ? <Trailing size={18} color={fg} strokeWidth={2} /> : null}
    </PressableScale>
  );
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

export function Card({ children, style, tone, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: Tone; testID?: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const tint = tone ? getToneColors(colors, tone) : null;
  return (
    <View testID={testID} style={[styles.card, tint && { backgroundColor: tint.container, borderColor: 'transparent' }, style]}>
      {children}
    </View>
  );
}

export interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  subtitle?: string;
  /** Sits over a hero background: no fill, no divider. */
  transparent?: boolean;
  /** Color for the back icon / default controls when sitting over a dark or brand hero. */
  tintColor?: string;
  /** Optional animated style for the title container (e.g. fade-in on scroll). */
  titleStyle?: AnimatedProps<ViewProps>['style'];
}

export function ScreenHeader({ title, onBack, right, subtitle, transparent, tintColor, titleStyle }: ScreenHeaderProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const iconColor = tintColor ?? colors.textPrimary;
  return (
    <View style={[styles.header, transparent && styles.headerTransparent, { paddingTop: insets.top + 4 }]}>
      <View style={styles.headerInner}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            testID="referral-back"
            hitSlop={8}
            style={({ pressed }) => [styles.iconButton, pressed && (transparent ? styles.pressedOnHero : styles.pressedBg)]}
          >
            <ChevronLeft size={24} color={iconColor} strokeWidth={2} />
          </Pressable>
        ) : (
          <View style={styles.iconButtonSpacer} />
        )}
        <Animated.View style={[styles.headerTitle, titleStyle]}>
          <ChatText variant="titleLarge" numberOfLines={1} accessibilityRole="header" style={tintColor ? { color: tintColor } : undefined}>
            {title}
          </ChatText>
          {subtitle ? (
            <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
              {subtitle}
            </ChatText>
          ) : null}
        </Animated.View>
        <View style={styles.headerRight}>{right ?? <View style={styles.iconButtonSpacer} />}</View>
      </View>
    </View>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onPress,
  badge,
  color,
  onHero,
  testID,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  badge?: number;
  color?: string;
  onHero?: boolean;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} unread` : label}
      testID={testID}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, pressed && (onHero ? styles.pressedOnHero : styles.pressedBg)]}
    >
      <Icon size={22} color={color ?? colors.textPrimary} strokeWidth={1.75} />
      {badge ? (
        <View style={styles.badge}>
          <ChatText variant="labelSmall" color="textOnAccent" maxFontSizeMultiplier={1.25}>
            {badge}
          </ChatText>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Scrollable screen body with the page gutter and a phone-width cap. */
export function ScreenBody({
  children,
  footer,
  centered = false,
  testID,
}: {
  children: ReactNode;
  /** Sticky bottom area, e.g. a primary CTA. */
  footer?: ReactNode;
  /** Centre short content (end states) vertically in the space above the footer. */
  centered?: boolean;
  testID?: string;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.body, centered && styles.bodyCentered, { paddingBottom: (footer ? 16 : 32) + (footer ? 0 : insets.bottom) }]}
        keyboardShouldPersistTaps="handled"
        testID={testID}
      >
        <View style={styles.bodyInner}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.sectionTitle}>
      <ChatText variant="title" accessibilityRole="header">
        {title}
      </ChatText>
      {action ? (
        <Pressable onPress={action.onPress} accessibilityRole="button" hitSlop={10}>
          <ChatText variant="titleSmall" color="accentPrimary">
            {action.label}
          </ChatText>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Rows, notes, states
// ---------------------------------------------------------------------------

export function ListRow({
  icon: Icon,
  title,
  subtitle,
  onPress,
  trailing,
  testID,
  last,
}: {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  trailing?: ReactNode;
  testID?: string;
  last?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      testID={testID}
      style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && styles.pressedBg]}
    >
      {Icon ? (
        <View style={styles.rowIcon}>
          <Icon size={20} color={colors.textPrimary} strokeWidth={1.75} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <ChatText variant="bodySmall">{title}</ChatText>
        {subtitle ? (
          <ChatText variant="bodyXSmall" color="textSecondary">
            {subtitle}
          </ChatText>
        ) : null}
      </View>
      {trailing}
      {onPress ? <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} /> : null}
    </Pressable>
  );
}

const NOTE_ICONS: Record<Tone, LucideIcon> = {
  neutral: Info,
  primary: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
};

/** Inline info / warning / error card. The icon repeats the meaning of the text, never replaces it. */
export function Notice({
  tone = 'neutral',
  title,
  message,
  children,
  testID,
  icon,
}: {
  tone?: Tone;
  title?: string;
  message?: string;
  children?: ReactNode;
  testID?: string;
  icon?: LucideIcon;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, tone);
  const Icon = icon ?? NOTE_ICONS[tone];
  return (
    <View
      testID={testID}
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[styles.notice, { backgroundColor: tone === 'neutral' ? colors.surfaceDim : container }]}
    >
      <Icon size={18} color={tone === 'neutral' ? colors.textSecondary : foreground} strokeWidth={2} />
      <View style={styles.noticeText}>
        {title ? <ChatText variant="titleSmall">{title}</ChatText> : null}
        {message ? (
          <ChatText variant="bodyXSmall" color="textSecondary">
            {message}
          </ChatText>
        ) : null}
        {children}
      </View>
    </View>
  );
}

/** Empty / error / success block with an icon, headline, explanation and actions. */
export function StateBlock({
  icon: Icon,
  tone = 'primary',
  title,
  message,
  children,
  testID,
}: {
  icon: LucideIcon;
  tone?: Tone;
  title: string;
  message?: string;
  children?: ReactNode;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, tone);
  return (
    <View style={styles.stateBlock} testID={testID}>
      <View style={[styles.stateIcon, { backgroundColor: container }]}>
        <Icon size={28} color={foreground} strokeWidth={1.75} />
      </View>
      <ChatText variant="titleLarge" style={styles.center} accessibilityRole="header">
        {title}
      </ChatText>
      {message ? (
        <ChatText variant="body" color="textSecondary" style={styles.center}>
          {message}
        </ChatText>
      ) : null}
      {children ? <View style={styles.stateActions}>{children}</View> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Form controls
// ---------------------------------------------------------------------------

export interface FieldProps {
  label: string;
  labelRight?: ReactNode;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  keyboardType?: KeyboardTypeOptions;
  prefix?: string;
  maxLength?: number;
  testID?: string;
  autoComplete?: 'tel' | 'name' | 'off';
  onSubmitEditing?: () => void;
  /** Called when the input loses focus (e.g. to validate once the user is done). */
  onBlur?: () => void;
  autoCapitalize?: 'none' | 'words' | 'characters' | 'sentences';
}

export function Field({
  label,
  labelRight,
  value,
  onChangeText,
  placeholder,
  error,
  hint,
  optional,
  keyboardType,
  prefix,
  maxLength,
  testID,
  autoComplete,
  onSubmitEditing,
  onBlur,
  autoCapitalize,
}: FieldProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      {label || labelRight ? (
        <View style={styles.fieldLabelRow}>
          {label ? (
            <ChatText variant="bodyXSmall" color="textSecondary">
              {label}
              {optional ? ' (optional)' : ''}
            </ChatText>
          ) : (
            <View />
          )}
          {labelRight}
        </View>
      ) : null}
      <View
        style={[
          styles.input,
          focused && { borderColor: colors.accentPrimary },
          error ? { borderColor: colors.accentDanger } : null,
        ]}
      >
        {prefix ? (
          <View style={styles.prefix}>
            <ChatText variant="bodySmall">{prefix}</ChatText>
          </View>
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          keyboardType={keyboardType}
          inputMode={keyboardType === 'phone-pad' || keyboardType === 'number-pad' ? 'numeric' : undefined}
          maxLength={maxLength}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          onSubmitEditing={onSubmitEditing}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          testID={testID}
          style={styles.textInput}
        />
      </View>
      {error ? (
        <View style={styles.fieldError} accessibilityLiveRegion="polite">
          <CircleAlert size={14} color={colors.accentDanger} strokeWidth={2} />
          <ChatText variant="bodyXSmall" color="accentDanger" testID={testID ? `${testID}-error` : undefined}>
            {error}
          </ChatText>
        </View>
      ) : hint ? (
        <ChatText variant="bodyXSmall" color="textSecondary">
          {hint}
        </ChatText>
      ) : null}
    </View>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  error,
  testID,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  error?: string;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.field}>
      <Pressable
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        testID={testID}
        style={styles.checkboxRow}
      >
        <View
          style={[
            styles.checkbox,
            checked && { backgroundColor: colors.accentPrimary, borderColor: colors.accentPrimary },
            error && !checked ? { borderColor: colors.accentDanger } : null,
          ]}
        >
          {checked ? <Check size={14} color={colors.textOnAccent} strokeWidth={3} /> : null}
        </View>
        <ChatText variant="body" style={styles.flex}>
          {label}
        </ChatText>
      </Pressable>
      {error && !checked ? (
        <ChatText variant="bodyXSmall" color="accentDanger">
          {error}
        </ChatText>
      ) : null}
    </View>
  );
}

/** Horizontal filter chips with a selected state that doesn't depend on color. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  testIDPrefix,
}: {
  options: readonly { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
  testIDPrefix?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            testID={testIDPrefix ? `${testIDPrefix}-${option.id}` : undefined}
            style={[styles.chip, selected && { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary }]}
          >
            {selected ? <Check size={14} color={colors.background} strokeWidth={2.5} /> : null}
            <ChatText variant="bodyXSmall" style={{ color: selected ? colors.background : colors.textPrimary }}>
              {option.label}
              {option.count !== undefined ? ` · ${option.count}` : ''}
            </ChatText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Sheet + modal
// ---------------------------------------------------------------------------

const SHEET_TRAVEL = 480;

/**
 * Interruptible, gesture-driven bottom sheet:
 * - 1:1 drag tracking on the sheet handle/header with soft upward rubber-banding
 * - grabbing mid-animation continues from the live on-screen translateY
 * - linked scrim opacity tied to drag progress
 * - momentum-projected dismiss (projected endpoint + release velocity sign)
 * - symmetric slide-out on close button / scrim tap (faster than enter)
 */
export function Sheet({
  visible,
  title,
  onClose,
  children,
  testID,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  testID?: string;
}) {
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [sheetHeight, setSheetHeight] = useState(SHEET_TRAVEL);
  const translateY = useSharedValue(reduceMotion ? 0 : SHEET_TRAVEL);
  const backdrop = useSharedValue(0);
  const dragStartY = useSharedValue(0);
  const isClosing = useSharedValue(false);

  useEffect(() => {
    if (!visible) {
      isClosing.set(false);
      translateY.set(reduceMotion ? 0 : Math.max(SHEET_TRAVEL, sheetHeight));
      backdrop.set(0);
      return;
    }
    isClosing.set(false);
    const travel = Math.max(SHEET_TRAVEL, sheetHeight);
    backdrop.set(withTiming(1, { duration: 220, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
    if (reduceMotion) {
      translateY.set(0);
    } else {
      translateY.set(travel);
      translateY.set(withSpring(0, { ...SPRING_SETTLE, reduceMotion: ReduceMotion.System }));
    }
  }, [backdrop, isClosing, reduceMotion, sheetHeight, translateY, visible]);

  const dismiss = () => {
    triggerHaptic('selection');
    onClose();
  };

  const requestDismiss = () => {
    if (reduceMotion || process.env.NODE_ENV === 'test') {
      dismiss();
      return;
    }
    if (isClosing.get()) return;
    isClosing.set(true);
    const distance = Math.max(SHEET_TRAVEL, sheetHeight);
    backdrop.set(withTiming(0, { duration: 180, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
    translateY.set(
      withTiming(distance + 40, { duration: 200, easing: EASE_OUT, reduceMotion: ReduceMotion.System }, (finished) => {
        if (finished && isClosing.get()) scheduleOnRN(dismiss);
      }),
    );
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-10, 10])
    .onStart(() => {
      isClosing.set(false);
      dragStartY.set(translateY.get());
      backdrop.set(withTiming(1, { duration: 160, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
    })
    .onUpdate((event) => {
      const nextY = dragStartY.get() + event.translationY;
      if (nextY < 0) {
        translateY.set(-rubberband(-nextY, 240, 0.22));
      } else {
        translateY.set(nextY);
      }
    })
    .onEnd((event) => {
      const distance = Math.max(240, sheetHeight);
      const currentY = translateY.get();
      const projectedY = currentY + project(event.velocityY, 0.996);
      const shouldDismiss = (currentY > distance * 0.36 || projectedY > distance * 0.48) && event.velocityY >= -150;
      if (shouldDismiss) {
        isClosing.set(true);
        backdrop.set(withTiming(0, { duration: 180, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
        translateY.set(
          withTiming(distance + 40, { duration: 180, easing: EASE_OUT, reduceMotion: ReduceMotion.System }, (finished) => {
            if (finished && isClosing.get()) scheduleOnRN(dismiss);
          }),
        );
      } else {
        translateY.set(withSpring(0, { ...SPRING_RELEASE, velocity: event.velocityY, reduceMotion: ReduceMotion.System }));
      }
    });

  const scrimStyle = useAnimatedStyle(() => {
    const dragFade = interpolate(translateY.get(), [0, Math.max(240, sheetHeight)], [1, 0], Extrapolation.CLAMP);
    return { opacity: backdrop.get() * dragFade };
  });

  const sheetStyle = useAnimatedStyle(() => ({
    opacity: reduceMotion ? backdrop.get() : 1,
    transform: [{ translateY: reduceMotion ? 0 : translateY.get() }],
  }));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={requestDismiss} statusBarTranslucent>
      <View style={styles.sheetRoot}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={requestDismiss}
            accessibilityRole="button"
            accessibilityLabel="Dismiss sheet"
          />
        </Animated.View>
        <Animated.View
          onLayout={(event) => {
            const h = event.nativeEvent.layout.height;
            if (h > 0) setSheetHeight(h);
          }}
          style={[styles.sheet, isDark && styles.sheetDarkBorder, { paddingBottom: 16 + insets.bottom }, sheetStyle]}
          accessibilityViewIsModal
          testID={testID}
        >
          <GestureDetector gesture={pan}>
            <View>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <ChatText variant="titleLarge" accessibilityRole="header" style={styles.flex}>
                  {title}
                </ChatText>
                <PressableScale
                  onPress={requestDismiss}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  hitSlop={8}
                  scaleTo={0.94}
                  style={styles.iconButton}
                  pressedStyle={styles.pressedBg}
                >
                  <X size={20} color={colors.textSecondary} strokeWidth={2} />
                </PressableScale>
              </View>
            </View>
          </GestureDetector>
          <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Centred confirmation modal with arbitrary content (summary rows, inputs). */
export function ConfirmModal({
  visible,
  title,
  message,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive,
  confirmDisabled,
  onConfirm,
  onCancel,
  testID,
}: {
  visible: boolean;
  title: string;
  message?: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.modalRoot}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
        />
        <View style={styles.modal} accessibilityViewIsModal testID={testID}>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <ChatText variant="titleLarge" accessibilityRole="header">
              {title}
            </ChatText>
            {message ? (
              <ChatText variant="body" color="textSecondary">
                {message}
              </ChatText>
            ) : null}
            {children}
          </ScrollView>
          <View style={styles.modalActions}>
            <View style={styles.flex}>
              <Button label={cancelLabel} variant="outline" size="md" onPress={onCancel} testID="modal-cancel" />
            </View>
            <View style={styles.flex}>
              <Button
                label={confirmLabel}
                variant={destructive ? 'danger' : 'primary'}
                size="md"
                onPress={onConfirm}
                disabled={confirmDisabled}
                testID="modal-confirm"
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Label / value pair for summaries and detail cards. */
export function KeyValue({ label, value, emphasis, testID }: { label: string; value: string; emphasis?: boolean; testID?: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.kv}>
      <ChatText variant="bodySmall" color="textSecondary" style={styles.kvLabel}>
        {label}
      </ChatText>
      <ChatText variant={emphasis ? 'labelLarge' : 'bodySmall'} style={styles.kvValue} testID={testID}>
        {value}
      </ChatText>
    </View>
  );
}

export function Divider() {
  const styles = useThemedStyles(createStyles);
  return <View style={styles.divider} />;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { textAlign: 'center' },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      borderRadius: theme.radius.lg,
    },
    buttonLg: { minHeight: 48 },
    buttonMd: { minHeight: theme.layout.touchTarget },
    stretch: { alignSelf: 'stretch' },
    hug: { alignSelf: 'flex-start' },
    buttonLabel: { flexShrink: 1 },
    disabled: { opacity: 0.45 },
    pressedBg: { backgroundColor: theme.colors.surfaceContainer },
    pressedOnHero: { backgroundColor: 'rgba(255, 255, 255, 0.16)' },
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      padding: theme.spacing.xl,
      gap: theme.spacing.lg,
    },
    header: {
      backgroundColor: theme.colors.background,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outline,
    },
    headerTransparent: { backgroundColor: 'transparent', borderBottomWidth: 0 },
    headerInner: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      paddingHorizontal: theme.spacing.xs,
      gap: theme.spacing.xs,
      width: '100%',
      maxWidth: CONTENT_MAX_WIDTH + 2 * theme.spacing.xl,
      alignSelf: 'center',
    },
    headerTitle: { flex: 1, alignItems: 'center' },
    headerRight: { flexDirection: 'row', alignItems: 'center', minWidth: theme.layout.touchTarget, justifyContent: 'flex-end' },
    iconButton: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.pill,
    },
    iconButtonSpacer: { width: theme.layout.touchTarget, height: theme.layout.touchTarget },
    badge: {
      position: 'absolute',
      top: 6,
      right: 6,
      minWidth: 16,
      height: 16,
      paddingHorizontal: 4,
      borderRadius: 8,
      backgroundColor: theme.colors.accentDanger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.xl },
    bodyInner: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: theme.spacing.xl },
    bodyCentered: { flexGrow: 1, justifyContent: 'center' },
    footer: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
      backgroundColor: theme.colors.background,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outline,
    },
    footerInner: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: theme.spacing.md },
    sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -theme.spacing.xs },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      minHeight: 56,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outline },
    rowIcon: {
      width: 36,
      height: 36,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    notice: {
      flexDirection: 'row',
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      alignItems: 'flex-start',
    },
    noticeText: { flex: 1, gap: theme.spacing.xxs },
    stateBlock: { alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xxl, paddingHorizontal: theme.spacing.md },
    stateIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.xs },
    stateActions: { alignSelf: 'stretch', gap: theme.spacing.md, marginTop: theme.spacing.md },
    field: { gap: theme.spacing.sm },
    fieldLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    input: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 48,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    prefix: {
      alignSelf: 'stretch',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      backgroundColor: theme.colors.surfaceDim,
      borderRightWidth: 1,
      borderRightColor: theme.colors.outline,
    },
    textInput: {
      flex: 1,
      minHeight: 46,
      paddingHorizontal: theme.spacing.lg,
      ...theme.typography.bodyLarge,
      color: theme.colors.textPrimary,
    },
    fieldError: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.lg, minHeight: theme.layout.touchTarget, paddingVertical: theme.spacing.xs },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: theme.radius.sm,
      borderWidth: 2,
      borderColor: theme.colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    chips: { gap: theme.spacing.md, paddingVertical: theme.spacing.xxs },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      minHeight: 36,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    sheetRoot: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
    sheet: {
      width: '100%',
      maxWidth: CONTENT_MAX_WIDTH + 2 * theme.spacing.xl,
      maxHeight: '88%',
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      boxShadow: theme.shadows.lg,
    },
    sheetDarkBorder: {
      borderWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: 0,
      borderColor: theme.colors.outline,
    },
    sheetHandle: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.skeleton,
      marginTop: theme.spacing.md,
    },
    sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingLeft: theme.spacing.xl, paddingRight: theme.spacing.xs, paddingTop: theme.spacing.xs },
    sheetScroll: { flexGrow: 0 },
    sheetContent: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.xs, paddingBottom: theme.spacing.md, gap: theme.spacing.lg },
    modalRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xl },
    modal: {
      width: '100%',
      maxWidth: 440,
      maxHeight: '90%',
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      boxShadow: theme.shadows.lg,
      overflow: 'hidden',
    },
    modalContent: { padding: theme.spacing.xxl, gap: theme.spacing.lg },
    modalActions: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      padding: theme.spacing.xl,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outline,
    },
    kv: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.lg, alignItems: 'flex-start' },
    kvLabel: { flexShrink: 0, maxWidth: '50%' },
    kvValue: { flex: 1, textAlign: 'right' },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.outline },
  });
