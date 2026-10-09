import { Bell, Calendar, Info, Lock, Package, Truck, Wallet, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import type { ActionCardIcon, ActionCardPayload } from '../../../types/messages';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';
import { StatusBadge } from '../primitives/StatusBadge';
import { ChatImage } from '../shared/ChatImage';

export interface ActionCardMessageProps {
  card: ActionCardPayload;
  /** Called with the pressed action's `id`. */
  onAction?: (actionId: string) => void | Promise<void>;
}

const ICONS: Record<ActionCardIcon, LucideIcon> = {
  bell: Bell,
  package: Package,
  truck: Truck,
  calendar: Calendar,
  wallet: Wallet,
  info: Info,
  lock: Lock,
};

const IMAGE_RATIO = 2;

/**
 * Generic actionable card. Every part — icon, image, description, metadata
 * fields, status badge and actions — is optional and data-driven, so one
 * component covers reminders, shipment updates, approvals and similar prompts.
 */
export function ActionCardMessage({ card, onAction }: ActionCardMessageProps) {
  const { colors, radius } = useTheme();
  const { tone, contentWidth } = useBubble();
  const styles = useThemedStyles(createStyles);
  const accent = getToneColors(colors, tone);
  const Icon = card.icon ? ICONS[card.icon] : undefined;

  return (
    <View style={styles.container}>
      {card.imageUri ? (
        <ChatImage
          uri={card.imageUri}
          width={contentWidth}
          height={Math.round(contentWidth / IMAGE_RATIO)}
          borderRadius={radius.md}
          alt=""
        />
      ) : null}

      <View style={styles.header}>
        {Icon ? (
          <View style={[styles.iconTile, { backgroundColor: accent.container }]}>
            <Icon size={20} color={accent.foreground} strokeWidth={2} />
          </View>
        ) : null}
        <View style={styles.headerText}>
          <ChatText variant="titleSmall">{card.title}</ChatText>
          {card.description ? (
            <ChatText variant="bodySmall" color="textSecondary">
              {card.description}
            </ChatText>
          ) : null}
        </View>
      </View>

      {card.fields && card.fields.length > 0 ? (
        <View style={[styles.fields, { backgroundColor: colors.surfaceOverlay }]}>
          {card.fields.map((field) => (
            <View key={field.label} style={styles.field}>
              <ChatText variant="bodyXSmall" color="textSecondary">
                {field.label}
              </ChatText>
              <ChatText variant="labelMedium" style={styles.fieldValue}>
                {field.value}
              </ChatText>
            </View>
          ))}
        </View>
      ) : null}

      {card.status ? <StatusBadge label={card.status.label} tone={card.status.tone} icon={Info} /> : null}

      {card.actions && card.actions.length > 0 ? (
        <View style={styles.actions}>
          {card.actions.map((action) => (
            <MessageActionButton
              key={action.id}
              label={action.label}
              variant={action.variant ?? 'secondary'}
              disabled={action.disabled === true || !onAction}
              onPress={onAction ? () => onAction(action.id) : undefined}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { gap: theme.spacing.lg },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.lg },
    iconTile: {
      width: 36,
      height: 36,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerText: { flex: 1, gap: theme.spacing.xxs },
    fields: { borderRadius: theme.radius.md, padding: theme.spacing.lg, gap: theme.spacing.sm },
    field: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.lg },
    fieldValue: { flexShrink: 1, textAlign: 'right' },
    actions: { gap: theme.spacing.md },
  });
