import { Check, Eye, MapPin, Pencil, Phone, X, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import type { ActionButtonVariant, CommerceActionConfig, CommerceActionId } from '../../../types/messages';
import { MessageActionButton } from '../primitives/MessageActionButton';

interface CommerceActionMeta {
  label: string;
  variant: ActionButtonVariant;
  icon?: LucideIcon;
}

/** Default label, icon and style for each commerce action. Per-message config can override label and variant. */
export const COMMERCE_ACTIONS: Record<CommerceActionId, CommerceActionMeta> = {
  'review-order': { label: 'Review Order', variant: 'primary', icon: Eye },
  'review-offer': { label: 'Review Offer', variant: 'primary', icon: Eye },
  accept: { label: 'Accept', variant: 'primary', icon: Check },
  decline: { label: 'Decline', variant: 'danger', icon: X },
  'view-order-details': { label: 'View Order Details', variant: 'secondary' },
  'view-all-items': { label: 'View All Items', variant: 'secondary' },
  'modify-order': { label: 'Modify Order', variant: 'secondary', icon: Pencil },
  'cancel-order': { label: 'Cancel Order', variant: 'danger', icon: X },
  'get-directions': { label: 'Get Directions', variant: 'primary', icon: MapPin },
  'call-phone': { label: 'Phone Call', variant: 'secondary', icon: Phone },
};

export type CommerceActionCallback = (actionId: CommerceActionId) => void | Promise<void>;

export interface CommerceCardActionsProps {
  actions: readonly CommerceActionConfig[];
  /** Return a promise to show loading and block repeat presses until it settles. */
  onAction?: CommerceActionCallback;
}

function isPromise(value: unknown): value is Promise<void> {
  return typeof value === 'object' && value !== null && 'then' in value;
}

/**
 * Stacked action buttons at the bottom of a commerce card. While one action is
 * in flight the others are disabled, so "Accept" and "Decline" can't both be sent.
 */
export function CommerceCardActions({ actions, onAction }: CommerceCardActionsProps) {
  const { spacing } = useTheme();
  const [pendingId, setPendingId] = useState<CommerceActionId>();
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  if (actions.length === 0) return null;

  const run = (id: CommerceActionId) => {
    const result = onAction?.(id);
    if (!isPromise(result)) return result;

    setPendingId(id);
    const release = () => {
      if (mounted.current) setPendingId(undefined);
    };
    // Release on either outcome; the button itself reports the failure.
    result.then(release, release);
    return result;
  };

  return (
    <View style={{ gap: spacing.md }}>
      {actions.map((action) => {
        const meta = COMMERCE_ACTIONS[action.id];
        return (
          <MessageActionButton
            key={action.id}
            label={action.label ?? meta.label}
            icon={meta.icon}
            variant={action.variant ?? meta.variant}
            disabled={action.disabled === true || !onAction || (pendingId !== undefined && pendingId !== action.id)}
            onPress={onAction ? () => run(action.id) : undefined}
            testID={`commerce-action-${action.id}`}
          />
        );
      })}
    </View>
  );
}
