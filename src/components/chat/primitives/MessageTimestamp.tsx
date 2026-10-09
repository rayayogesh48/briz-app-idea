import { formatTime } from '../../../utils/format';
import { ChatText } from './ChatText';

export interface MessageTimestampProps {
  /** ISO 8601 timestamp. */
  value: string;
  /** Custom formatter. Defaults to 24-hour `HH:mm`. */
  format?: (iso: string) => string;
  /** Prefixes the time with "Edited". */
  edited?: boolean;
}

export function MessageTimestamp({ value, format = formatTime, edited = false }: MessageTimestampProps) {
  const time = format(value);
  return (
    <ChatText variant="caption" color="textSecondary" numberOfLines={1}>
      {edited ? `Edited · ${time}` : time}
    </ChatText>
  );
}
