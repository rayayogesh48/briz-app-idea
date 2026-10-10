import { BellOff, ChevronRight, Image as ImageIcon, MapPin, Phone, Search, ShieldAlert, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Participant } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';

export interface ChatProfileSheetProps {
  visible: boolean;
  participant: Participant;
  subtitle?: string;
  phone?: string;
  address?: string;
  onSearchInChat?: () => void;
  onToggleMute?: () => void;
  onBlock?: () => void;
  onClose: () => void;
}

export function ChatProfileSheet({
  visible,
  participant,
  subtitle = 'Active now',
  phone = '+977 9841234567',
  address = 'New Road, Kathmandu',
  onSearchInChat,
  onToggleMute,
  onBlock,
  onClose,
}: ChatProfileSheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <ChatText variant="title">Contact Info</ChatText>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close contact info">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            <View style={styles.avatarSection}>
              <MessageAvatar name={participant.name} uri={participant.avatarUri} size={72} />
              <ChatText variant="titleLarge">{participant.name}</ChatText>
              <ChatText variant="bodySmall" color="accentSuccess">
                {subtitle}
              </ChatText>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Phone size={18} color={colors.textSecondary} strokeWidth={2} />
                <View style={styles.infoText}>
                  <ChatText variant="labelSmall" color="textSecondary">
                    Phone
                  </ChatText>
                  <ChatText variant="bodySmall">{phone}</ChatText>
                </View>
              </View>

              <View style={styles.infoRow}>
                <MapPin size={18} color={colors.textSecondary} strokeWidth={2} />
                <View style={styles.infoText}>
                  <ChatText variant="labelSmall" color="textSecondary">
                    Store Location
                  </ChatText>
                  <ChatText variant="bodySmall">{address}</ChatText>
                </View>
              </View>
            </View>

            <View style={styles.actionSection}>
              {onSearchInChat ? (
                <Pressable
                  onPress={() => {
                    triggerHaptic('selection');
                    onClose();
                    onSearchInChat();
                  }}
                  style={({ pressed }) => [styles.actionRow, pressed && styles.actionRowPressed]}
                >
                  <Search size={20} color={colors.textPrimary} strokeWidth={2} />
                  <ChatText variant="body" style={styles.actionText}>
                    Search in Chat
                  </ChatText>
                  <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
                </Pressable>
              ) : null}

              {onToggleMute ? (
                <Pressable
                  onPress={() => {
                    triggerHaptic('selection');
                    onToggleMute();
                  }}
                  style={({ pressed }) => [styles.actionRow, pressed && styles.actionRowPressed]}
                >
                  <BellOff size={20} color={colors.textPrimary} strokeWidth={2} />
                  <ChatText variant="body" style={styles.actionText}>
                    Mute Notifications
                  </ChatText>
                  <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
                </Pressable>
              ) : null}

              <View style={styles.actionRow}>
                <ImageIcon size={20} color={colors.textPrimary} strokeWidth={2} />
                <ChatText variant="body" style={styles.actionText}>
                  Media, Links & Docs (14)
                </ChatText>
                <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
              </View>

              {onBlock ? (
                <Pressable
                  onPress={() => {
                    triggerHaptic('selection');
                    onBlock();
                  }}
                  style={({ pressed }) => [styles.actionRow, styles.dangerRow, pressed && styles.actionRowPressed]}
                >
                  <ShieldAlert size={20} color={colors.accentDanger} strokeWidth={2} />
                  <ChatText variant="body" color="accentDanger" style={styles.actionText}>
                    Block Contact
                  </ChatText>
                </Pressable>
              ) : null}
            </View>
          </ScrollView>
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
      maxHeight: '85%',
      paddingTop: theme.spacing.xl,
      boxShadow: theme.shadows.lg,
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
    content: {
      maxHeight: 460,
    },
    contentContainer: {
      padding: theme.spacing.xl,
      gap: theme.spacing.xl,
    },
    avatarSection: {
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    infoCard: {
      backgroundColor: theme.colors.surfaceContainer,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.md,
      gap: theme.spacing.md,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    infoText: {
      flex: 1,
      gap: 2,
    },
    actionSection: {
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
      overflow: 'hidden',
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outline,
    },
    actionRowPressed: {
      backgroundColor: theme.colors.surfaceDim,
    },
    actionText: {
      flex: 1,
    },
    dangerRow: {
      borderBottomWidth: 0,
    },
  });
