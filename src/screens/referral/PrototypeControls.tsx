import { FlaskConical } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';

/**
 * Dashed "Prototype only" card holding simulated events (the seller's
 * progress, Briz's review, the Briz team's payout). Not part of the product UI.
 */
export function PrototypeControls({ title = 'Prototype controls', hint, children }: { title?: string; hint?: string; children: ReactNode }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.box} testID="prototype-controls">
      <View style={styles.head}>
        <FlaskConical size={16} color={colors.textSecondary} strokeWidth={2} />
        <ChatText variant="labelMedium" color="textSecondary">
          {title} · Not part of the app
        </ChatText>
      </View>
      {hint ? (
        <ChatText variant="bodyXSmall" color="textSecondary">
          {hint}
        </ChatText>
      ) : null}
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

export function DemoAction({ label, onPress, testID, disabled }: { label: string; onPress: () => void; testID?: string; disabled?: boolean }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      testID={testID}
      style={({ pressed }) => [styles.action, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <ChatText variant="bodyXSmall">{label}</ChatText>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    box: {
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: theme.colors.skeleton,
    },
    head: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
    action: {
      minHeight: 36,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    disabled: { opacity: 0.4 },
    pressed: { opacity: 0.7 },
  });
