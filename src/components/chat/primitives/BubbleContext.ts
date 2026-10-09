import { createContext, useContext } from 'react';

import type { Tone } from '../../../theme/theme';
import type { MessageDirection } from '../../../types/messages';

export interface BubbleContextValue {
  direction: MessageDirection;
  /** Accent used by content inside the bubble: green for incoming, blue for outgoing. */
  tone: Extract<Tone, 'primary' | 'success'>;
  /** Width available to content after bubble padding. */
  contentWidth: number;
}

export function getDirectionTone(direction: MessageDirection): BubbleContextValue['tone'] {
  return direction === 'incoming' ? 'success' : 'primary';
}

export const BubbleContext = createContext<BubbleContextValue>({
  direction: 'incoming',
  tone: 'success',
  contentWidth: 276,
});

/** Direction, accent and available width of the enclosing `MessageBubble`. */
export function useBubble(): BubbleContextValue {
  return useContext(BubbleContext);
}
