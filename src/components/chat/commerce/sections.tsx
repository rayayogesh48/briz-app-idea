import { ArrowRight, ChevronRight, Clock, FileText, Info, MapPin, Phone, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../../theme/theme';
import type { Money, OrderItem, OrderOutcome, SchedulePayload } from '../../../types/messages';
import { formatMoney as defaultFormatMoney, type MoneyFormatter } from '../../../utils/format';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { StatusBadge } from '../primitives/StatusBadge';
import { ORDER_OUTCOMES } from './orderOutcomes';

/**
 * Building blocks for Briz commerce cards. Each section renders one slice of
 * the Figma layout from typed props; message components only arrange them.
 */

function useAccent(tone: Tone | undefined) {
  const { colors } = useTheme();
  const bubble = useBubble();
  return getToneColors(colors, tone ?? bubble.tone);
}

/** Hairline colour for rules inside a bubble. Incoming bubbles are already grey, so theirs is a translucent overlay. */
export function useRuleColor(): string {
  const { colors } = useTheme();
  const { direction } = useBubble();
  return direction === 'incoming' ? colors.surfaceOverlay : colors.outline;
}

/** Hairline between the sections of a commerce card. */
export function CommerceRule() {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.rule, { backgroundColor: useRuleColor() }]} />;
}

/* ------------------------------ Card header ------------------------------- */

export interface CommerceCardHeaderProps {
  title: string;
  icon: LucideIcon;
  /** Defaults to the bubble accent. `neutral` renders the title in primary text. */
  tone?: Tone;
}

export function CommerceCardHeader({ title, icon: Icon, tone }: CommerceCardHeaderProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const accent = useAccent(tone);
  const color = tone === 'neutral' ? colors.textPrimary : accent.foreground;

  return (
    <View style={styles.inlineRow} accessibilityRole="header">
      <Icon size={20} color={color} strokeWidth={2} />
      <ChatText variant="titleSmall" numberOfLines={1} style={[styles.shrink, { color }]}>
        {title}
      </ChatText>
    </View>
  );
}

/* ---------------------------- Price comparison ---------------------------- */

export interface PriceComparisonProps {
  quantity: number;
  unitPrice: Money;
  /** When set, the unit price is struck through and this price is highlighted. */
  proposedUnitPrice?: Money;
  /** Tag shown next to a proposed price. */
  proposedLabel?: string;
  formatMoney?: MoneyFormatter;
}

export function PriceComparison({
  quantity,
  unitPrice,
  proposedUnitPrice,
  proposedLabel = 'Proposed',
  formatMoney = defaultFormatMoney,
}: PriceComparisonProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const original = formatMoney(unitPrice);

  if (!proposedUnitPrice) {
    return (
      <ChatText variant="bodySmall" color="textSecondary">
        {quantity} x {original}
      </ChatText>
    );
  }

  const proposed = formatMoney(proposedUnitPrice);
  return (
    <View
      style={styles.priceRow}
      accessible
      accessibilityLabel={`Quantity ${quantity}. Original price ${original}, proposed price ${proposed}`}
    >
      <ChatText variant="bodySmall" color="textSecondary">
        {quantity} x <ChatText variant="bodySmall" color="textSecondary" style={styles.struck}>{original}</ChatText>
      </ChatText>
      <ArrowRight size={20} color={colors.textSecondary} strokeWidth={1.75} />
      <ChatText variant="labelLarge">{proposed}</ChatText>
      <StatusBadge label={proposedLabel} tone="warning" size="sm" />
    </View>
  );
}

/* ------------------------------- Order items ------------------------------ */

export interface OrderItemRowProps {
  item: OrderItem;
  formatMoney?: MoneyFormatter;
}

export function OrderItemRow({ item, formatMoney }: OrderItemRowProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.item}>
      <ChatText variant="titleSmall" numberOfLines={2}>
        {item.name}
      </ChatText>
      <PriceComparison
        quantity={item.quantity}
        unitPrice={item.unitPrice}
        proposedUnitPrice={item.proposedUnitPrice}
        formatMoney={formatMoney}
      />
    </View>
  );
}

export interface OrderItemListProps {
  items: readonly OrderItem[];
  /** Total line items in the order; shown in the link when larger than `items`. */
  totalItemCount?: number;
  formatMoney?: MoneyFormatter;
  /** Renders the "View All Items" link when some items are not listed. */
  onViewAll?: () => void;
}

export function OrderItemList({ items, totalItemCount, formatMoney, onViewAll }: OrderItemListProps) {
  const styles = useThemedStyles(createStyles);
  const accent = useAccent(undefined);
  const hiddenCount = Math.max(0, (totalItemCount ?? items.length) - items.length);

  return (
    <View style={styles.itemList}>
      {items.map((item) => (
        <OrderItemRow key={item.id} item={item} formatMoney={formatMoney} />
      ))}
      {onViewAll && hiddenCount > 0 ? (
        <Pressable
          onPress={onViewAll}
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={`View all items, ${hiddenCount} more`}
          style={({ pressed }) => [styles.inlineRow, styles.hug, pressed && styles.pressed]}
        >
          <ChatText variant="labelMedium" style={{ color: accent.foreground }}>
            View All Items (+{hiddenCount})
          </ChatText>
          <ChevronRight size={16} color={accent.foreground} strokeWidth={2.25} />
        </Pressable>
      ) : null}
    </View>
  );
}

/* ------------------------------ Order summary ----------------------------- */

export interface OrderSummaryProps {
  total: Money;
  label?: string;
  formatMoney?: MoneyFormatter;
}

/** The order total as a row: label on the left, amount on the right. */
export function OrderSummary({ total, label = 'Total', formatMoney = defaultFormatMoney }: OrderSummaryProps) {
  const styles = useThemedStyles(createStyles);
  const amount = formatMoney(total);
  return (
    <View style={styles.summaryRow} accessible accessibilityLabel={`${label} ${amount}`}>
      <ChatText variant="bodySmall" color="textSecondary">
        {label}
      </ChatText>
      <ChatText variant="title" style={styles.shrink}>
        {amount}
      </ChatText>
    </View>
  );
}

/* ---------------------------------- Notes --------------------------------- */

export interface CommerceNoteProps {
  text: string;
}

export function CommerceNote({ text }: CommerceNoteProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.note} accessible accessibilityLabel={`Note: ${text}`}>
      <FileText size={16} color={colors.textSecondary} strokeWidth={2} style={styles.noteIcon} />
      <ChatText variant="bodySmall" color="textSecondary" style={styles.fill}>
        {text}
      </ChatText>
    </View>
  );
}

/* ----------------------------- Order reference ---------------------------- */

export interface OrderReferenceProps {
  orderId: string;
  total: Money;
  tone?: Tone;
  linkLabel?: string;
  formatMoney?: MoneyFormatter;
  /** Makes the box a button, e.g. to open the order. */
  onPress?: () => void;
}

/** Tinted order box with accent rule: order id, details link and total. */
export function OrderReference({
  orderId,
  total,
  tone,
  linkLabel = 'View Order Details',
  formatMoney = defaultFormatMoney,
  onPress,
}: OrderReferenceProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const accent = useAccent(tone);
  const amount = formatMoney(total);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`Order ${orderId}, ${amount}${onPress ? `. ${linkLabel}` : ''}`}
      style={({ pressed }) => [
        styles.reference,
        { backgroundColor: accent.container, borderStartColor: accent.foreground },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.referenceTop}>
        <View style={styles.referenceText}>
          <ChatText variant="titleSmall">Order ID: #{orderId}</ChatText>
          {onPress ? (
            <ChatText variant="bodyXSmall" color="textSecondary">
              {linkLabel}
            </ChatText>
          ) : null}
        </View>
        {onPress ? <ChevronRight size={20} color={colors.textPrimary} strokeWidth={2} /> : null}
      </View>
      <ChatText variant="labelLarge" style={{ color: accent.foreground }}>
        {amount}
      </ChatText>
    </Pressable>
  );
}

/* -------------------------------- Schedule -------------------------------- */

export interface ScheduleInfoProps {
  schedule: SchedulePayload;
  /** `inline` is a single accent line; `boxed` is the dimmed panel with a lead-in label. */
  variant?: 'inline' | 'boxed';
  tone?: Tone;
}

export function ScheduleInfo({ schedule, variant = 'boxed', tone }: ScheduleInfoProps) {
  const styles = useThemedStyles(createStyles);
  const accent = useAccent(tone);

  if (variant === 'inline') {
    return (
      <View style={styles.inlineRow}>
        <Clock size={16} color={accent.foreground} strokeWidth={2} />
        <ChatText variant="bodySmall" style={[styles.fill, { color: accent.foreground }]}>
          {schedule.label ? `${schedule.label} ${schedule.value}` : schedule.value}
        </ChatText>
      </View>
    );
  }

  return (
    <View style={styles.scheduleBox}>
      <Clock size={20} color={accent.foreground} strokeWidth={1.75} />
      <View style={styles.scheduleText}>
        {schedule.label ? (
          <ChatText variant="bodyXSmall" color="textSecondary">
            {schedule.label}
          </ChatText>
        ) : null}
        <ChatText variant="labelMedium">{schedule.value}</ChatText>
      </View>
    </View>
  );
}

/* --------------------------------- Contact -------------------------------- */

export interface ContactInfoProps {
  name: string;
  address?: string;
  phone?: string;
  /** Shown between the name and the address, as in the pickup card. */
  schedule?: SchedulePayload;
  tone?: Tone;
}

export function ContactInfo({ name, address, phone, schedule, tone }: ContactInfoProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.item}>
      <ChatText variant="titleSmall">{name}</ChatText>
      {schedule ? <ScheduleInfo schedule={schedule} variant="inline" tone={tone} /> : null}
      {address ? (
        <View style={styles.inlineRow}>
          <MapPin size={16} color={colors.textSecondary} strokeWidth={2} />
          <ChatText variant="bodySmall" color="textSecondary" style={styles.fill}>
            {address}
          </ChatText>
        </View>
      ) : null}
      {phone ? (
        <View style={styles.inlineRow}>
          <Phone size={16} color={colors.textSecondary} strokeWidth={2} />
          <ChatText variant="bodySmall" color="textSecondary" selectable style={styles.fill}>
            {phone}
          </ChatText>
        </View>
      ) : null}
    </View>
  );
}

/* --------------------------- Status badge / notice ------------------------ */

export interface CommerceStatusBadgeProps {
  outcome: OrderOutcome;
  /** Replaces the default copy for this outcome. */
  label?: string;
}

/** Outcome notice for an order: tone, icon and copy come from `ORDER_OUTCOMES`. */
export function CommerceStatusBadge({ outcome, label }: CommerceStatusBadgeProps) {
  const meta = ORDER_OUTCOMES[outcome];
  return <StatusBadge label={label ?? meta.label} tone={meta.tone} icon={meta.icon} />;
}

export interface CommerceInfoNoticeProps {
  text: string;
}

export function CommerceInfoNotice({ text }: CommerceInfoNoticeProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.topRow}>
      <Info size={16} color={colors.textSecondary} strokeWidth={2} />
      <ChatText variant="bodyXSmall" color="textSecondary" style={styles.fill}>
        {text}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    inlineRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.xs },
    hug: { alignSelf: 'flex-start' },
    fill: { flex: 1 },
    shrink: { flexShrink: 1 },
    pressed: { opacity: 0.6 },
    struck: { textDecorationLine: 'line-through' },
    priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm },
    rule: { height: StyleSheet.hairlineWidth * 2 },
    item: { gap: theme.spacing.xs },
    itemList: { gap: theme.spacing.lg },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.lg,
    },
    note: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    noteIcon: { marginTop: theme.spacing.xxs },
    reference: {
      borderStartWidth: 2,
      borderRadius: theme.radius.md,
      padding: theme.spacing.lg,
      gap: theme.spacing.sm,
    },
    referenceTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    referenceText: { flex: 1, gap: theme.spacing.xs },
    scheduleBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceDim,
    },
    scheduleText: { flex: 1, gap: theme.spacing.xxs },
  });
