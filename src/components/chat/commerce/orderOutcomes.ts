import {
  Ban,
  CircleCheck,
  CircleX,
  ClockAlert,
  PackageCheck,
  PencilLine,
  Truck,
  type LucideIcon,
} from 'lucide-react-native';

import type { Tone } from '../../../theme/theme';
import type { OrderOutcome } from '../../../types/messages';

export interface OrderOutcomeMeta {
  /** Default notice copy. Override per card with `outcomeLabels`. */
  label: string;
  tone: Tone;
  icon: LucideIcon;
  /**
   * Final outcomes end the order, so the card drops its action buttons.
   * Non-final ones (a seller's modification) still need a response.
   */
  final: boolean;
}

/** Presentation of each order outcome. Every outcome pairs its tone with a distinct icon. */
export const ORDER_OUTCOMES: Record<OrderOutcome, OrderOutcomeMeta> = {
  accepted: { label: 'This order was accepted.', tone: 'success', icon: CircleCheck, final: true },
  'declined-by-seller': { label: 'This order was declined by seller.', tone: 'danger', icon: CircleX, final: true },
  'declined-by-customer': {
    label: 'This order was declined by customer.',
    tone: 'danger',
    icon: CircleX,
    final: true,
  },
  'modified-by-seller': {
    label: 'This order was modified by seller.',
    tone: 'warning',
    icon: PencilLine,
    final: false,
  },
  expired: { label: 'This order was expired.', tone: 'neutral', icon: ClockAlert, final: true },
  'cancelled-by-customer': {
    label: 'This order was cancelled by customer.',
    tone: 'danger',
    icon: Ban,
    final: true,
  },
  'picked-up': { label: 'This order was picked up.', tone: 'success', icon: PackageCheck, final: true },
  delivered: { label: 'This order was delivered.', tone: 'success', icon: Truck, final: true },
};

/** Per-outcome copy overrides, e.g. for localisation. */
export type OrderOutcomeLabels = Partial<Record<OrderOutcome, string>>;

export function isFinalOutcome(outcome: OrderOutcome | undefined): boolean {
  return outcome !== undefined && ORDER_OUTCOMES[outcome].final;
}
