import { ShieldCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export const DEAL_SAFELY_TEXT =
  'Please communicate respectfully and confirm all details before making a deal. ' +
  'The customer and seller are solely responsible for their transactions.';

export interface DealSafelyNoticeProps {
  /** Opens the full safety guidance. Without it the "Read more" link is left out. */
  onReadMore?: () => void;
}

/**
 * The safety reminder shown at the start of every conversation. It is fixed
 * copy with no dismiss control: a chat can't begin without it on screen.
 */
export function DealSafelyNotice({ onReadMore }: DealSafelyNoticeProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.card} accessibilityRole="summary" testID="deal-safely-notice">
      <View style={styles.heading}>
        <ShieldCheck size={20} color={colors.accentSuccess} strokeWidth={2} />
        <ChatText variant="title">Deal Safely</ChatText>
      </View>
      <ChatText variant="bodySmall" color="textSecondary" style={styles.body}>
        {DEAL_SAFELY_TEXT}
        {onReadMore ? (
          <ChatText variant="bodySmall" color="textPrimary" onPress={onReadMore} accessibilityRole="link">
            {' '}
            Read more.
          </ChatText>
        ) : null}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      alignSelf: 'stretch',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surfaceContainer,
    },
    heading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    body: { textAlign: 'center' },
  });
