import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatText } from '../chat/primitives/ChatText';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';

/** Height of the Figma `Input / Text Field` and the gap between a field and its supporting text. */
const FIELD_HEIGHT = 56;
const BUTTON_HEIGHT = 48;

/** Full-height page on `surfaceDim`, padded for the device's safe areas. */
export function OnboardingScreen({ children, testID }: { children: ReactNode; testID?: string }) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]} testID={testID}>
      {children}
    </View>
  );
}

/** The 56pt title bar with a back arrow. `title` is only set where the design shows one. */
export function TitleBar({
  onBack,
  title,
  icon,
  surface = false,
  compact = false,
  bordered = false,
}: {
  onBack: () => void;
  title?: string;
  icon: ImageSource;
  /** White bar, used on the legal review screen. */
  surface?: boolean;
  /** Login screen variant: the arrow sits in a 48pt icon button 4pt from the edge. */
  compact?: boolean;
  /** Hairline under the bar, as on Edit Store Details. */
  bordered?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.titleBar, compact && styles.titleBarCompact, surface && styles.surface, bordered && styles.titleBarBordered]}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={12}
        testID="onboarding-back"
        style={({ pressed }) => [compact ? styles.iconButton : styles.backIcon, pressed && styles.pressed]}
      >
        <Image source={icon} style={styles.icon24} />
      </Pressable>
      {title ? (
        <ChatText style={styles.barTitle} numberOfLines={1} accessibilityRole="header">
          {title}
        </ChatText>
      ) : null}
    </View>
  );
}

/** Page headline and supporting copy. */
export function Header({
  title,
  subtitle,
  size = 'large',
  centered = false,
}: {
  title: string;
  subtitle?: ReactNode;
  size?: 'large' | 'medium';
  centered?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.header}>
      <ChatText
        style={[size === 'large' ? styles.headlineLarge : styles.headlineMedium, centered && styles.centered]}
        accessibilityRole="header"
      >
        {title}
      </ChatText>
      {subtitle ? (
        <ChatText style={[styles.bodyMedium, centered && styles.centered]} color="textSecondary">
          {subtitle}
        </ChatText>
      ) : null}
    </View>
  );
}

/** Figma `Button / Button Types`: filled primary, or the greyed disabled state. */
export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      testID={testID}
      style={({ pressed }) => [styles.button, disabled ? styles.buttonDisabled : styles.buttonPrimary, pressed && styles.pressed]}
    >
      <ChatText variant="title" style={disabled ? styles.buttonDisabledText : styles.buttonPrimaryText}>
        {label}
      </ChatText>
    </Pressable>
  );
}

/** Outlined "Continue with …" button. */
export function OutlineButton({ label, icon, onPress, testID }: { label: string; icon: ReactNode; onPress: () => void; testID?: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      testID={testID}
      style={({ pressed }) => [styles.button, styles.buttonOutline, pressed && styles.pressed]}
    >
      {icon}
      <ChatText variant="title">{label}</ChatText>
    </Pressable>
  );
}

/**
 * Figma `Input / Text Field` as an editable input. Focus draws the primary border and tint,
 * as in the login and OTP designs.
 */
export function TextField({
  focused,
  style,
  ...rest
}: TextInputProps & { focused?: boolean }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.field, focused && styles.fieldFocused]}>
      <TextInput
        placeholderTextColor={theme.colors.textSecondary}
        selectionColor={theme.colors.accentPrimary}
        style={[styles.fieldInput, style]}
        {...rest}
      />
    </View>
  );
}

/** Figma `Input / Text Field` used as a picker: a label or value, and an optional trailing icon. */
export function SelectField({
  label,
  value,
  trailing,
  supportingText,
  onPress,
  compact = false,
  testID,
}: {
  label: string;
  value?: string;
  trailing?: ImageSource;
  /** Country-code variant: 12pt start padding and no truncation. */
  compact?: boolean;
  supportingText?: string;
  onPress?: () => void;
  testID?: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.fieldGroup}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}: ${value}` : label}
        testID={testID}
        style={({ pressed }) => [styles.field, styles.fieldRow, compact && styles.fieldRowCompact, pressed && styles.pressed]}
      >
        <ChatText style={[styles.bodyMedium, styles.flex]} color={value ? 'textPrimary' : 'textSecondary'} numberOfLines={1}>
          {value ?? label}
        </ChatText>
        {trailing ? (
          <View style={[styles.trailing, compact && styles.trailingCompact]}>
            <Image source={trailing} style={styles.icon24} />
          </View>
        ) : null}
      </Pressable>
      {supportingText ? (
        <ChatText variant="bodySmall" color="textSecondary" style={styles.supporting}>
          {supportingText}
        </ChatText>
      ) : null}
    </View>
  );
}

/** Figma `Checkbox`: 20pt box in a 24pt slot. */
export function Checkbox({ checked, icon }: { checked: boolean; icon: ImageSource }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.checkboxSlot}>
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked ? <Image source={icon} style={styles.checkIcon} /> : null}
      </View>
    </View>
  );
}

/** Bottom action area: pinned under the content, as in the designs. */
export function BottomBar({ children, bordered = false }: { children: ReactNode; bordered?: boolean }) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.bottomBar, bordered && styles.bottomBarBordered]}>{children}</View>;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.surfaceDim },
    surface: { backgroundColor: theme.colors.surface },
    flex: { flex: 1 },
    centered: { textAlign: 'center' },
    pressed: { opacity: 0.7 },
    icon24: { width: 24, height: 24 },

    titleBar: {
      height: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
    },
    titleBarCompact: { paddingStart: theme.spacing.xs },
    titleBarBordered: { borderBottomWidth: theme.layout.borderWidth, borderBottomColor: theme.colors.outline },
    iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    backIcon: { width: 24, height: 24 },
    // Figma `headline/Small`.
    barTitle: { flex: 1, fontFamily: theme.typography.title.fontFamily, fontSize: 18, lineHeight: 28, color: theme.colors.textPrimary },

    header: { gap: theme.spacing.md },
    // Figma `headline/Large` (28/36) and `headline/Medium` (24/32); the chat type scale tops out at 24/30.
    headlineLarge: { fontFamily: theme.typography.labelLarge.fontFamily, fontSize: 28, lineHeight: 36, letterSpacing: -0.2, color: theme.colors.textPrimary },
    headlineMedium: { ...theme.typography.display, lineHeight: 32, letterSpacing: -0.2, color: theme.colors.textPrimary },
    // Figma `body/Medium`: 16/24 medium.
    bodyMedium: { fontFamily: theme.typography.bodySmall.fontFamily, fontSize: 16, lineHeight: 24 },

    button: {
      height: BUTTON_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.lg,
    },
    buttonPrimary: { backgroundColor: theme.colors.accentPrimary },
    buttonPrimaryText: { color: theme.colors.textOnAccent },
    buttonDisabled: { backgroundColor: theme.colors.surfaceOverlay },
    buttonDisabledText: { color: theme.colors.surfaceOverlay },
    buttonOutline: { borderWidth: theme.layout.borderWidth, borderColor: theme.colors.outline },

    fieldGroup: { gap: theme.spacing.xs },
    field: {
      height: FIELD_HEIGHT,
      justifyContent: 'center',
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
      borderWidth: 1.5,
      borderColor: 'transparent',
    },
    fieldRow: { flexDirection: 'row', alignItems: 'center', paddingStart: theme.spacing.xl - 1.5 },
    fieldRowCompact: { paddingStart: theme.spacing.lg - 1.5 },
    fieldFocused: { borderColor: theme.colors.accentPrimary, backgroundColor: theme.colors.accentPrimaryContainer },
    fieldInput: {
      height: FIELD_HEIGHT - 3,
      paddingHorizontal: theme.spacing.xl - 1.5,
      fontFamily: theme.typography.bodySmall.fontFamily,
      fontSize: 16,
      color: theme.colors.textPrimary,
      // Web draws its own focus ring; the field's border is the focus indicator here.
      outlineStyle: 'none',
    } as never,
    trailing: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    // The emoji flag renders wider than in Figma, so the country code gives its trailing slot some room.
    trailingCompact: { width: 36 },
    supporting: { paddingHorizontal: theme.spacing.xl },

    checkboxSlot: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 5,
      borderWidth: 1.25,
      borderColor: theme.colors.outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxChecked: { backgroundColor: theme.colors.accentPrimary, borderColor: theme.colors.accentPrimary },
    checkIcon: { width: 15, height: 15 },

    bottomBar: { gap: theme.spacing.lg, paddingTop: theme.spacing.xl, paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.xxl },
    bottomBarBordered: { borderTopWidth: theme.layout.borderWidth, borderTopColor: theme.colors.outline, backgroundColor: theme.colors.surfaceDim },
  });
