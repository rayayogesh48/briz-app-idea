import { MessageDivider } from '../primitives/MessageDivider';

export interface UnreadDividerProps {
  count: number;
}

/** Marks where unread messages begin. */
export function UnreadDivider({ count }: UnreadDividerProps) {
  const label = `${count} unread ${count === 1 ? 'message' : 'messages'}`;
  return <MessageDivider label={label} variant="line" tone="primary" />;
}
