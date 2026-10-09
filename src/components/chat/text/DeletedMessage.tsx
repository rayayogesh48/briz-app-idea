import { Ban } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';

export interface DeletedMessageProps {
  /** Replaces the default wording ("You deleted this message" / "This message was deleted"). */
  label?: string;
}

/**
 * Placeholder left behind when a message is deleted for everyone. The wording
 * follows the bubble's direction; an icon and italic text mark it as not being
 * the original content.
 */
export function DeletedMessage({ label }: DeletedMessageProps) {
  const { colors } = useTheme();
  const { direction } = useBubble();
  const styles = useThemedStyles(createStyles);
  const text = label ?? (direction === 'outgoing' ? 'You deleted this message' : 'This message was deleted');

  return (
    <View style={styles.row} accessible accessibilityLabel={text}>
      <Ban size={14} color={colors.textSecondary} strokeWidth={2} />
      <ChatText color="textSecondary" style={styles.text}>
        {text}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    text: { fontStyle: 'italic', flexShrink: 1 },
  });
