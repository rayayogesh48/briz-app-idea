import { Check, PackageCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import type { OrderTimelinePayload, OrderTimelineStep } from '../../../types/messages';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import type { CommerceActionCallback } from './CommerceCardActions';
import { CommerceMessageCard } from './CommerceMessageCard';
import { isFinalOutcome, type OrderOutcomeLabels } from './orderOutcomes';
import { CommerceCardHeader } from './sections';

export interface OrderTimelineMessageProps {
  timeline: OrderTimelinePayload;
  /** Card title. Defaults to "Order #… Progress". */
  title?: string;
  outcomeLabels?: OrderOutcomeLabels;
  onAction?: CommerceActionCallback;
}

const MARKER = 20;

const STATE_LABELS: Record<OrderTimelineStep['state'], string> = {
  done: 'completed',
  current: 'in progress',
  upcoming: 'not started',
};

/** Order progress as a vertical stepper: completed stages are checked, the current one is ringed. */
export function OrderTimelineMessage({ timeline, title, outcomeLabels, onAction }: OrderTimelineMessageProps) {
  const { colors } = useTheme();
  const { tone } = useBubble();
  const styles = useThemedStyles(createStyles);
  const accent = getToneColors(colors, tone).foreground;
  const lastIndex = timeline.steps.length - 1;

  return (
    <CommerceMessageCard
      header={
        <CommerceCardHeader
          title={title ?? `Order #${timeline.orderId} Progress`}
          icon={PackageCheck}
          tone={isFinalOutcome(timeline.outcome) ? 'neutral' : undefined}
        />
      }
      outcome={timeline.outcome}
      outcomeLabels={outcomeLabels}
      actions={timeline.actions}
      onAction={onAction}
    >
      <View accessibilityRole="list">
        {timeline.steps.map((step, index) => {
          const isDone = step.state === 'done';
          const isCurrent = step.state === 'current';
          return (
            <View
              key={step.id}
              style={styles.step}
              accessible
              accessibilityLabel={`${step.label}, ${STATE_LABELS[step.state]}${step.time ? `, ${step.time}` : ''}`}
            >
              <View style={styles.rail}>
                <View
                  style={[
                    styles.marker,
                    isDone && { backgroundColor: accent, borderColor: accent },
                    isCurrent && { borderColor: accent },
                  ]}
                >
                  {isDone ? <Check size={12} color={colors.textOnAccent} strokeWidth={3} /> : null}
                  {isCurrent ? <View style={[styles.currentDot, { backgroundColor: accent }]} /> : null}
                </View>
                {index < lastIndex ? (
                  <View style={[styles.connector, isDone && { backgroundColor: accent }]} />
                ) : null}
              </View>
              <View style={[styles.text, index < lastIndex && styles.textSpaced]}>
                <ChatText
                  variant={isCurrent ? 'titleSmall' : 'bodySmall'}
                  color={step.state === 'upcoming' ? 'textSecondary' : 'textPrimary'}
                >
                  {step.label}
                </ChatText>
                {step.time ? (
                  <ChatText variant="bodyXSmall" color="textSecondary">
                    {step.time}
                  </ChatText>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </CommerceMessageCard>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    step: { flexDirection: 'row', gap: theme.spacing.lg },
    rail: { alignItems: 'center', width: MARKER },
    marker: {
      width: MARKER,
      height: MARKER,
      borderRadius: MARKER / 2,
      borderWidth: 2,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    currentDot: { width: 8, height: 8, borderRadius: 4 },
    connector: { flex: 1, width: 2, minHeight: theme.spacing.lg, backgroundColor: theme.colors.outline },
    text: { flex: 1, gap: theme.spacing.xxs },
    textSpaced: { paddingBottom: theme.spacing.xl },
  });
