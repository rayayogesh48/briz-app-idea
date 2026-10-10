import { LogOut, UserPlus, Users, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { GroupDetails } from '../../../types/conversations';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';
import { StatusBadge } from '../primitives/StatusBadge';

export interface GroupInfoSheetProps {
  visible: boolean;
  group: GroupDetails;
  onAddMember?: () => void;
  onLeaveGroup?: () => void;
  onClose: () => void;
}

export function GroupInfoSheet({
  visible,
  group,
  onAddMember,
  onLeaveGroup,
  onClose,
}: GroupInfoSheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <ChatText variant="title">Group Info</ChatText>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close group info">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            <View style={styles.avatarSection}>
              <View style={styles.groupAvatarWrapper}>
                <Users size={36} color={colors.accentPrimary} strokeWidth={2} />
              </View>
              <ChatText variant="titleLarge">{group.name}</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Group • {group.members.length} members
              </ChatText>
              {group.description ? (
                <ChatText variant="bodySmall" style={styles.description}>
                  {group.description}
                </ChatText>
              ) : null}
            </View>

            <View style={styles.membersSection}>
              <View style={styles.membersHeader}>
                <ChatText variant="titleSmall">Members ({group.members.length})</ChatText>
                {onAddMember ? (
                  <Pressable
                    onPress={() => {
                      triggerHaptic('selection');
                      onAddMember();
                    }}
                    style={styles.addMemberButton}
                  >
                    <UserPlus size={16} color={colors.accentPrimary} strokeWidth={2} />
                    <ChatText variant="labelMedium" color="accentPrimary">
                      Add
                    </ChatText>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.membersList}>
                {group.members.map(({ participant, role }) => (
                  <View key={participant.id} style={styles.memberRow}>
                    <MessageAvatar name={participant.name} uri={participant.avatarUri} size={40} />
                    <View style={styles.memberInfo}>
                      <ChatText variant="titleSmall" numberOfLines={1}>
                        {participant.name}
                      </ChatText>
                    </View>
                    {role === 'admin' ? (
                      <StatusBadge label="Admin" tone="primary" size="sm" />
                    ) : null}
                  </View>
                ))}
              </View>
            </View>

            {onLeaveGroup ? (
              <Pressable
                onPress={() => {
                  triggerHaptic('selection');
                  onLeaveGroup();
                }}
                style={({ pressed }) => [styles.leaveButton, pressed && styles.leaveButtonPressed]}
              >
                <LogOut size={18} color={colors.accentDanger} strokeWidth={2} />
                <ChatText variant="body" color="accentDanger">
                  Exit Group
                </ChatText>
              </Pressable>
            ) : null}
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
    groupAvatarWrapper: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: theme.colors.accentPrimaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    description: {
      textAlign: 'center',
      paddingHorizontal: theme.spacing.lg,
      color: theme.colors.textSecondary,
    },
    membersSection: {
      gap: theme.spacing.md,
    },
    membersHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    addMemberButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    membersList: {
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
      overflow: 'hidden',
    },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: theme.spacing.md,
      gap: theme.spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outline,
    },
    memberInfo: {
      flex: 1,
    },
    leaveButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.accentDangerContainer,
    },
    leaveButtonPressed: {
      opacity: 0.8,
    },
  });
