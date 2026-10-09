import { memo } from 'react';

import { DateDivider } from '../components/chat/system/DateDivider';
import { UnreadDivider } from '../components/chat/system/UnreadDivider';
import type { ChatListItem } from '../types/messages';
import { assertNever } from '../utils/assertNever';
import { MessageRenderer, type MessageRendererProps } from './MessageRenderer';

export interface ChatListItemRendererProps extends Omit<MessageRendererProps, 'message' | 'groupPosition'> {
  item: ChatListItem;
}

/** Renders one conversation row: a message or a divider. Use as a `FlatList` `renderItem` body. */
function ChatListItemRendererComponent({ item, ...messageProps }: ChatListItemRendererProps) {
  switch (item.kind) {
    case 'message':
      return <MessageRenderer {...messageProps} message={item.message} groupPosition={item.groupPosition} />;
    case 'date-divider':
      return <DateDivider date={item.date} />;
    case 'unread-divider':
      return <UnreadDivider count={item.count} />;
    default:
      return assertNever(item, 'list item kind');
  }
}

export const ChatListItemRenderer = memo(ChatListItemRendererComponent);
