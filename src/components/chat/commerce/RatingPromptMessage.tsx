import { CheckCircle2, Star } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { RatingPromptPayload } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';

export interface RatingPromptMessageProps {
  prompt?: RatingPromptPayload;
  payload?: RatingPromptPayload;
  onSubmit?: (rating: number, tags: string[], feedback?: string) => void;
  onSubmitRating?: (rating: number, tags: string[], feedback?: string) => void;
}

const DEFAULT_TAGS = ['Fast Pickup', 'Great Quality', 'Friendly Service', 'Accurate Items'];
const FEEDBACK_MAX_LENGTH = 500;

export function RatingPromptMessage({ prompt, payload, onSubmit, onSubmitRating }: RatingPromptMessageProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const data = (prompt ?? payload)!;
  const submitCallback = onSubmit ?? onSubmitRating;

  const [rating, setRating] = useState(data.rating ?? 0);
  const [selectedTags, setSelectedTags] = useState<string[]>(data.selectedTags ?? []);
  const [feedback, setFeedback] = useState(data.feedback ?? '');
  const [isSubmitted, setIsSubmitted] = useState(data.submitted ?? false);

  const tags = data.tags ?? DEFAULT_TAGS;

  const handleStarPress = (score: number) => {
    if (isSubmitted) return;
    triggerHaptic('impact');
    setRating(score);
  };

  const toggleTag = (tag: string) => {
    if (isSubmitted) return;
    triggerHaptic('selection');
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSubmit = () => {
    if (rating === 0) return;
    triggerHaptic('success');
    setIsSubmitted(true);
    submitCallback?.(rating, selectedTags, feedback.trim() || undefined);
  };

  if (isSubmitted) {
    return (
      <View style={styles.card}>
        <View style={styles.submittedHeader}>
          <CheckCircle2 size={24} color={colors.accentSuccess} strokeWidth={2} />
          <View style={styles.submittedText}>
            <ChatText variant="titleSmall">Thanks for your feedback!</ChatText>
            <ChatText variant="bodySmall" color="textSecondary">
              Rated {rating} of 5 stars for {data.storeName}
            </ChatText>
          </View>
        </View>

        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              size={20}
              color={star <= rating ? colors.accentWarning : colors.outline}
              fill={star <= rating ? colors.accentWarning : 'transparent'}
            />
          ))}
        </View>

        {selectedTags.length > 0 ? (
          <View style={styles.tagsRow}>
            {selectedTags.map((tag) => (
              <View key={tag} style={styles.submittedTag}>
                <ChatText variant="labelSmall" color="textPrimary">
                  {tag}
                </ChatText>
              </View>
            ))}
          </View>
        ) : null}

        {feedback.trim() ? (
          <ChatText variant="bodySmall" color="textSecondary">
            {feedback.trim()}
          </ChatText>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <ChatText variant="title">
          {data.title ?? `Rate your order with ${data.storeName}`}
        </ChatText>
        <ChatText variant="bodySmall" color="textSecondary">
          How was your pickup experience for Order #{data.orderId}?
        </ChatText>
      </View>

      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Pressable
            key={star}
            onPress={() => handleStarPress(star)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${star} stars`}
            style={({ pressed }) => [styles.starButton, pressed && styles.starPressed]}
          >
            <Star
              size={32}
              color={star <= rating ? colors.accentWarning : colors.outline}
              fill={star <= rating ? colors.accentWarning : 'transparent'}
              strokeWidth={1.5}
            />
          </Pressable>
        ))}
      </View>

      {rating > 0 ? (
        <View style={styles.tagsContainer}>
          <ChatText variant="labelSmall" color="textSecondary">
            What went well?
          </ChatText>
          <View style={styles.tagsRow}>
            {tags.map((tag) => {
              const selected = selectedTags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() => toggleTag(tag)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  style={[
                    styles.tagChip,
                    selected && { backgroundColor: colors.accentPrimaryContainer, borderColor: colors.accentPrimary },
                  ]}
                >
                  <ChatText
                    variant="labelSmall"
                    color={selected ? 'accentPrimary' : 'textSecondary'}
                  >
                    {tag}
                  </ChatText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {rating > 0 ? (
        <TextInput
          value={feedback}
          onChangeText={setFeedback}
          placeholder="Add a message (optional)"
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel="Feedback message"
          multiline
          maxLength={FEEDBACK_MAX_LENGTH}
          style={styles.feedbackInput}
        />
      ) : null}

      <MessageActionButton
        label="Submit Review"
        variant="primary"
        disabled={rating === 0}
        onPress={handleSubmit}
      />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      gap: theme.spacing.lg,
    },
    header: {
      gap: theme.spacing.xxs,
    },
    starsContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    starButton: {
      padding: theme.spacing.xs,
    },
    starPressed: {
      transform: [{ scale: 1.2 }],
    },
    tagsContainer: {
      gap: theme.spacing.xs,
    },
    tagsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
    },
    tagChip: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surfaceContainer,
    },
    feedbackInput: {
      minHeight: 72,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      color: theme.colors.textPrimary,
      textAlignVertical: 'top',
      ...theme.typography.bodySmall,
    },
    submittedHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    submittedText: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    starsRow: {
      flexDirection: 'row',
      gap: theme.spacing.xs,
    },
    submittedTag: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xxs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
  });
