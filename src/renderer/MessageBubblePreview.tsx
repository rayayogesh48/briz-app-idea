import { MessageBubble } from '../components/chat/primitives/MessageBubble';
import type { ChatMessage, GroupPosition } from '../types/messages';
import type { MoneyFormatter } from '../utils/format';
import { MessageBody } from './MessageBody';
import { getMessagePresentation } from './messagePresentation';

export interface MessageBubblePreviewProps {
  message: ChatMessage;
  groupPosition?: GroupPosition;
  senderName?: string;
  formatMoney?: MoneyFormatter;
}

/**
 * A non-interactive copy of a message's bubble, without the row around it.
 * Pass it as `preview` to `MessageActions` so the pressed message stays in
 * focus above the dimmed chat. Returns nothing for system-style messages.
 */
export function MessageBubblePreview({ message, groupPosition, senderName, formatMoney }: MessageBubblePreviewProps) {
  const presentation = getMessagePresentation(message);
  if (presentation.shell === 'system') return null;

  return (
    <MessageBubble
      direction={message.direction}
      groupPosition={groupPosition}
      variant={presentation.shell === 'bare' ? 'bare' : 'filled'}
      padding={presentation.padding}
      fullWidth={presentation.fullWidth}
    >
      <MessageBody message={message} senderName={senderName} formatMoney={formatMoney} />
    </MessageBubble>
  );
}
