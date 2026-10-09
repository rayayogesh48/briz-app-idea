import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ConversationSummary } from '../../../types/conversations';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';

export interface ActiveNowStripProps {
  /** Conversations whose other party is online. */
  conversations: readonly ConversationSummary[];
  onPress?: (conversation: ConversationSummary) => void;
}

const AVATAR_SIZE = 56;

/** Horizontal row of people who are online now, for jumping straight into a chat. Renders nothing when empty. */
export function ActiveNowStrip({ conversations, onPress }: ActiveNowStripProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  if (conversations.length === 0) return null;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.content}>
      {conversations.map((conversation) => {
        const { participant } = conversation;
        const firstName = participant.name.split(' ')[0] ?? participant.name;
        return (
          <Pressable
            key={conversation.id}
            onPress={onPress ? () => onPress(conversation) : undefined}
            disabled={!onPress}
            accessibilityRole="button"
            accessibilityLabel={`${participant.name}, online. Open chat`}
            testID={`active-now-${conversation.id}`}
            style={({ pressed }) => [styles.person, pressed && styles.pressed]}
          >
            <MessageAvatar
              name={participant.name}
              uri={participant.avatarUri}
              size={AVATAR_SIZE}
              online
              ringColor={colors.surfaceDim}
            />
            <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1} style={styles.name}>
              {firstName}
            </ChatText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: { paddingHorizontal: theme.spacing.xl, gap: theme.spacing.xl },
    person: { width: AVATAR_SIZE + theme.spacing.md, alignItems: 'center', gap: theme.spacing.xs },
    name: { maxWidth: '100%', textAlign: 'center' },
    pressed: { opacity: 0.6 },
  });
