import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../../theme/theme';
import type { ReplyReference } from '../../../types/messages';
import { ChatText } from '../primitives/ChatText';

export interface ReplyPreviewProps {
  reply: ReplyReference;
  tone?: Tone;
  /** Called when the preview is tapped, e.g. to scroll to the original message. */
  onPress?: () => void;
  /** Renders a dismiss button; used above the composer. */
  onDismiss?: () => void;
}

/** Quoted summary of the message being replied to. */
export function ReplyPreview({ reply, tone = 'primary', onPress, onDismiss }: ReplyPreviewProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, tone);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`Reply to ${reply.senderName}: ${reply.preview}`}
      accessibilityHint={onPress ? 'Shows the original message' : undefined}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: container, borderStartColor: foreground },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.text}>
        <ChatText variant="labelMedium" numberOfLines={1} style={{ color: foreground }}>
          {reply.senderName}
        </ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
          {reply.preview}
        </ChatText>
      </View>
      {reply.thumbnailUri ? (
        <Image source={{ uri: reply.thumbnailUri }} style={styles.thumbnail} contentFit="cover" />
      ) : null}
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Cancel reply"
          style={styles.dismiss}
        >
          <X size={18} color={colors.textSecondary} strokeWidth={2} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      borderStartWidth: 2,
      borderRadius: theme.radius.md,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      minWidth: 140,
    },
    pressed: { opacity: 0.7 },
    text: { flex: 1, gap: theme.spacing.xxs },
    thumbnail: { width: 32, height: 32, borderRadius: theme.radius.xs },
    dismiss: { padding: theme.spacing.xs },
  });
