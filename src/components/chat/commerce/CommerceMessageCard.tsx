import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { CommerceActionConfig, OrderOutcome } from '../../../types/messages';
import { CommerceCardActions, type CommerceActionCallback } from './CommerceCardActions';
import { isFinalOutcome, type OrderOutcomeLabels } from './orderOutcomes';
import { CommerceStatusBadge } from './sections';

export interface CommerceMessageCardProps {
  /** Usually a `CommerceCardHeader`. */
  header: ReactNode;
  /** Content sections, spaced evenly. */
  children?: ReactNode;
  /** How the order ended up. Shown as a notice under the content on any card. */
  outcome?: OrderOutcome;
  /** Copy overrides for outcome notices. */
  outcomeLabels?: OrderOutcomeLabels;
  /** Action buttons. Hidden once the order reaches a final outcome. */
  actions?: readonly CommerceActionConfig[];
  onAction?: CommerceActionCallback;
  /** Extra footer content rendered after the outcome notice and actions. */
  footer?: ReactNode;
}

/**
 * Layout frame for Briz commerce messages: header, content sections, then a
 * footer with the outcome notice and actions. It owns the outcome / actions
 * rule so every commerce card behaves the same way. Render it inside a
 * `card`-padded `MessageBubble`.
 */
export function CommerceMessageCard({
  header,
  children,
  outcome,
  outcomeLabels,
  actions,
  onAction,
  footer,
}: CommerceMessageCardProps) {
  const styles = useThemedStyles(createStyles);
  const visibleActions = isFinalOutcome(outcome) ? [] : (actions ?? []);
  const hasFooter = outcome !== undefined || visibleActions.length > 0 || footer !== undefined;

  return (
    <View>
      {header}
      {children ? <View style={styles.body}>{children}</View> : null}
      {hasFooter ? (
        <View style={styles.footer}>
          {outcome ? <CommerceStatusBadge outcome={outcome} label={outcomeLabels?.[outcome]} /> : null}
          {visibleActions.length > 0 ? <CommerceCardActions actions={visibleActions} onAction={onAction} /> : null}
          {footer}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    body: { marginTop: theme.spacing.xl, gap: theme.spacing.lg },
    footer: { marginTop: theme.spacing.xl, gap: theme.spacing.lg },
  });
