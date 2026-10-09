import { memo } from 'react';
import { View } from 'react-native';

import { MessageRow } from '../components/chat/shared/MessageRow';
import { formatReplyCaption as defaultReplyCaption, type ReplyCaptionFormatter } from '../components/chat/shared/ReplyQuote';
import type { MessageActionHandler } from '../types/actions';
import type { ChatMessage, GroupPosition, Participant } from '../types/messages';
import type { MoneyFormatter } from '../utils/format';
import { MessageBody } from './MessageBody';
import { MessageContent } from './MessageContent';
import { getMessagePresentation } from './messagePresentation';

export interface MessageRendererProps {
  message: ChatMessage;
  /** Position within a run of messages from the same sender. Defaults to `single`. */
  groupPosition?: GroupPosition;
  /** Sender details, used for the avatar and group-chat name. */
  sender?: Participant;
  /** Show the sender's avatar beside incoming messages. */
  showAvatar?: boolean;
  /** Show the sender's name at the top of incoming bubbles (group chats). */
  showSenderName?: boolean;
  /** Highlight the row, e.g. in a multi-select mode. */
  selected?: boolean;
  /** Hide the bubble in place while `MessageActions` shows its lifted preview. */
  lifted?: boolean;
  /**
   * Single entry point for everything a message can ask the app to do.
   * Pass a stable reference (e.g. `useCallback`) so rows stay memoised.
   */
  onAction?: MessageActionHandler;
  formatMoney?: MoneyFormatter;
  formatTimestamp?: (iso: string) => string;
  /** Wording of the line above a reply's quote. Defaults to "You replied to …" / "… replied to …". */
  formatReplyCaption?: ReplyCaptionFormatter;
}

/**
 * Renders any `ChatMessage`: picks the shell presentation for its type, adds
 * the shared reply / forwarded header, and delegates the body to `MessageContent`.
 */
function MessageRendererComponent({
  message,
  groupPosition = 'single',
  sender,
  showAvatar = false,
  showSenderName = false,
  selected = false,
  lifted = false,
  onAction,
  formatMoney,
  formatTimestamp,
  formatReplyCaption = defaultReplyCaption,
}: MessageRendererProps) {
  const presentation = getMessagePresentation(message);
  const testID = `message-${message.type}`;

  if (presentation.shell === 'system') {
    return (
      <View testID={testID}>
        <MessageContent message={message} onAction={onAction} formatMoney={formatMoney} />
      </View>
    );
  }

  const messageId = message.id;
  const reply = message.replyTo;
  const senderName =
    showSenderName && message.direction === 'incoming' && (groupPosition === 'single' || groupPosition === 'first')
      ? sender?.name
      : undefined;

  return (
    <MessageRow
      testID={testID}
      direction={message.direction}
      groupPosition={groupPosition}
      createdAt={message.createdAt}
      deliveryStatus={message.deliveryStatus}
      edited={message.edited}
      reactions={message.reactions}
      reply={reply}
      replyCaption={
        reply
          ? formatReplyCaption({
              direction: message.direction,
              replierName: sender?.name,
              originalSenderName: reply.senderName,
            })
          : undefined
      }
      onReplyPress={
        onAction && reply
          ? () => void onAction({ type: 'press-reply-preview', messageId, targetMessageId: reply.messageId })
          : undefined
      }
      bubbleVariant={presentation.shell === 'bare' ? 'bare' : 'filled'}
      padding={presentation.padding}
      fullWidth={presentation.fullWidth}
      sender={sender}
      showAvatar={showAvatar}
      selected={selected}
      lifted={lifted}
      formatTimestamp={formatTimestamp}
      onLongPress={onAction ? (anchor) => void onAction({ type: 'long-press', messageId, anchor }) : undefined}
      onSwipeReply={onAction ? () => void onAction({ type: 'swipe-reply', messageId }) : undefined}
      onToggleReaction={
        onAction ? (emoji) => void onAction({ type: 'toggle-reaction', messageId, emoji }) : undefined
      }
      onRetry={onAction ? () => void onAction({ type: 'retry-send', messageId }) : undefined}
    >
      <MessageBody message={message} senderName={senderName} onAction={onAction} formatMoney={formatMoney} />
    </MessageRow>
  );
}

export const MessageRenderer = memo(MessageRendererComponent);
