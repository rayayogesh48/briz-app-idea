import { Pressable, StyleSheet, View } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { MessageDeliveryStatus as DeliveryStatusValue, MessageDirection } from '../../../types/messages';
import { formatTime } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';
import { DELIVERY_STATUS_LABELS, DeliveryStatus } from '../primitives/DeliveryStatus';
import { MessageTimestamp } from '../primitives/MessageTimestamp';

export interface MessageFooterProps {
  direction: MessageDirection;
  /** ISO 8601 timestamp. */
  createdAt: string;
  /** Shown for outgoing messages only. */
  deliveryStatus?: DeliveryStatusValue;
  edited?: boolean;
  formatTimestamp?: (iso: string) => string;
  /** Enables the retry affordance on failed messages. */
  onRetry?: () => void;
}

/** Metadata row under a bubble: timestamp, delivery status, and retry for failed sends. */
export function MessageFooter({
  direction,
  createdAt,
  deliveryStatus,
  edited,
  formatTimestamp = formatTime,
  onRetry,
}: MessageFooterProps) {
  const styles = useThemedStyles(createStyles);
  const status = direction === 'outgoing' ? deliveryStatus : undefined;
  const failed = status === 'failed';
  const label = [
    edited ? 'Edited' : null,
    formatTimestamp(createdAt),
    status ? DELIVERY_STATUS_LABELS[status] : null,
  ]
    .filter(Boolean)
    .join(', ');

  const content = (
    <>
      {failed ? (
        <ChatText variant="bodyXSmall" color="accentDanger">
          {onRetry ? 'Not sent · Tap to retry' : 'Not sent'}
        </ChatText>
      ) : (
        <MessageTimestamp value={createdAt} format={formatTimestamp} edited={edited} />
      )}
      {status ? <DeliveryStatus status={status} /> : null}
    </>
  );

  const rowStyle = [styles.row, direction === 'outgoing' && styles.end];

  if (failed && onRetry) {
    return (
      <Pressable
        onPress={onRetry}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={`${label}. Retry sending`}
        style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={rowStyle} accessible accessibilityLabel={label}>
      {content}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xxs,
      minHeight: 24,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
    },
    end: { justifyContent: 'flex-end' },
    pressed: { opacity: 0.6 },
  });
