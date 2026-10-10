import { BadgeCheck } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { UserProfile } from '../../../types/profile';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';
import { DealSafelyNotice } from './DealSafelyNotice';

export interface ConversationIntroProps {
  /** The other person in the chat. */
  user: UserProfile;
  onViewProfile?: () => void;
  onReadSafety?: () => void;
}

const ROLE_LABEL = { seller: 'Seller', customer: 'Customer' } as const;

/**
 * The very top of a conversation: who you are talking to, then the Deal Safely
 * reminder. The reminder is part of the intro, not an option, so every chat
 * opens with it.
 */
export function ConversationIntro({ user, onViewProfile, onReadSafety }: ConversationIntroProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { participant } = user;
  const facts = [ROLE_LABEL[user.role], user.location, user.memberSince ? `Joined ${user.memberSince}` : undefined];

  return (
    <View style={styles.intro} testID="conversation-intro">
      <MessageAvatar name={participant.name} uri={participant.avatarUri} size={72} />
      <View style={styles.identity}>
        <View style={styles.nameRow}>
          <ChatText variant="titleLarge" numberOfLines={1} style={styles.name} accessibilityRole="header">
            {participant.name}
          </ChatText>
          {user.verified ? (
            <BadgeCheck size={18} color={colors.accentPrimary} strokeWidth={2} accessibilityLabel="Verified" />
          ) : null}
        </View>
        <ChatText variant="bodySmall" color="textSecondary" style={styles.centered}>
          {facts.filter(Boolean).join(' · ')}
        </ChatText>
      </View>
      {onViewProfile ? (
        <Pressable
          onPress={onViewProfile}
          accessibilityRole="button"
          hitSlop={8}
          style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}
        >
          <ChatText variant="labelMedium">View profile</ChatText>
        </Pressable>
      ) : null}
      <DealSafelyNotice onReadMore={onReadSafety} />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    intro: {
      alignItems: 'center',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.xxl,
      paddingBottom: theme.spacing.xl,
    },
    identity: { alignItems: 'center', gap: theme.spacing.xxs },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    name: { flexShrink: 1 },
    centered: { textAlign: 'center' },
    profileButton: {
      minHeight: 32,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    pressed: { opacity: 0.6 },
  });
