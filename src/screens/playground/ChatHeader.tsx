import { BellOff, Phone, Search, Users, Video } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChatText, MessageAvatar, useTheme, useThemedStyles, type Participant, type Theme } from '../..';
import { triggerHaptic } from '../../utils/haptics';

export interface ChatHeaderProps {
  participant: Participant;
  subtitle: string;
  isGroup?: boolean;
  groupMemberCount?: number;
  /** Notifications for this chat are muted. */
  muted?: boolean;
  /** The other person is blocked: the subtitle is no longer a live presence, so it drops the green. */
  blocked?: boolean;
  onPressProfile?: () => void;
  onSearch?: () => void;
  onVoiceCall: () => void;
  onVideoCall: () => void;
}

export function ChatHeader({
  participant,
  subtitle,
  isGroup = false,
  groupMemberCount,
  muted = false,
  blocked = false,
  onPressProfile,
  onSearch,
  onVoiceCall,
  onVideoCall,
}: ChatHeaderProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const displaySubtitle = isGroup && groupMemberCount ? `${groupMemberCount} members` : subtitle;

  return (
    <View style={styles.header}>
      <Pressable
        onPress={
          onPressProfile
            ? () => {
                triggerHaptic('selection');
                onPressProfile();
              }
            : undefined
        }
        disabled={!onPressProfile}
        style={({ pressed }) => [styles.profilePressable, pressed && styles.profilePressed]}
        accessibilityRole="button"
        accessibilityLabel={`View ${participant.name} profile`}
      >
        {isGroup ? (
          <View style={styles.groupAvatar}>
            <Users size={20} color={colors.accentPrimary} strokeWidth={2} />
          </View>
        ) : (
          <MessageAvatar name={participant.name} uri={participant.avatarUri} size={36} />
        )}
        <View style={styles.text}>
          <View style={styles.nameRow}>
            <ChatText variant="title" numberOfLines={1} accessibilityRole="header" style={styles.name}>
              {participant.name}
            </ChatText>
            {muted ? (
              <BellOff size={14} color={colors.textSecondary} strokeWidth={2} accessibilityLabel="Notifications muted" />
            ) : null}
          </View>
          <ChatText variant="bodyXSmall" color={blocked ? 'textSecondary' : 'accentSuccess'} numberOfLines={1}>
            {displaySubtitle}
          </ChatText>
        </View>
      </Pressable>

      {onSearch ? (
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            onSearch();
          }}
          accessibilityRole="button"
          accessibilityLabel="Search in conversation"
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Search size={20} color={colors.textPrimary} strokeWidth={1.75} />
        </Pressable>
      ) : null}
      <Pressable
        onPress={onVideoCall}
        accessibilityRole="button"
        accessibilityLabel="Start video call"
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      >
        <Video size={22} color={colors.textPrimary} strokeWidth={1.75} />
      </Pressable>
      <Pressable
        onPress={onVoiceCall}
        accessibilityRole="button"
        accessibilityLabel="Start voice call"
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      >
        <Phone size={20} color={colors.textPrimary} strokeWidth={1.75} />
      </Pressable>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingStart: theme.spacing.xl,
      paddingEnd: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    profilePressable: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingVertical: 2,
    },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    name: { flexShrink: 1 },
    profilePressed: {
      opacity: 0.75,
    },
    groupAvatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.colors.accentPrimaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: { flex: 1 },
    iconButton: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.pill,
    },
    pressed: { backgroundColor: theme.colors.surfaceContainer },
  });
