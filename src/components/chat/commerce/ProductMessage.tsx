import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ProductPayload } from '../../../types/messages';
import { formatMoney as defaultFormatMoney, type MoneyFormatter } from '../../../utils/format';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';
import { StatusBadge } from '../primitives/StatusBadge';
import { ChatImage } from '../shared/ChatImage';

export interface ProductMessageProps {
  product: ProductPayload;
  formatMoney?: MoneyFormatter;
  /** Called with the pressed action's \`id\`. */
  onAction?: (actionId: string) => void | Promise<void>;
}

const IMAGE_RATIO = 1.6;

/** A product shared into the chat: photo, name, price (with any discount), stock and actions. */
export function ProductMessage({ product, formatMoney = defaultFormatMoney, onAction }: ProductMessageProps) {
  const { radius } = useTheme();
  const { contentWidth } = useBubble();
  const styles = useThemedStyles(createStyles);
  const price = formatMoney(product.price);
  const original = product.originalPrice ? formatMoney(product.originalPrice) : undefined;

  return (
    <View style={styles.container}>
      {product.imageUri ? (
        <ChatImage
          uri={product.imageUri}
          width={contentWidth}
          height={Math.round(contentWidth / IMAGE_RATIO)}
          borderRadius={radius.md}
          alt={product.name}
        />
      ) : null}

      <View style={styles.details}>
        <ChatText variant="titleSmall" numberOfLines={2}>
          {product.name}
        </ChatText>
        {product.description ? (
          <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={2}>
            {product.description}
          </ChatText>
        ) : null}
        <View
          style={styles.priceRow}
          accessible
          accessibilityLabel={original ? `${price}, was ${original}` : price}
        >
          <ChatText variant="labelLarge">{price}</ChatText>
          {original ? (
            <ChatText variant="bodySmall" color="textSecondary" style={styles.struck}>
              {original}
            </ChatText>
          ) : null}
          {product.inStock === true ? <StatusBadge label="In stock" tone="success" size="sm" /> : null}
          {product.inStock === false ? <StatusBadge label="Out of stock" tone="danger" size="sm" /> : null}
        </View>
      </View>

      {product.actions && product.actions.length > 0 ? (
        <View style={styles.actions}>
          {product.actions.map((action) => (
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
    details: { gap: theme.spacing.xs },
    priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.md },
    struck: { textDecorationLine: 'line-through' },
    actions: { gap: theme.spacing.md },
  });
