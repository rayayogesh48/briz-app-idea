import { View } from 'react-native';

import type { MessageDirection, ReplyReference } from '../../../types/messages';
import { MessageBubble } from '../primitives/MessageBubble';
import { ReplyQuote, formatReplyCaption } from '../shared/ReplyQuote';
import { TextBubble } from './TextBubble';

export interface ReplyMessageProps {
  reply: ReplyReference;
  text: string;
  direction: MessageDirection;
  /** Line above the quote. Defaults to "You replied to …" / "… replied to …". */
  caption?: string;
  /** Name of whoever wrote the reply, used in the default caption for incoming replies. */
  replierName?: string;
  /** Called with the original message id, e.g. to scroll to it. */
  onReplyPress?: (messageId: string) => void;
  onLinkPress?: (url: string) => void;
}

/**
 * A text reply on its own: the quoted original above, the reply bubble tucked
 * over it. `MessageRenderer` builds the same thing from a message's `replyTo`
 * for every message type; use this when composing a reply by hand.
 */
export function ReplyMessage({
  reply,
  text,
  direction,
  caption,
  replierName,
  onReplyPress,
  onLinkPress,
}: ReplyMessageProps) {
  return (
    <View style={{ alignItems: direction === 'outgoing' ? 'flex-end' : 'flex-start' }}>
      <ReplyQuote
        reply={reply}
        direction={direction}
        caption={caption ?? formatReplyCaption({ direction, replierName, originalSenderName: reply.senderName })}
        onPress={onReplyPress ? () => onReplyPress(reply.messageId) : undefined}
      />
      <MessageBubble direction={direction}>
        <TextBubble text={text} onLinkPress={onLinkPress} emojiOnly={false} />
      </MessageBubble>
    </View>
  );
}
