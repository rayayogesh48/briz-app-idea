import { CircleCheck, Circle } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import type { PollPayload } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { ProgressBar } from '../primitives/ProgressBar';

export interface PollMessageProps {
  poll: PollPayload;
  /** Called with the chosen option id. Not called once the poll is closed. */
  onVote?: (optionId: string) => void;
}

/** Share of the vote for each option, as whole percentages. */
export function getPollPercentages(poll: Pick<PollPayload, 'options'>): Record<string, number> {
  const total = poll.options.reduce((sum, option) => sum + option.votes, 0);
  return Object.fromEntries(
    poll.options.map((option) => [option.id, total === 0 ? 0 : Math.round((option.votes / total) * 100)]),
  );
}

/**
 * Single-choice poll. Results appear once the user has voted or the poll is
 * closed; the selection is shown with an icon as well as color.
 */
export function PollMessage({ poll, onVote }: PollMessageProps) {
  const { colors } = useTheme();
  const { tone } = useBubble();
  const styles = useThemedStyles(createStyles);
  const accent = getToneColors(colors, tone).foreground;
  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes, 0);
  const percentages = getPollPercentages(poll);
  const showResults = poll.closed || poll.selectedOptionId !== undefined;
  const canVote = !poll.closed && onVote !== undefined;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ChatText variant="titleSmall">{poll.question}</ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {poll.closed ? 'Poll closed · Final results' : 'Select one option'}
        </ChatText>
      </View>

      <View style={styles.options} accessibilityRole="radiogroup">
        {poll.options.map((option) => {
          const selected = option.id === poll.selectedOptionId;
          const percent = percentages[option.id] ?? 0;
          const Indicator = selected ? CircleCheck : Circle;
          return (
            <Pressable
              key={option.id}
              disabled={!canVote}
              onPress={() => {
                triggerHaptic('selection');
                onVote?.(option.id);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled: !canVote }}
              accessibilityLabel={
                showResults ? `${option.label}, ${percent} percent, ${option.votes} votes` : option.label
              }
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
            >
              <View style={styles.optionRow}>
                <Indicator size={18} color={selected ? accent : colors.textSecondary} strokeWidth={2} />
                <ChatText variant={selected ? 'titleSmall' : 'bodySmall'} style={styles.optionLabel}>
                  {option.label}
                </ChatText>
                {showResults ? (
                  <ChatText variant="labelMedium" color="textSecondary" style={styles.tabular}>
                    {percent}%
                  </ChatText>
                ) : null}
              </View>
              {showResults ? (
                <ProgressBar progress={percent / 100} color={selected ? accent : colors.textSecondary} />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <ChatText variant="bodyXSmall" color="textSecondary">
        {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { gap: theme.spacing.lg },
    header: { gap: theme.spacing.xxs },
    options: { gap: theme.spacing.xs },
    option: { minHeight: theme.layout.touchTarget, justifyContent: 'center', gap: theme.spacing.sm },
    optionRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    optionLabel: { flex: 1 },
    tabular: { fontVariant: ['tabular-nums'] },
    pressed: { opacity: 0.6 },
  });
