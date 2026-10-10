import { Check, Eye, FileText, MapPin, Pencil, Phone, X, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { View, type ViewStyle } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import type { CommerceActionConfig, CommerceActionId } from '../../../types/messages';
import { useBubble } from '../primitives/BubbleContext';
import { MessageActionButton } from '../primitives/MessageActionButton';
import { CommerceRule } from './sections';

interface CommerceActionMeta {
  label: string;
  icon?: LucideIcon;
}

/** Default label and icon for each commerce action. Per-message config can override the label. */
export const COMMERCE_ACTIONS: Record<CommerceActionId, CommerceActionMeta> = {
  'review-order': { label: 'Review Order', icon: Eye },
  'review-offer': { label: 'Review Offer', icon: Eye },
  accept: { label: 'Accept', icon: Check },
  decline: { label: 'Decline', icon: X },
  'view-order-details': { label: 'View Order Details' },
  'view-all-items': { label: 'View All Items' },
  'modify-order': { label: 'Modify Order', icon: Pencil },
  'cancel-order': { label: 'Cancel Order', icon: X },
  'get-directions': { label: 'Get Directions', icon: MapPin },
  'call-phone': { label: 'Phone Call', icon: Phone },
  'view-receipt': { label: 'View Receipt', icon: FileText },
};

export type CommerceActionCallback = (actionId: CommerceActionId) => void | Promise<void>;

export interface CommerceCardActionsProps {
  actions: readonly CommerceActionConfig[];
  /** Return a promise to show loading and block repeat presses until it settles. */
  onAction?: CommerceActionCallback;
  /**
   * Bubble padding to cancel out, so rows and their rules run edge to edge.
   * Set `bottom` only when the actions are the last thing in the bubble.
   */
  bleed?: { horizontal: number; bottom?: number };
}

function isPromise(value: unknown): value is Promise<void> {
  return typeof value === 'object' && value !== null && 'then' in value;
}

/**
 * Action rows at the bottom of a commerce card. Every action is drawn the same
 * way under a hairline, so the card never nudges the reader towards one choice. While one action is in flight the others are disabled, so "Accept"
 * and "Decline" can't both be sent.
 */
export function CommerceCardActions({ actions, onAction, bleed }: CommerceCardActionsProps) {
  const { radius } = useTheme();
  const { direction } = useBubble();
  const [pendingId, setPendingId] = useState<CommerceActionId>();
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  if (actions.length === 0) return null;

  // When the rows reach the bubble's bottom edge they are clipped to its corners.
  const incoming = direction === 'incoming';
  const bleedStyle: ViewStyle | undefined = bleed && {
    marginHorizontal: -bleed.horizontal,
    ...(bleed.bottom !== undefined && {
      marginBottom: -bleed.bottom,
      overflow: 'hidden',
      borderBottomStartRadius: incoming ? radius.bubbleJoin : radius.bubble,
      borderBottomEndRadius: incoming ? radius.bubble : radius.bubbleJoin,
    }),
  };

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
    <View style={bleedStyle}>
      {actions.map((action) => {
        const meta = COMMERCE_ACTIONS[action.id];
        return (
          <View key={action.id}>
            <CommerceRule />
            <MessageActionButton
              label={action.label ?? meta.label}
              icon={meta.icon}
              variant="plain"
              disabled={action.disabled === true || !onAction || (pendingId !== undefined && pendingId !== action.id)}
              onPress={onAction ? () => run(action.id) : undefined}
              testID={`commerce-action-${action.id}`}
            />
          </View>
        );
      })}
    </View>
  );
}
