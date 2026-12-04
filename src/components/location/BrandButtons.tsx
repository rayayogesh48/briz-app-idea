import type { PropsWithChildren } from 'react';

import { BubbleContext, type BubbleContextValue } from '../chat/primitives/BubbleContext';

/** Outside a chat bubble the shared buttons default to the incoming (green) accent; these screens use the brand blue. */
const BRAND: BubbleContextValue = { direction: 'outgoing', tone: 'primary', contentWidth: 0 };

/** Makes `MessageActionButton`s inside it use the brand colour for `primary`. */
export function BrandButtons({ children }: PropsWithChildren) {
  return <BubbleContext.Provider value={BRAND}>{children}</BubbleContext.Provider>;
}
