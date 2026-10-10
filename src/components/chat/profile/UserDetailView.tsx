import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Bell,
  BellOff,
  CalendarDays,
  ChevronRight,
  Clock,
  Flag,
  Image as ImageIcon,
  MapPin,
  Phone,
  Pin,
  Search,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { UserOrderSummary, UserProfile } from '../../../types/profile';
import type { MoneyFormatter } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';
import { OrderListItem } from './OrderListItem';

const ROLE_LABEL = { seller: 'Seller', customer: 'Customer' } as const;
/** Orders listed before "View all orders" takes over. */
const ORDER_PREVIEW_COUNT = 3;

export interface UserDetailViewProps {
  user: UserProfile;
  /** Orders between this person and the viewer, newest first. */
  orders: readonly UserOrderSummary[];
  /** Set while notifications are muted, e.g. "Until 6:00 PM". */
  mutedLabel?: string;
  /** One-line summary of the chat's pinned message, if there is one. */
  pinnedPreview?: string;
  blocked?: boolean;
  /** A report on this person is on file and under review. */
  reported?: boolean;
  /** Count of shared media, links and documents. */
  sharedCount?: number;
  formatMoney?: MoneyFormatter;
  topInset?: number;
  bottomInset?: number;
  onBack: () => void;
  onCall?: () => void;
  onSearchInChat?: () => void;
  /** Opens the mute options, or unmutes when already muted. */
  onPressMute: () => void;
  onPressPinned?: () => void;
  onPressOrder?: (orderId: string) => void;
  onViewAllOrders?: () => void;
  onPressShared?: () => void;
  onReadSafety?: () => void;
  onPressReport: () => void;
  /** Starts blocking, or unblocks when already blocked. */
  onPressBlock: () => void;
}

interface RowProps {
  icon: LucideIcon;
  label: string;
  /** Secondary line under the label. */
  detail?: string;
  /** Short value on the trailing side. */
  value?: string;
  destructive?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  testID?: string;
}

function Row({ icon: Icon, label, detail, value, destructive = false, disabled = false, onPress, testID }: RowProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const color = destructive ? colors.accentDanger : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ disabled }}
      testID={testID}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed, disabled && styles.rowDisabled]}
    >
      <Icon size={20} color={destructive ? colors.accentDanger : colors.textSecondary} strokeWidth={2} />
      <View style={styles.rowText}>
        <ChatText variant="bodySmall" style={{ color }}>
          {label}
        </ChatText>
        {detail ? (
          <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={2}>
            {detail}
          </ChatText>
        ) : null}
      </View>
      {value ? (
        <ChatText variant="bodyXSmall" color="textSecondary">
          {value}
        </ChatText>
      ) : null}
      {onPress && !destructive && !disabled ? (
        <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
      ) : null}
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.section}>
      <ChatText variant="labelMedium" color="textSecondary" style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </ChatText>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

interface QuickActionProps {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onPress: () => void;
  testID?: string;
}

function QuickAction({ icon: Icon, label, active = false, onPress, testID }: QuickActionProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      testID={testID}
      style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}
    >
      <View style={[styles.quickIcon, active && { backgroundColor: colors.accentPrimaryContainer }]}>
        <Icon size={20} color={active ? colors.accentPrimary : colors.textPrimary} strokeWidth={2} />
      </View>
      <ChatText variant="bodyXSmall" color="textSecondary">
        {label}
      </ChatText>
    </Pressable>
  );
}

/**
 * Detail page for the other person in a chat, seller or customer: who they
 * are, the orders you share, the chat's settings, and the safety controls.
 * Muted, pinned, reported and blocked are all shown as states on this page.
 */
export function UserDetailView({
  user,
  orders,
  mutedLabel,
  pinnedPreview,
  blocked = false,
  reported = false,
  sharedCount,
  formatMoney,
  topInset = 0,
  bottomInset = 0,
  onBack,
  onCall,
  onSearchInChat,
  onPressMute,
  onPressPinned,
  onPressOrder,
  onViewAllOrders,
  onPressShared,
  onReadSafety,
  onPressReport,
  onPressBlock,
}: UserDetailViewProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { participant } = user;
  const muted = mutedLabel !== undefined;
  const isSeller = user.role === 'seller';
  const shownOrders = orders.slice(0, ORDER_PREVIEW_COUNT);

  return (
    <View style={[styles.page, { paddingTop: topInset }]} testID="user-detail">
      <View style={styles.bar}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back to chat"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.textPrimary} strokeWidth={2} />
        </Pressable>
        <ChatText variant="title">{isSeller ? 'Seller details' : 'Customer details'}</ChatText>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: styles.content.paddingBottom + bottomInset }]}>
        <View style={styles.hero}>
          <View>
            <MessageAvatar name={participant.name} uri={participant.avatarUri} size={88} />
            {user.online && !blocked ? <View style={styles.presenceDot} /> : null}
          </View>
          <View style={styles.identity}>
            <View style={styles.nameRow}>
              <ChatText variant="titleLarge" numberOfLines={1} style={styles.name}>
                {participant.name}
              </ChatText>
              {user.verified ? (
                <BadgeCheck size={18} color={colors.accentPrimary} strokeWidth={2} accessibilityLabel="Verified" />
              ) : null}
            </View>
            <ChatText variant="bodySmall" color="textSecondary">
              {[ROLE_LABEL[user.role], blocked ? 'Blocked' : user.presence].filter(Boolean).join(' · ')}
            </ChatText>
          </View>

          <View style={styles.quickActions}>
            {onCall && !blocked ? <QuickAction icon={Phone} label="Call" onPress={onCall} /> : null}
            {onSearchInChat ? <QuickAction icon={Search} label="Search" onPress={onSearchInChat} /> : null}
            <QuickAction
              icon={muted ? BellOff : Bell}
              label={muted ? 'Unmute' : 'Mute'}
              active={muted}
              onPress={onPressMute}
              testID="user-detail-mute"
            />
          </View>
        </View>

        {blocked ? (
          <View style={styles.banner} testID="user-detail-blocked">
            <Ban size={18} color={colors.accentDanger} strokeWidth={2} />
            <ChatText variant="bodyXSmall" style={[styles.bannerText, { color: colors.accentDanger }]}>
              You blocked {participant.name}. You can’t message or call each other until you unblock them.
            </ChatText>
          </View>
        ) : null}

        {user.stats && user.stats.length > 0 ? (
          <View style={styles.stats}>
            {user.stats.map((stat) => (
              <View key={stat.id} style={styles.stat} accessible accessibilityLabel={`${stat.label}: ${stat.value}`}>
                <ChatText variant="title">{stat.value}</ChatText>
                <ChatText variant="bodyXSmall" color="textSecondary" style={styles.centered}>
                  {stat.label}
                </ChatText>
              </View>
            ))}
          </View>
        ) : null}

        <Section title={isSeller ? 'Your orders with this seller' : 'Orders from this customer'}>
          {shownOrders.length === 0 ? (
            <ChatText variant="bodySmall" color="textSecondary" style={styles.empty}>
              No orders yet. Orders placed in this chat will show up here.
            </ChatText>
          ) : (
            shownOrders.map((order) => (
              <OrderListItem
                key={order.orderId}
                order={order}
                formatMoney={formatMoney}
                onPress={onPressOrder ? () => onPressOrder(order.orderId) : undefined}
              />
            ))
          )}
          {onViewAllOrders && orders.length > 0 ? (
            <Pressable
              onPress={onViewAllOrders}
              accessibilityRole="button"
              style={({ pressed }) => [styles.viewAll, pressed && styles.rowPressed]}
            >
              <ChatText variant="labelMedium" color="accentPrimary">
                View all orders ({orders.length})
              </ChatText>
            </Pressable>
          ) : null}
        </Section>

        <Section title={isSeller ? 'Store information' : 'Customer information'}>
          {user.phone ? <Row icon={Phone} label={user.phone} detail="Phone" onPress={blocked ? undefined : onCall} /> : null}
          {user.location ? (
            <Row icon={MapPin} label={user.location} detail={isSeller ? 'Store location' : 'Delivery area'} />
          ) : null}
          {user.hours ? <Row icon={Clock} label={user.hours} detail="Opening hours" /> : null}
          {user.memberSince ? <Row icon={CalendarDays} label={user.memberSince} detail="On Briz since" /> : null}
        </Section>

        <Section title="This chat">
          <Row
            icon={Pin}
            label="Pinned message"
            detail={pinnedPreview ?? 'Nothing pinned'}
            onPress={pinnedPreview ? onPressPinned : undefined}
            testID="user-detail-pinned"
          />
          <Row
            icon={ImageIcon}
            label="Media, links and docs"
            value={sharedCount !== undefined ? String(sharedCount) : undefined}
            onPress={onPressShared}
          />
          <Row
            icon={muted ? BellOff : Bell}
            label="Notifications"
            value={muted ? `Muted · ${mutedLabel}` : 'On'}
            onPress={onPressMute}
            testID="user-detail-notifications"
          />
        </Section>

        <Section title="Safety">
          <Row
            icon={ShieldCheck}
            label="Deal safely"
            detail="How to confirm details and avoid scams"
            onPress={onReadSafety}
          />
          <Row
            icon={Flag}
            label={reported ? 'Reported' : `Report ${isSeller ? 'seller' : 'customer'}`}
            detail={reported ? 'Your report is under review' : undefined}
            destructive={!reported}
            disabled={reported}
            onPress={onPressReport}
            testID="user-detail-report"
          />
          <Row
            icon={Ban}
            label={blocked ? `Unblock ${isSeller ? 'seller' : 'customer'}` : `Block ${isSeller ? 'seller' : 'customer'}`}
            destructive={!blocked}
            onPress={onPressBlock}
            testID="user-detail-block"
          />
        </Section>
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: theme.colors.surfaceDim },
    bar: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, paddingHorizontal: theme.spacing.xs },
    back: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.pill,
    },
    pressed: { opacity: 0.6 },
    content: { gap: theme.spacing.xl, paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.xxxl },
    hero: { alignItems: 'center', gap: theme.spacing.lg, paddingTop: theme.spacing.md },
    presenceDot: {
      position: 'absolute',
      end: 2,
      bottom: 2,
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 3,
      borderColor: theme.colors.surfaceDim,
      backgroundColor: theme.colors.accentSuccess,
    },
    identity: { alignItems: 'center', gap: theme.spacing.xxs },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    name: { flexShrink: 1 },
    quickActions: { flexDirection: 'row', justifyContent: 'center', gap: theme.spacing.xxl },
    quickAction: { alignItems: 'center', gap: theme.spacing.xs, minWidth: 56 },
    quickIcon: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceContainer,
    },
    banner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.accentDangerContainer,
    },
    bannerText: { flex: 1 },
    stats: {
      flexDirection: 'row',
      paddingVertical: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surface,
    },
    stat: { flex: 1, alignItems: 'center', gap: theme.spacing.xxs, paddingHorizontal: theme.spacing.xs },
    centered: { textAlign: 'center' },
    section: { gap: theme.spacing.md },
    sectionTitle: { paddingHorizontal: theme.spacing.xs },
    card: { borderRadius: theme.radius.lg, backgroundColor: theme.colors.surface, overflow: 'hidden' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      minHeight: 48,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    rowPressed: { backgroundColor: theme.colors.surfaceContainer },
    rowDisabled: { opacity: 0.6 },
    rowText: { flex: 1, gap: theme.spacing.xxs },
    empty: { padding: theme.spacing.xl },
    viewAll: { minHeight: theme.layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  });
