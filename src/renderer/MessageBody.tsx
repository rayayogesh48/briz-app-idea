import { View } from 'react-native';

import { MessageHeader } from '../components/chat/shared/MessageHeader';
import { useTheme } from '../theme/ThemeProvider';
import type { MessageActionHandler } from '../types/actions';
import type { ChatMessage } from '../types/messages';
import type { MoneyFormatter } from '../utils/format';
import { MessageContent } from './MessageContent';
import { getMessagePresentation } from './messagePresentation';

export interface MessageBodyProps {
  message: ChatMessage;
  /** Shown at the top of the bubble in group chats. */
  senderName?: string;
  onAction?: MessageActionHandler;
  formatMoney?: MoneyFormatter;
}

/**
 * Everything inside a bubble: the shared sender / forwarded header, then the
 * type-specific content. (A reply's quote is drawn above the bubble by the row.) Used by the message row and by the
 * long-press preview so both draw the same thing.
 */
export function MessageBody({ message, senderName, onAction, formatMoney }: MessageBodyProps) {
  const { spacing } = useTheme();
  // `forwarded` messages render the attribution themselves.
  const forwardedFrom = message.type === 'forwarded' ? undefined : message.forwardedFrom;
  const hasHeader = forwardedFrom !== undefined || senderName !== undefined;
  // Media bubbles have almost no padding of their own, so inset the header to match text bubbles.
  const headerInset = getMessagePresentation(message).padding === 'media' ? spacing.md : 0;

  return (
    <>
      {hasHeader ? (
        <View
          style={{
            gap: spacing.sm,
            marginBottom: spacing.sm,
            paddingHorizontal: headerInset,
            paddingTop: headerInset / 2,
          }}
        >
          <MessageHeader senderName={senderName} forwardedFrom={forwardedFrom} />
        </View>
      ) : null}
      <MessageContent message={message} onAction={onAction} formatMoney={formatMoney} />
    </>
  );
}
