import { Hash } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Participant } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';

export type AutocompleteMode = 'mention' | 'hashtag' | null;

export interface ComposerAutocompleteProps {
  mode: AutocompleteMode;
  query: string;
  participants?: readonly Participant[];
  hashtags?: readonly string[];
  onSelectMention: (participant: Participant) => void;
  onSelectHashtag: (tag: string) => void;
}

export const DEFAULT_HASHTAGS = ['discount', 'briz', 'delivery', 'inStock', 'order', 'urgent'];

export function ComposerAutocomplete({
  mode,
  query,
  participants = [],
  hashtags = DEFAULT_HASHTAGS,
  onSelectMention,
  onSelectHashtag,
}: ComposerAutocompleteProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  if (!mode) return null;

  const needle = query.toLowerCase();

  if (mode === 'mention') {
    const matched = participants.filter((p) => p.name.toLowerCase().includes(needle));
    if (matched.length === 0) return null;

    return (
      <View style={styles.container}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {matched.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => {
                triggerHaptic('selection');
                onSelectMention(p);
              }}
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
            >
              <MessageAvatar name={p.name} uri={p.avatarUri} size={22} />
              <ChatText variant="labelMedium" color="textPrimary">
                @{p.name}
              </ChatText>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  }

  if (mode === 'hashtag') {
    const matched = hashtags.filter((tag) => tag.toLowerCase().includes(needle));
    if (matched.length === 0) return null;

    return (
      <View style={styles.container}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {matched.map((tag) => (
            <Pressable
              key={tag}
              onPress={() => {
                triggerHaptic('selection');
                onSelectHashtag(tag);
              }}
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
            >
              <Hash size={14} color={colors.accentPrimary} strokeWidth={2.5} />
              <ChatText variant="labelMedium" color="textPrimary">
                #{tag}
              </ChatText>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  }

  return null;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      backgroundColor: theme.colors.surface,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
    },
    scrollContent: {
      gap: theme.spacing.xs,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    pillPressed: {
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
  });

