import { Phone, PhoneIncoming, PhoneMissed, PhoneOff, PhoneOutgoing, Video, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { CallEventPayload, MessageDirection } from '../../../types/messages';
import { formatDuration, formatTime } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';

export interface CallEventMessageProps {
  call: CallEventPayload;
  /** `outgoing` when the current user placed the call. */
  direction: MessageDirection;
  /** ISO 8601 time of the call. */
  createdAt: string;
  /** Shows a "Call back" affordance. */
  onCallBack?: () => void;
}

type CallIconKey = 'missed' | 'declined' | 'video' | 'incoming' | 'outgoing';

const CALL_ICONS: Record<CallIconKey, LucideIcon> = {
  missed: PhoneMissed,
  declined: PhoneOff,
  video: Video,
  incoming: PhoneIncoming,
  outgoing: PhoneOutgoing,
};

function getIconKey(call: CallEventPayload, direction: MessageDirection): CallIconKey {
  if (call.outcome === 'missed') return 'missed';
  if (call.outcome === 'declined') return 'declined';
  if (call.callType === 'video') return 'video';
  return direction;
}

function getTitle(call: CallEventPayload, direction: MessageDirection): string {
  const kind = call.callType === 'video' ? 'video call' : 'voice call';
  switch (call.outcome) {
    case 'missed':
      return `Missed ${kind}`;
    case 'declined':
      return `Declined ${kind}`;
    case 'completed':
      return `${direction === 'incoming' ? 'Incoming' : 'Outgoing'} ${kind}`;
  }
}

/** Centered call log entry. Not a bubble: it reads as a conversation event. */
export function CallEventMessage({ call, direction, createdAt, onCallBack }: CallEventMessageProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const unanswered = call.outcome !== 'completed';
  const iconColor = unanswered ? colors.accentDanger : colors.textSecondary;
  const Icon = CALL_ICONS[getIconKey(call, direction)];
  const title = getTitle(call, direction);
  const detail =
    call.outcome === 'completed' && call.durationSeconds !== undefined
      ? `${formatDuration(call.durationSeconds)} · ${formatTime(createdAt)}`
      : formatTime(createdAt);

  return (
    <View style={styles.row}>
      <View style={styles.pill} accessible accessibilityLabel={`${title}, ${detail}`}>
        <Icon size={16} color={iconColor} strokeWidth={2} />
        <ChatText variant="bodyXSmall" color={unanswered ? 'accentDanger' : 'textPrimary'}>
          {title}
        </ChatText>
        <ChatText variant="caption" color="textSecondary">
          {detail}
        </ChatText>
      </View>
      {onCallBack ? (
        <Pressable
          onPress={onCallBack}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Call back"
          style={({ pressed }) => [styles.callBack, pressed && styles.pressed]}
        >
          <Phone size={14} color={colors.accentPrimary} strokeWidth={2.25} />
          <ChatText variant="labelMedium" color="accentPrimary">
            Call back
          </ChatText>
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    pill: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    callBack: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
    },
    pressed: { opacity: 0.6 },
  });
