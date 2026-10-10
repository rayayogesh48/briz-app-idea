import { Check, CheckCheck, Clock, X } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ChatMessage } from '../../../types/messages';
import { formatTime12h } from '../../../utils/format';
import { getMessagePreview } from '../../../utils/messagePreview';
import { ChatText } from '../primitives/ChatText';

export interface MessageInfoSheetProps {
  visible: boolean;
  message: ChatMessage | undefined;
  onClose: () => void;
}

export function MessageInfoSheet({ visible, message, onClose }: MessageInfoSheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  if (!message) return null;

  const preview = getMessagePreview(message);
  const isOutgoing = message.direction === 'outgoing';
  const timeFormatted = formatTime12h(message.createdAt);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ChatText variant="title">Message Info</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Details & delivery receipts
              </ChatText>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close message info">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.previewBox}>
            <ChatText variant="labelSmall" color="textSecondary">
              Message Preview:
            </ChatText>
            <ChatText variant="body" numberOfLines={3} style={styles.previewText}>
              {preview}
            </ChatText>
          </View>

          <View style={styles.timeline}>
            {isOutgoing ? (
              <>
                <View style={styles.timelineRow}>
                  <View style={[styles.statusIcon, { backgroundColor: colors.accentPrimaryContainer }]}>
                    <CheckCheck size={18} color={colors.accentPrimary} strokeWidth={2.5} />
                  </View>
                  <View style={styles.statusInfo}>
                    <ChatText variant="titleSmall">Read</ChatText>
                    <ChatText variant="bodySmall" color="textSecondary">
                      {message.deliveryStatus === 'read' ? `Seen at ${timeFormatted}` : 'Not read yet'}
                    </ChatText>
                  </View>
                </View>

                <View style={styles.timelineRow}>
                  <View style={[styles.statusIcon, { backgroundColor: colors.surfaceContainer }]}>
                    <CheckCheck size={18} color={colors.textSecondary} strokeWidth={2} />
                  </View>
                  <View style={styles.statusInfo}>
                    <ChatText variant="titleSmall">Delivered</ChatText>
                    <ChatText variant="bodySmall" color="textSecondary">
                      {message.deliveryStatus === 'delivered' || message.deliveryStatus === 'read'
                        ? `Delivered at ${timeFormatted}`
                        : 'Pending delivery'}
                    </ChatText>
                  </View>
                </View>

                <View style={styles.timelineRow}>
                  <View style={[styles.statusIcon, { backgroundColor: colors.surfaceContainer }]}>
                    <Check size={18} color={colors.textSecondary} strokeWidth={2} />
                  </View>
                  <View style={styles.statusInfo}>
                    <ChatText variant="titleSmall">Sent</ChatText>
                    <ChatText variant="bodySmall" color="textSecondary">
                      Sent at {timeFormatted}
                    </ChatText>
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.timelineRow}>
                <View style={[styles.statusIcon, { backgroundColor: colors.surfaceContainer }]}>
                  <Clock size={18} color={colors.accentPrimary} strokeWidth={2} />
                </View>
                <View style={styles.statusInfo}>
                  <ChatText variant="titleSmall">Received</ChatText>
                  <ChatText variant="bodySmall" color="textSecondary">
                    Received at {timeFormatted}
                  </ChatText>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    scrim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.colors.scrim,
    },
    sheet: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      paddingTop: theme.spacing.xl,
      paddingBottom: theme.spacing.xxxl,
      boxShadow: theme.shadows.lg,
      gap: theme.spacing.lg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.md,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    headerText: {
      gap: theme.spacing.xxs,
    },
    previewBox: {
      marginHorizontal: theme.spacing.xl,
      padding: theme.spacing.md,
      backgroundColor: theme.colors.surfaceContainer,
      borderRadius: theme.radius.lg,
      gap: theme.spacing.xs,
    },
    previewText: {
      marginTop: 2,
    },
    timeline: {
      paddingHorizontal: theme.spacing.xl,
      gap: theme.spacing.md,
    },
    timelineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    statusIcon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statusInfo: {
      flex: 1,
      gap: 2,
    },
  });
