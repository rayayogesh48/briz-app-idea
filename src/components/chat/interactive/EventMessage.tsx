import { Check, Clock, MapPin } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import type { EventPayload, RsvpResponse } from '../../../types/messages';
import { formatEventRange, getMonthAbbreviation } from '../../../utils/format';
import { triggerHaptic } from '../../../utils/haptics';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { StatusBadge } from '../primitives/StatusBadge';

export interface EventMessageProps {
  event: EventPayload;
  /** Called when the user picks an RSVP response. */
  onRsvp?: (response: RsvpResponse) => void;
}

const RSVP_OPTIONS: readonly { id: RsvpResponse; label: string }[] = [
  { id: 'going', label: 'Going' },
  { id: 'maybe', label: 'Maybe' },
  { id: 'declined', label: "Can't go" },
];

/** Event invitation with date tile, details and RSVP choices. */
export function EventMessage({ event, onRsvp }: EventMessageProps) {
  const { colors } = useTheme();
  const { tone } = useBubble();
  const styles = useThemedStyles(createStyles);
  const accent = getToneColors(colors, tone);
  const isOpen = event.status === 'scheduled';
  const day = new Date(event.startsAt).getDate();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.dateTile, { backgroundColor: accent.container }]} accessibilityElementsHidden>
          <ChatText variant="labelSmall" style={{ color: accent.foreground }} allowFontScaling={false}>
            {getMonthAbbreviation(event.startsAt).toUpperCase()}
          </ChatText>
          <ChatText variant="title" allowFontScaling={false}>
            {day}
          </ChatText>
        </View>
        <View style={styles.headerText}>
          <ChatText variant="titleSmall" numberOfLines={2}>
            {event.title}
          </ChatText>
          {event.status === 'cancelled' ? <StatusBadge label="Cancelled" tone="danger" size="sm" /> : null}
          {event.status === 'ended' ? <StatusBadge label="Ended" tone="neutral" size="sm" /> : null}
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detail}>
          <Clock size={16} color={colors.textSecondary} strokeWidth={2} />
          <ChatText variant="bodySmall" color="textSecondary" style={styles.detailText}>
            {formatEventRange(event.startsAt, event.endsAt)}
          </ChatText>
        </View>
        {event.location ? (
          <View style={styles.detail}>
            <MapPin size={16} color={colors.textSecondary} strokeWidth={2} />
            <ChatText variant="bodySmall" color="textSecondary" style={styles.detailText}>
              {event.location}
            </ChatText>
          </View>
        ) : null}
      </View>

      <View style={styles.rsvp} accessibilityRole="radiogroup" accessibilityLabel="RSVP">
        {RSVP_OPTIONS.map((option) => {
          const selected = event.rsvp === option.id;
          const disabled = !isOpen || !onRsvp;
          return (
            <Pressable
              key={option.id}
              disabled={disabled}
              onPress={() => {
                triggerHaptic('selection');
                onRsvp?.(option.id);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              accessibilityLabel={option.label}
              style={({ pressed }) => [
                styles.chip,
                { backgroundColor: selected ? accent.foreground : colors.surfaceOverlay },
                pressed && styles.pressed,
                disabled && !selected && styles.disabled,
              ]}
            >
              {selected ? <Check size={14} color={colors.textOnAccent} strokeWidth={3} /> : null}
              <ChatText
                variant="labelMedium"
                color={selected ? 'textOnAccent' : 'textPrimary'}
                numberOfLines={1}
              >
                {option.label}
              </ChatText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { gap: theme.spacing.lg },
    header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
    dateTile: {
      width: 48,
      height: 52,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerText: { flex: 1, gap: theme.spacing.xs },
    details: { gap: theme.spacing.sm },
    detail: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.xs },
    detailText: { flex: 1 },
    rsvp: { flexDirection: 'row', gap: theme.spacing.sm },
    chip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      minHeight: theme.layout.buttonHeight,
      paddingHorizontal: theme.spacing.xs,
      borderRadius: theme.radius.md,
    },
    pressed: { opacity: 0.75 },
    disabled: { opacity: 0.45 },
  });
