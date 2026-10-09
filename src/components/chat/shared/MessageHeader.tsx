import { Forward } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';

export interface MessageHeaderProps {
  /** Sender name, shown in group conversations. */
  senderName?: string;
  /** Original author of a forwarded message. */
  forwardedFrom?: string;
}

/** Optional lines above message content: sender name and forwarded attribution. */
export function MessageHeader({ senderName, forwardedFrom }: MessageHeaderProps) {
  const { colors } = useTheme();
  const { tone } = useBubble();
  const styles = useThemedStyles(createStyles);
  if (!senderName && !forwardedFrom) return null;

  return (
    <View style={styles.container}>
      {senderName ? (
        <ChatText variant="labelMedium" numberOfLines={1} style={{ color: getToneColors(colors, tone).foreground }}>
          {senderName}
        </ChatText>
      ) : null}
      {forwardedFrom ? (
        <View style={styles.forwarded} accessible accessibilityLabel={`Forwarded from ${forwardedFrom}`}>
          <Forward size={14} color={colors.textSecondary} strokeWidth={2} />
          <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1} style={styles.forwardedText}>
            Forwarded from <ChatText variant="labelMedium" color="textSecondary">{forwardedFrom}</ChatText>
          </ChatText>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { gap: theme.spacing.xxs },
    forwarded: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    forwardedText: { flexShrink: 1 },
  });
