import { BadgeCheck, Landmark } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../chat/primitives/ChatText';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import type { PayoutMethodKind } from '../../utils/referralRules';
import { PAYOUT_METHODS, getMethodLabel } from './cards';

/**
 * The payout account as a plain card: method, masked number, holder.
 * Used for the saved account and as a live preview while adding one, so what
 * you see while typing is exactly what gets saved.
 */
export function PayoutCard({
  kind,
  bankName,
  number,
  holder,
  verified,
  preview,
  testID,
}: {
  kind: PayoutMethodKind;
  bankName?: string;
  /** Already masked (or a placeholder while typing). */
  number: string;
  holder: string;
  verified?: boolean;
  /** Draft state: dims empty parts and labels the card as a preview. */
  preview?: boolean;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const Icon = PAYOUT_METHODS.find((item) => item.kind === kind)?.icon ?? Landmark;
  const title = kind === 'bank' ? (bankName ?? 'Bank account') : getMethodLabel(kind);
  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.top}>
        <View style={styles.icon}>
          <Icon size={20} color={colors.accentPrimary} strokeWidth={1.75} />
        </View>
        {verified ? (
          <View style={[styles.pill, { backgroundColor: colors.accentSuccessContainer }]}>
            <BadgeCheck size={13} color={colors.accentSuccess} strokeWidth={2.25} />
            <ChatText variant="labelSmall" color="accentSuccess">
              Verified
            </ChatText>
          </View>
        ) : preview ? (
          <View style={styles.pill}>
            <ChatText variant="labelSmall" color="textSecondary">
              Preview
            </ChatText>
          </View>
        ) : null}
      </View>
      <ChatText style={styles.number} numberOfLines={1} adjustsFontSizeToFit>
        {number}
      </ChatText>
      <View style={styles.bottom}>
        <View style={styles.flex}>
          <ChatText variant="bodyXSmall" color="textSecondary">
            Account holder
          </ChatText>
          <ChatText variant="titleSmall" numberOfLines={1}>
            {holder}
          </ChatText>
        </View>
        <ChatText variant="labelMedium" color="textSecondary" numberOfLines={1}>
          {title}
        </ChatText>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: {
      padding: theme.spacing.xl,
      gap: theme.spacing.xl,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: theme.colors.surfaceContainer,
    },
    number: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 24,
      lineHeight: 30,
      letterSpacing: 1.5,
      fontVariant: ['tabular-nums'],
      color: theme.colors.textPrimary,
    },
    bottom: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.md },
  });
