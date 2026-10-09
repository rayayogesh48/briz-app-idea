import { formatDayLabel } from '../../../utils/format';
import { MessageDivider } from '../primitives/MessageDivider';

export interface DateDividerProps {
  /** ISO 8601 date. */
  date: string;
  /** Custom label formatter. Defaults to "Today" / "Yesterday" / "Mon, Aug 31". */
  format?: (iso: string) => string;
}

/** Centered day separator between messages sent on different dates. */
export function DateDivider({ date, format = formatDayLabel }: DateDividerProps) {
  return <MessageDivider label={format(date)} variant="pill" />;
}
