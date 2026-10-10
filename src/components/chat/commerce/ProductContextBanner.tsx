import { ChevronRight, Package, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ProductPayload } from '../../../types/messages';
import { formatMoney as defaultFormatMoney, type MoneyFormatter } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';
import { ChatImage } from '../shared/ChatImage';

/** One-tap openers for a chat started from a listing. */
export const PRODUCT_STARTER_QUESTIONS: readonly string[] = [
  'Is this available?',
  'What’s your best price?',
  'Can I pick it up today?',
  'Do you deliver?',
];

const THUMBNAIL_SIZE = 44;

export interface ProductContextBannerProps {
  /** The listing the chat was opened from. */
  product: Pick<ProductPayload, 'productId' | 'name' | 'price' | 'imageUri' | 'inStock'>;
  formatMoney?: MoneyFormatter;
  /** Opens the listing. */
  onPress?: () => void;
  /** Shows a close button, for once the conversation has moved on. */
  onDismiss?: () => void;
}

/** Bar under the chat header naming the product the conversation is about. */
export function ProductContextBanner({
  product,
  formatMoney = defaultFormatMoney,
  onPress,
  onDismiss,
}: ProductContextBannerProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const price = formatMoney(product.price);

  return (
    <View style={styles.bar} testID="product-context-banner">
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : 'text'}
        accessibilityLabel={`Asking about ${product.name}, ${price}${product.inStock === false ? ', out of stock' : ''}`}
        accessibilityHint={onPress ? 'Opens the product' : undefined}
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}
      >
        {product.imageUri ? (
          <ChatImage
            uri={product.imageUri}
            width={THUMBNAIL_SIZE}
            height={THUMBNAIL_SIZE}
            borderRadius={styles.thumbnail.borderRadius}
            alt=""
          />
        ) : (
          <View style={styles.thumbnail}>
            <Package size={20} color={colors.textSecondary} strokeWidth={1.75} />
          </View>
        )}
        <View style={styles.text}>
          <ChatText variant="bodyXSmall" color="textSecondary">
            Asking about
          </ChatText>
          <ChatText variant="titleSmall" numberOfLines={1}>
            {product.name}
          </ChatText>
          <ChatText variant="bodyXSmall" color="textSecondary">
            <ChatText variant="labelMedium">{price}</ChatText>
            {product.inStock === false ? ' · Out of stock' : ''}
          </ChatText>
        </View>
        {onPress ? <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} /> : null}
      </Pressable>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Hide product"
          style={({ pressed }) => [styles.dismiss, pressed && styles.pressed]}
        >
          <X size={18} color={colors.textSecondary} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    content: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      paddingStart: theme.spacing.xl,
      paddingEnd: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    thumbnail: {
      width: THUMBNAIL_SIZE,
      height: THUMBNAIL_SIZE,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceContainer,
    },
    text: { flex: 1 },
    dismiss: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.6 },
  });
