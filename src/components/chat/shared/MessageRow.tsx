import { Check } from 'lucide-react-native';
import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type {
  MessageDeliveryStatus,
  GroupPosition,
  MessageDirection,
  Participant,
  Reaction,
  ReplyReference,
} from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import type { AnchorRect } from '../../../utils/popoverLayout';
import { MessageAvatar } from '../primitives/MessageAvatar';
import { MessageBubble, type BubblePadding } from '../primitives/MessageBubble';
import { MessageFooter } from './MessageFooter';
import { MessageReactions } from './MessageReactions';
import { ReplyQuote } from './ReplyQuote';
import { SwipeToReply } from './SwipeToReply';

export interface MessageRowProps {
  direction: MessageDirection;
  groupPosition?: GroupPosition;
  /** ISO 8601 timestamp shown in the footer. */
  createdAt: string;
  deliveryStatus?: MessageDeliveryStatus;
  edited?: boolean;
  reactions?: readonly Reaction[];
  /** Message being replied to. Drawn as a quote above the bubble. */
  reply?: ReplyReference;
  /** Line above the quote, e.g. "You replied to Maya". Required for the quote to show. */
  replyCaption?: string;

  /** Bubble presentation. See `MessageBubble`. */
  bubbleVariant?: 'filled' | 'bare';
  padding?: BubblePadding;
  fullWidth?: boolean;

  /** Sender shown as an avatar beside incoming messages when `showAvatar` is set. */
  sender?: Participant;
  showAvatar?: boolean;
  /** Highlights the row, e.g. while it is selected in a multi-select mode. */
  selected?: boolean;
  /** Whether the conversation is in multi-select mode. */
  selectionMode?: boolean;
  onSelectToggle?: () => void;
  /** Hides the bubble in place while a popover draws its lifted copy, so it isn't shown twice. */
  lifted?: boolean;
  /** Shown directly under the bubble, e.g. a safety warning about its content. */
  notice?: ReactNode;
  /** Always show the footer. By default it appears on `single` and `last` messages. */
  showFooter?: boolean;
  formatTimestamp?: (iso: string) => string;

  /** Receives the bubble's window rectangle, for anchoring a popover to it. */
  onLongPress?: (anchor?: AnchorRect) => void;
  /** Called when the reply quote is tapped. */
  onReplyPress?: () => void;
  onSwipeReply?: () => void;
  onToggleReaction?: (emoji: string) => void;
  onShowReactionsDetail?: () => void;
  onRetry?: () => void;

  testID?: string;
  children: ReactNode;
}

/**
 * The message shell. Owns everything that is the same for every message type:
 * alignment, grouping spacing, avatar, bubble, reactions, footer metadata and
 * the long-press / swipe gestures. Content is passed as children.
 */
export function MessageRow({
  direction,
  groupPosition = 'single',
  createdAt,
  deliveryStatus,
  edited,
  reactions,
  reply,
  replyCaption,
  bubbleVariant = 'filled',
  padding = 'text',
  fullWidth = false,
  sender,
  showAvatar = false,
  selected = false,
  selectionMode = false,
  onSelectToggle,
  lifted = false,
  notice,
  showFooter,
  formatTimestamp,
  onLongPress,
  onReplyPress,
  onSwipeReply,
  onToggleReaction,
  onShowReactionsDetail,
  onRetry,
  testID,
  children,
}: MessageRowProps) {
  const { colors, layout } = useTheme();
  const styles = useThemedStyles(createStyles);
  const isOutgoing = direction === 'outgoing';
  const endsGroup = groupPosition === 'single' || groupPosition === 'last';
  const startsGroup = groupPosition === 'single' || groupPosition === 'first';
  const footerVisible = showFooter ?? (endsGroup || deliveryStatus === 'failed' || edited === true);
  const hasAvatarColumn = showAvatar && !isOutgoing && sender !== undefined;

  const bubbleRef = useRef<View>(null);
  const handleLongPress = onLongPress && !selectionMode
    ? () => {
        triggerHaptic('impact');
        const bubble = bubbleRef.current;
        if (!bubble) return onLongPress();
        bubble.measureInWindow((x, y, width, height) => onLongPress({ x, y, width, height }));
      }
    : undefined;

  return (
    <SwipeToReply onReply={selectionMode ? undefined : onSwipeReply}>
      <View
        testID={testID}
        style={[
          styles.row,
          startsGroup ? styles.groupStart : styles.groupContinue,
          isOutgoing && styles.outgoing,
          selected && { backgroundColor: colors.selection },
        ]}
      >
        {selectionMode ? (
          <Pressable
            onPress={onSelectToggle}
            hitSlop={8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected }}
            style={[styles.selectIndicator, selected && styles.selectIndicatorChecked]}
          >
            {selected ? <Check size={12} color={colors.textOnAccent} strokeWidth={3} /> : null}
          </Pressable>
        ) : null}

        {hasAvatarColumn ? (
          <View style={[styles.avatarColumn, { width: layout.avatarSize }]}>
            {endsGroup ? <MessageAvatar name={sender.name} uri={sender.avatarUri} /> : null}
          </View>
        ) : null}

        <View style={[styles.column, isOutgoing ? styles.columnEnd : styles.columnStart]}>
          {reply && replyCaption ? (
            <ReplyQuote reply={reply} direction={direction} caption={replyCaption} onPress={onReplyPress} />
          ) : null}
          <Pressable
            ref={bubbleRef}
            onPress={selectionMode ? onSelectToggle : undefined}
            onLongPress={handleLongPress}
            delayLongPress={350}
            disabled={!onLongPress && !selectionMode}
            // Not an accessibility element itself, so nested text and buttons stay reachable.
            accessible={false}
            style={({ pressed }) => [styles.pressable, pressed && styles.pressed, lifted && styles.lifted]}
          >
            <MessageBubble
              direction={direction}
              groupPosition={groupPosition}
              variant={bubbleVariant}
              padding={padding}
              fullWidth={fullWidth}
            >
              {children}
            </MessageBubble>
          </Pressable>

          {notice}

          {reactions && reactions.length > 0 ? (
            <MessageReactions
              reactions={reactions}
              onToggle={onToggleReaction}
              onPressDetails={onShowReactionsDetail}
              align={isOutgoing ? 'end' : 'start'}
            />
          ) : null}

          {footerVisible ? (
            <MessageFooter
              direction={direction}
              createdAt={createdAt}
              deliveryStatus={deliveryStatus}
              edited={edited}
              formatTimestamp={formatTimestamp}
              onRetry={onRetry}
            />
          ) : null}
        </View>
      </View>
    </SwipeToReply>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: theme.spacing.md,
      // Leaves room for the tail, which overhangs the bubble edge.
      paddingHorizontal: theme.spacing.xl,
    },
    outgoing: { justifyContent: 'flex-end' },
    groupStart: { paddingTop: theme.spacing.md },
    groupContinue: { paddingTop: theme.spacing.xxs },
    avatarColumn: { paddingBottom: theme.spacing.xxl },
    column: { flexShrink: 1 },
    columnStart: { alignItems: 'flex-start' },
    columnEnd: { alignItems: 'flex-end' },
    pressable: { maxWidth: '100%' },
    pressed: { opacity: 0.92 },
    lifted: { opacity: 0 },
    selectIndicator: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: theme.colors.outline,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: theme.spacing.sm,
      marginEnd: theme.spacing.xs,
    },
    selectIndicatorChecked: {
      backgroundColor: theme.colors.accentPrimary,
      borderColor: theme.colors.accentPrimary,
    },
  });
