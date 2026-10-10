import { ShieldAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { SafetyRiskId } from '../../../utils/safetyRisks';
import { ChatText } from '../primitives/ChatText';

/** What the message did, in the order the reasons are listed. */
export const SAFETY_RISK_TEXT: Record<SafetyRiskId, string> = {
  'phone-number': 'shares a phone number',
  'payment-link': 'has a payment link from outside Briz',
  'off-platform': 'asks to continue outside Briz',
};

export interface SafetyWarningProps {
  risks: readonly SafetyRiskId[];
  /** Adds a "Report" link. */
  onReport?: () => void;
}

function joinReasons(reasons: readonly string[]): string {
  if (reasons.length <= 1) return reasons[0] ?? '';
  return `${reasons.slice(0, -1).join(', ')} and ${reasons[reasons.length - 1]}`;
}

/** Caution shown under a message that matched a scam pattern. Renders nothing without risks. */
export function SafetyWarning({ risks, onReport }: SafetyWarningProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  if (risks.length === 0) return null;

  return (
    <View style={styles.warning} accessibilityRole="alert" testID="safety-warning">
      <ShieldAlert size={16} color={colors.accentWarning} strokeWidth={2} style={styles.icon} />
      <ChatText variant="bodyXSmall" color="textSecondary" style={styles.text}>
        <ChatText variant="labelMedium" style={{ color: colors.accentWarning }}>
          Be careful.{' '}
        </ChatText>
        This message {joinReasons(risks.map((risk) => SAFETY_RISK_TEXT[risk]))}. Keep chats and payments on Briz so
        we can help if something goes wrong.
        {onReport ? (
          <ChatText variant="labelMedium" color="textPrimary" onPress={onReport} accessibilityRole="link">
            {' '}
            Report
          </ChatText>
        ) : null}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    warning: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
      maxWidth: theme.layout.bubbleMaxWidth,
      marginTop: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.accentWarningContainer,
    },
    icon: { marginTop: 1 },
    text: { flex: 1 },
  });
