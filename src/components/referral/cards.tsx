import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BookUser,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Gift,
  Landmark,
  MessageCircle,
  MessageSquareText,
  Smartphone,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { ChatText } from '../chat/primitives/ChatText';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../theme/theme';
import { formatRelative, formatShortDate } from '../../utils/referralFormat';
import type { InviteChannel, NotificationKind, PayoutMethod, Referral, Reward } from '../../utils/referralModel';
import {
  DAILY_INVITE_LIMIT,
  PAYOUT_MINIMUM,
  REWARD_AMOUNT,
  formatNpr,
  maskAccount,
  maskPhone,
  type DailyLimit,
  type EarningsSummary,
  type PayoutEligibility,
  type PayoutMethodKind,
} from '../../utils/referralRules';
import { AnimatedProgress, PressableScale } from './motion';
import { Button, Card } from './primitives';
import { HERO_ILLUSTRATION } from './theme';
import { ExpiryIndicator, REWARD_STATUS_META, ReferralStatusChip, RewardStatusChip, StageTracker } from './status';

// ---------------------------------------------------------------------------
// Illustration
// ---------------------------------------------------------------------------

/**
 * A small storefront with an approval badge — a practical, local-shop visual
 * (no confetti). `palette="hero"` recolours it for the purple Refer & Earn hero.
 */
export function ShopIllustration({ size = 88, palette = 'brand' }: { size?: number; palette?: 'brand' | 'hero' }) {
  const { colors } = useTheme();
  const hero = palette === 'hero';
  const c = hero
    ? {
        halo: HERO_ILLUSTRATION.halo,
        body: HERO_ILLUSTRATION.body,
        awning: 'url(#shop-awning)',
        outline: HERO_ILLUSTRATION.outline,
        glass: HERO_ILLUSTRATION.glass,
      }
    : {
        halo: colors.accentPrimaryContainer,
        body: colors.surface,
        awning: colors.accentPrimary,
        outline: colors.accentPrimary,
        glass: colors.accentPrimaryContainer,
      };
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 88 88">
        {hero ? (
          <Defs>
            <LinearGradient id="shop-awning" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={HERO_ILLUSTRATION.awningFrom} />
              <Stop offset="1" stopColor={HERO_ILLUSTRATION.awningTo} />
            </LinearGradient>
          </Defs>
        ) : null}
        <Circle cx="44" cy="44" r="42" fill={c.halo} />
        <Rect x="18" y="38" width="44" height="30" rx="3" fill={c.body} stroke={c.outline} strokeWidth="2" />
        <Path d="M14 38 L20 24 H60 L66 38 Z" fill={c.awning} />
        <Path d="M14 38 h10.4 v3 a5.2 5.2 0 0 1 -10.4 0 Z M34.8 38 v3 a5.2 5.2 0 0 1 -10.4 0 v-3 Z M45.2 38 v3 a5.2 5.2 0 0 1 -10.4 0 v-3 Z M55.6 38 v3 a5.2 5.2 0 0 1 -10.4 0 v-3 Z M66 38 v3 a5.2 5.2 0 0 1 -10.4 0 v-3 Z" fill={c.body} stroke={c.outline} strokeWidth="1.5" />
        <Rect x="25" y="50" width="12" height="18" rx="1.5" fill={c.glass} stroke={c.outline} strokeWidth="1.5" />
        <Rect x="43" y="50" width="13" height="9" rx="1.5" fill={c.glass} stroke={c.outline} strokeWidth="1.5" />
        <Circle cx="66" cy="62" r="12" fill={colors.accentSuccess} />
        <Path d="M61.5 62.5 l3 3 l6 -6.5" stroke={colors.textOnAccent} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Home banner — two treatments (spec §5)
// ---------------------------------------------------------------------------

export interface ReferralHomeBannerProps {
  variant: 'compact' | 'promo';
  onOpen: () => void;
  onInvite: () => void;
  /** Optional earnings preview. */
  earned?: number;
  approved?: number;
}

export function ReferralHomeBanner({ variant, onOpen, onInvite, earned, approved }: ReferralHomeBannerProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const preview = earned !== undefined && earned > 0 && approved !== undefined;

  if (variant === 'compact') {
    return (
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Grow Briz. Earn rewards. Invite sellers to Briz and earn NPR 200 for every approved store.${preview ? ` ${formatNpr(earned)} earned, ${approved} approved sellers.` : ''} Opens Refer and Earn.`}
        testID="referral-banner-compact"
        style={({ pressed }) => [styles.compact, pressed && styles.pressed]}
      >
        <View style={styles.compactIcon}>
          <Gift size={22} color={colors.accentPrimary} strokeWidth={1.75} />
        </View>
        <View style={styles.flex}>
          <ChatText variant="titleSmall">Grow Briz. Earn rewards.</ChatText>
          <ChatText variant="bodyXSmall" color="textSecondary">
            {preview ? `${formatNpr(earned)} earned · ${approved} approved sellers` : 'Earn NPR 200 for every approved store.'}
          </ChatText>
        </View>
        <View style={styles.compactCta}>
          <ChatText variant="labelMedium" color="accentPrimary">
            Invite a seller
          </ChatText>
          <ChevronRight size={16} color={colors.accentPrimary} strokeWidth={2.25} />
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.promo} testID="referral-banner-promo">
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Grow Briz. Earn rewards. Invite sellers to Briz and earn NPR 200 for every approved store.${preview ? ` ${formatNpr(earned)} earned, ${approved} approved sellers.` : ''} Opens Refer and Earn.`}
        testID="referral-banner-promo-open"
        style={({ pressed }) => [styles.promoOpen, pressed && styles.pressed]}
      >
        <View style={styles.promoTop}>
          <View style={[styles.flex, styles.gap6]}>
            <View style={styles.amountPill}>
              <ChatText variant="labelMedium" color="accentPrimary">
                {formatNpr(REWARD_AMOUNT)} per approved store
              </ChatText>
            </View>
            <ChatText variant="titleLarge">Grow Briz. Earn rewards.</ChatText>
            <ChatText variant="bodySmall" color="textSecondary">
              Invite sellers to Briz and earn NPR 200 for every approved store.
            </ChatText>
          </View>
          <ShopIllustration size={84} palette="hero" />
        </View>
        {preview ? (
          <View style={styles.promoStats}>
            <View style={styles.flex}>
              <ChatText variant="labelLarge">{formatNpr(earned)}</ChatText>
              <ChatText variant="bodyXSmall" color="textSecondary">
                earned
              </ChatText>
            </View>
            <View style={styles.vr} />
            <View style={styles.flex}>
              <ChatText variant="labelLarge">{approved}</ChatText>
              <ChatText variant="bodyXSmall" color="textSecondary">
                approved sellers
              </ChatText>
            </View>
          </View>
        ) : null}
      </Pressable>
      <Button label="Invite a seller" trailingIcon={ArrowRight} onPress={onInvite} size="md" testID="referral-banner-invite" />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Dashboard cards
// ---------------------------------------------------------------------------

export function ReferralHeroCard({ onInvite, children }: { onInvite: () => void; children?: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  const steps = [
    { title: 'Invite', body: 'Send an invitation to a seller' },
    { title: 'Get approved', body: 'The seller joins Briz and completes verification' },
    { title: 'Earn', body: 'Receive NPR 200 after their store is approved' },
  ];
  return (
    <Card style={styles.hero} testID="referral-hero">
      <View style={styles.heroTop}>
        <View style={[styles.flex, styles.gap6]}>
          <ChatText style={styles.heroTitle} accessibilityRole="header">
            Earn NPR 200 for every seller you bring to Briz
          </ChatText>
          <ChatText variant="body" color="textSecondary">
            Invite local sellers. Once their store is approved, you earn NPR 200.
          </ChatText>
        </View>
        <ShopIllustration size={72} />
      </View>
      <View style={styles.steps} accessibilityRole="list">
        {steps.map((step, index) => (
          <View key={step.title} style={styles.step} accessible accessibilityLabel={`Step ${index + 1}, ${step.title}. ${step.body}`}>
            <ChatText variant="titleSmall">{step.title}</ChatText>
            <ChatText variant="bodyXSmall" color="textSecondary">
              {step.body}
            </ChatText>
          </View>
        ))}
      </View>
      {children}
      <Button label="Invite a seller" trailingIcon={ArrowRight} onPress={onInvite} testID="dashboard-invite" />
    </Card>
  );
}

/** Earned / Processing / Paid — the three money states, each with its own icon and label. */
export function EarningsSummaryCards({ earnings, onPress }: { earnings: EarningsSummary; onPress?: () => void }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const items = [
    { status: 'earned' as const, label: 'Earned', amount: earnings.earned, hint: 'Waiting for payout' },
    { status: 'processing' as const, label: 'Processing', amount: earnings.processing, hint: 'Being paid' },
    { status: 'paid' as const, label: 'Paid', amount: earnings.paid, hint: 'Paid to you' },
  ];
  return (
    <View style={styles.earningsRow} testID="earnings-summary">
      {items.map(({ status, label, amount, hint }) => {
        const meta = REWARD_STATUS_META[status];
        const { foreground, container } = getToneColors(colors, meta.tone);
        const Icon = meta.icon;
        return (
          <Pressable
            key={status}
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole={onPress ? 'button' : undefined}
            accessibilityLabel={`${label}: ${formatNpr(amount)}. ${hint}`}
            style={({ pressed }) => [styles.earningsCard, pressed && styles.pressed]}
            testID={`earnings-${status}`}
          >
            <View style={[styles.earningsIcon, { backgroundColor: container }]}>
              <Icon size={16} color={foreground} strokeWidth={2} />
            </View>
            <ChatText variant="bodyXSmall" color="textSecondary">
              {label}
            </ChatText>
            <ChatText variant="labelLarge" numberOfLines={1} adjustsFontSizeToFit>
              {formatNpr(amount)}
            </ChatText>
            <ChatText variant="caption" color="textSecondary" numberOfLines={2}>
              {hint}
            </ChatText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ReferralSummaryCard({ total, inProgress, approved, onPress }: { total: number; inProgress: number; approved: number; onPress?: () => void }) {
  const styles = useThemedStyles(createStyles);
  const stats = [
    { label: 'Total invited', value: total },
    { label: 'In progress', value: inProgress },
    { label: 'Approved', value: approved },
  ];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${total} invited, ${inProgress} in progress, ${approved} approved. View my referrals`}
      style={({ pressed }) => [styles.summary, pressed && styles.pressed]}
      testID="referral-summary"
    >
      {stats.map((stat, index) => (
        <View key={stat.label} style={[styles.summaryCell, index > 0 && styles.summaryDivider]}>
          <ChatText variant="display">{stat.value}</ChatText>
          <ChatText variant="bodyXSmall" color="textSecondary">
            {stat.label}
          </ChatText>
        </View>
      ))}
    </Pressable>
  );
}

/** Payout threshold progress, with the copy from spec §6 / §13. */
export function PayoutProgressCard({
  eligibility,
  onViewDetails,
  variant = 'dashboard',
}: {
  eligibility: PayoutEligibility;
  onViewDetails?: () => void;
  variant?: 'dashboard' | 'earnings';
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { eligible, balance, remaining, progress } = eligibility;
  return (
    <Card tone={eligible ? 'success' : undefined} testID="payout-progress">
      <View style={styles.rowBetween}>
        <ChatText variant="title" accessibilityRole="header" style={styles.flex}>
          {eligible
            ? "You're eligible for payout"
            : variant === 'dashboard'
              ? `You're ${formatNpr(remaining)} away from payout`
              : 'Payout eligibility'}
        </ChatText>
        {eligible ? <BadgeCheck size={22} color={colors.accentSuccess} strokeWidth={2} /> : null}
      </View>
      <View style={styles.gap6}>
        <View style={styles.rowBetween}>
          <ChatText variant="labelLarge">
            {formatNpr(balance)} / {formatNpr(PAYOUT_MINIMUM)}
          </ChatText>
          <ChatText variant="bodyXSmall" color="textSecondary">
            Minimum payout
          </ChatText>
        </View>
        <AnimatedProgress
          progress={progress}
          height={8}
          color={eligible ? colors.accentSuccess : colors.accentPrimary}
          accessibilityLabel={`Payout progress: ${formatNpr(balance)} of ${formatNpr(PAYOUT_MINIMUM)}`}
        />
      </View>
      <ChatText variant="bodySmall" color="textSecondary">
        {eligible
          ? 'Your earned balance has reached the minimum. Payouts are processed by the Briz team.'
          : variant === 'dashboard'
            ? `Earn ${formatNpr(remaining)} more to become eligible for payout.`
            : `You're ${formatNpr(remaining)} away from payout eligibility. Your rewards accumulate until you reach the minimum payout balance.`}
      </ChatText>
      {eligible && onViewDetails ? (
        <Button label="View payout details" variant="success" onPress={onViewDetails} testID="view-payout-details" />
      ) : null}
    </Card>
  );
}

export function DailyInviteLimit({ limit }: { limit: DailyLimit }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const tone = limit.reached ? colors.accentDanger : limit.remaining === 1 ? colors.accentWarning : colors.accentPrimary;
  return (
    <View style={styles.limit} testID="daily-limit">
      <View style={styles.rowBetween}>
        <ChatText variant="bodyXSmall" color="textSecondary" style={styles.tabular}>
          {limit.used} of {limit.limit} invites used today
        </ChatText>
        <ChatText variant="labelMedium" style={[styles.tabular, { color: tone }]}>
          {limit.reached ? 'Limit reached' : `${limit.remaining} invite${limit.remaining === 1 ? '' : 's'} remaining`}
        </ChatText>
      </View>
      <View style={styles.limitDots} accessible accessibilityRole="progressbar" accessibilityLabel={`${limit.used} of ${DAILY_INVITE_LIMIT} invites used today`} accessibilityValue={{ min: 0, max: limit.limit, now: limit.used }}>
        {Array.from({ length: limit.limit }, (_, index) => (
          <View key={index} style={[styles.limitDot, { backgroundColor: index < limit.used ? tone : colors.outline }]} />
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

/**
 * One short, human-friendly remark for the My Referrals list (§6 & §8).
 * Never exposes internal system jargon or multi-stage timelines on cards.
 */
export function getReferralStatusLine(referral: Referral, _reward?: Reward, _now?: Date): string {
  switch (referral.state) {
    case 'invited':
    case 'app_installed':
      return "Seller hasn't completed registration yet";
    case 'registered':
      return 'Seller is setting up their store';
    case 'verification':
      return 'Waiting for seller approval';
    case 'approved':
      return `+ ${formatNpr(REWARD_AMOUNT)} earned`;
    case 'rejected':
      return "Seller wasn't approved";
    case 'expired':
      return 'Invitation expired';
    case 'not_eligible':
      return "This referral doesn't qualify";
  }
}

/**
 * One referral card/row (§6): displays only seller/shop name (or masked phone),
 * simple status label, one short relevant message, and reward amount when earned.
 */
export function ReferralRow({
  referral,
  reward,
  now,
  onPress,
  grouped,
  last,
}: {
  referral: Referral;
  reward?: Reward;
  now: Date;
  onPress: () => void;
  grouped?: boolean;
  last?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createRowStyles);
  const title = referral.shopName ?? referral.sellerName ?? maskPhone(referral.phone);
  const remark = getReferralStatusLine(referral, reward, now);
  const approved = referral.state === 'approved';
  const statusLabel =
    referral.state === 'approved'
      ? 'Approved'
      : referral.state === 'rejected'
        ? 'Rejected'
        : referral.state === 'expired'
          ? 'Expired'
          : referral.state === 'not_eligible'
            ? 'Not eligible'
            : 'In progress';
  const statusColor =
    approved ? 'accentSuccess' : referral.state === 'rejected' ? 'accentDanger' : referral.state === 'expired' || referral.state === 'not_eligible' ? 'textSecondary' : 'accentPrimary';

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. Status: ${statusLabel}. ${remark}. View details`}
      testID={`referral-card-${referral.id}`}
      style={grouped ? [styles.groupedRow, !last && styles.groupedDivider] : styles.card}
      pressedStyle={styles.pressed}
      scaleTo={grouped ? 0.985 : 0.98}
    >
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <ChatText variant="titleSmall" numberOfLines={1} style={styles.flex}>
            {title}
          </ChatText>
          <ChatText variant="labelSmall" color={statusColor}>
            {statusLabel}
          </ChatText>
        </View>
        <ChatText
          variant={approved ? 'labelMedium' : 'bodyXSmall'}
          color={approved ? 'accentSuccess' : 'textSecondary'}
          numberOfLines={2}
          style={approved ? styles.tabular : undefined}
        >
          {remark}
        </ChatText>
      </View>
      <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
    </PressableScale>
  );
}

const createRowStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    tabular: { fontVariant: ['tabular-nums'] },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 68,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    groupedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 68,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      backgroundColor: theme.colors.surface,
    },
    groupedDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outline,
    },
    pressed: { backgroundColor: theme.colors.surfaceContainer },
    text: { flex: 1, gap: theme.spacing.xxs },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  });

export function ReferralListCard({
  referral,
  reward,
  now,
  onPress,
}: {
  referral: Referral;
  reward?: Reward;
  now: Date;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const title = referral.shopName ?? referral.sellerName ?? maskPhone(referral.phone);
  const rewardLine =
    referral.state === 'approved'
      ? reward?.status === 'cancelled'
        ? 'Reward cancelled'
        : `${formatNpr(REWARD_AMOUNT)} earned`
      : referral.state === 'rejected' || referral.state === 'expired' || referral.state === 'not_eligible'
        ? 'No reward earned'
        : 'Reward earned after approval.';
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. Invited ${formatShortDate(referral.invitedAt)}. View details`}
      testID={`referral-card-${referral.id}`}
      style={styles.listCard}
      pressedStyle={styles.listCardPressed}
      scaleTo={0.985}
    >
      <View style={styles.rowBetween}>
        <View style={styles.flex}>
          <ChatText variant="title" numberOfLines={1}>
            {title}
          </ChatText>
          {referral.shopName || referral.sellerName ? (
            <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
              {referral.sellerName && referral.shopName ? `${referral.sellerName} · ` : ''}
              {maskPhone(referral.phone)}
            </ChatText>
          ) : null}
        </View>
        <ReferralStatusChip state={referral.state} />
      </View>
      <StageTracker state={referral.state} history={referral.history} />
      <View style={styles.listFoot}>
        <View style={[styles.flex, styles.gap2]}>
          <ChatText variant="bodyXSmall" color="textSecondary">
            Invited {formatShortDate(referral.invitedAt)}
          </ChatText>
          <ExpiryIndicator invitedAt={referral.invitedAt} state={referral.state} now={now} />
        </View>
        <View style={styles.listReward}>
          {reward ? <RewardStatusChip status={reward.status} size="sm" /> : null}
          <ChatText variant="bodyXSmall" color={referral.state === 'approved' && reward?.status !== 'cancelled' ? 'accentSuccess' : 'textSecondary'} style={styles.right}>
            {rewardLine}
          </ChatText>
        </View>
      </View>
      <View style={styles.viewDetails}>
        <ChatText variant="titleSmall" color="accentPrimary">
          View details
        </ChatText>
        <ChevronRight size={16} color={colors.accentPrimary} strokeWidth={2} />
      </View>
    </PressableScale>
  );
}

export function RewardHistoryRow({
  reward,
  title,
  onPress,
  last,
  reference,
}: {
  reward: Reward;
  title: string;
  onPress?: () => void;
  last?: boolean;
  /** Transaction reference once paid. */
  reference?: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${title}, approved ${formatShortDate(reward.earnedAt)}, plus ${formatNpr(reward.amount)}, ${reward.status}`}
      testID={`reward-row-${reward.referralId}`}
      style={({ pressed }) => [styles.rewardRow, !last && styles.rowDivider, pressed && styles.pressed]}
    >
      <View style={[styles.flex, styles.gap2]}>
        <ChatText variant="titleSmall" numberOfLines={1}>
          {title}
        </ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary">
          Approved {formatShortDate(reward.earnedAt)}
          {reward.status === 'paid' && reward.paidAt ? ` · Paid ${formatShortDate(reward.paidAt)}` : ''}
          {reward.status === 'processing' && reward.processingAt ? ` · Since ${formatShortDate(reward.processingAt)}` : ''}
        </ChatText>
        {reward.status === 'paid' && reference ? (
          <ChatText variant="bodyXSmall" color="textSecondary" selectable>
            Ref. {reference}
          </ChatText>
        ) : null}
        {reward.status === 'cancelled' && reward.cancelReason ? (
          <ChatText variant="bodyXSmall" color="accentDanger">
            {reward.cancelReason}
          </ChatText>
        ) : null}
      </View>
      <View style={styles.rewardRight}>
        <ChatText variant="labelLarge" style={reward.status === 'cancelled' ? styles.strike : undefined}>
          + {formatNpr(reward.amount)}
        </ChatText>
        <RewardStatusChip status={reward.status} size="sm" />
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export function getNotificationCopy(kind: NotificationKind, seller: string): { title: string; body: string } {
  switch (kind) {
    case 'installed':
      return { title: 'Your referral installed Briz', body: `${seller} installed Briz. They're one step closer to joining.` };
    case 'registered':
      return { title: 'Your referral registered', body: `${seller} has created their Briz account.` };
    case 'verification':
      return { title: 'Your referral is under verification', body: `${seller} submitted their documents. Briz is reviewing their store.` };
    case 'approved':
      return { title: 'You earned NPR 200', body: `${seller}'s store has been approved. Your reward is now added to your earnings.` };
    case 'rejected':
      return { title: 'Referral update', body: `${seller}'s store wasn't approved. No reward was earned.` };
    case 'expired':
      return { title: 'Your referral expired', body: `${seller}'s referral expired after 7 days. You can invite another seller.` };
    case 'payout_sent':
      return { title: 'Your payout has been sent', body: 'Your referral rewards have been paid. Check your payout details for the transaction reference.' };
    case 'payout_rejected':
      return { title: 'Withdrawal rejected', body: 'Briz couldn’t send your withdrawal. The amount is back in your balance — see the remarks in Withdrawals.' };
  }
}

const NOTIFICATION_STATE: Record<NotificationKind, Parameters<typeof ReferralStatusChip>[0]['state'] | 'payout'> = {
  installed: 'app_installed',
  registered: 'registered',
  verification: 'verification',
  approved: 'approved',
  rejected: 'rejected',
  expired: 'expired',
  payout_sent: 'payout',
  payout_rejected: 'payout',
};

export function NotificationCard({
  kind,
  seller,
  at,
  read,
  now,
  onPress,
  testID,
}: {
  kind: NotificationKind;
  seller: string;
  at: string;
  read: boolean;
  now: Date;
  onPress: () => void;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { title, body } = getNotificationCopy(kind, seller);
  const state = NOTIFICATION_STATE[kind];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${read ? '' : 'Unread. '}${title} ${body}`}
      testID={testID}
      style={({ pressed }) => [styles.notification, !read && styles.notificationUnread, pressed && styles.pressed]}
    >
      <View style={[styles.notificationIcon, { backgroundColor: kind === 'approved' || kind === 'payout_sent' ? colors.accentSuccessContainer : colors.surfaceContainer }]}>
        {kind === 'payout_sent' ? (
          <Wallet size={20} color={colors.accentSuccess} strokeWidth={1.75} />
        ) : kind === 'approved' ? (
          <Gift size={20} color={colors.accentSuccess} strokeWidth={1.75} />
        ) : (
          <Bell size={20} color={colors.textSecondary} strokeWidth={1.75} />
        )}
      </View>
      <View style={[styles.flex, styles.gap2]}>
        <View style={styles.rowBetween}>
          <ChatText variant="titleSmall" style={styles.flex}>
            {title}
          </ChatText>
          {read ? null : <View style={styles.unreadDot} aria-hidden />}
        </View>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {body}
        </ChatText>
        <View style={styles.notificationFoot}>
          {state === 'payout' ? <RewardStatusChip status="paid" size="sm" /> : <ReferralStatusChip state={state} size="sm" />}
          <ChatText variant="caption" color="textSecondary">
            {formatRelative(at, now)}
          </ChatText>
        </View>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Payout methods
// ---------------------------------------------------------------------------

/**
 * Payout methods are data, not hard-coded UI: add, rename or retire an entry
 * here and every screen (selector, summaries, admin) follows.
 */
export const PAYOUT_METHODS: readonly { kind: PayoutMethodKind; label: string; description: string; icon: LucideIcon; numberLabel: string }[] = [
  { kind: 'esewa', label: 'eSewa', description: 'Digital wallet', icon: Smartphone, numberLabel: 'eSewa ID (mobile number)' },
  { kind: 'khalti', label: 'Khalti', description: 'Digital wallet', icon: Wallet, numberLabel: 'Khalti ID (mobile number)' },
  { kind: 'bank', label: 'Bank transfer', description: 'Any bank in Nepal', icon: Landmark, numberLabel: 'Account number' },
];

export function getMethodLabel(kind: PayoutMethodKind): string {
  return PAYOUT_METHODS.find((method) => method.kind === kind)?.label ?? kind;
}

export function describeMethod(method: Pick<PayoutMethod, 'kind' | 'accountNumber' | 'bankName'>): string {
  return method.kind === 'bank'
    ? `${method.bankName ?? 'Bank'} · ${maskAccount(method.accountNumber)}`
    : `${getMethodLabel(method.kind)} · ${maskPhone(method.accountNumber)}`;
}

export function PayoutMethodCard({
  kind,
  selected,
  onPress,
}: {
  kind: PayoutMethodKind;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const method = PAYOUT_METHODS.find((item) => item.kind === kind);
  if (!method) return null;
  const Icon = method.icon;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${method.label}, ${method.description}`}
      testID={`method-${kind}`}
      style={({ pressed }) => [styles.methodCard, selected && { borderColor: colors.accentPrimary, backgroundColor: colors.accentPrimaryContainer }, pressed && styles.pressed]}
    >
      <View style={[styles.methodIcon, selected && { backgroundColor: colors.surface }]}>
        <Icon size={22} color={selected ? colors.accentPrimary : colors.textPrimary} strokeWidth={1.75} />
      </View>
      <View style={styles.flex}>
        <ChatText variant="titleSmall">{method.label}</ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {method.description}
        </ChatText>
      </View>
      <View style={[styles.radio, selected && { borderColor: colors.accentPrimary }]}>{selected ? <View style={styles.radioInner} /> : null}</View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Invite controls
// ---------------------------------------------------------------------------

export function ChannelSelector({ value, onChange }: { value: InviteChannel; onChange: (channel: InviteChannel) => void }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const options: { id: InviteChannel; label: string; hint: string; icon: LucideIcon }[] = [
    { id: 'whatsapp', label: 'WhatsApp', hint: 'Longer message with your link', icon: MessageCircle },
    { id: 'sms', label: 'SMS', hint: 'Short text with your link', icon: MessageSquareText },
  ];
  return (
    <View style={styles.channels} accessibilityRole="radiogroup" accessibilityLabel="Invitation channel">
      {options.map((option) => {
        const selected = option.id === value;
        const Icon = option.icon;
        return (
          <PressableScale
            key={option.id}
            onPress={() => onChange(option.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${option.label}. ${option.hint}`}
            testID={`channel-${option.id}`}
            containerStyle={styles.channelContainer}
            scaleTo={0.98}
            style={[styles.channel, selected && { borderColor: colors.accentPrimary, backgroundColor: colors.accentPrimaryContainer }]}
            pressedStyle={!selected ? styles.channelPressed : undefined}
          >
            <View style={styles.rowBetween}>
              <Icon size={22} color={selected ? colors.accentPrimary : colors.textPrimary} strokeWidth={1.75} />
              <View style={[styles.radio, selected && { borderColor: colors.accentPrimary }]}>{selected ? <View style={styles.radioInner} /> : null}</View>
            </View>
            <ChatText variant="titleSmall">{option.label}</ChatText>
            <ChatText variant="caption" color="textSecondary" numberOfLines={2}>
              {option.hint}
            </ChatText>
          </PressableScale>
        );
      })}
    </View>
  );
}

export function buildInviteMessage(channel: InviteChannel, referrerName: string, link: string): string {
  return channel === 'whatsapp'
    ? `Hi! I thought Briz could help your shop reach more customers nearby.\n\nJoin Briz to showcase your products and connect with local customers.\n\nDownload Briz here:\n${link}`
    : `${referrerName} invited you to join Briz and grow your shop online. Download the app here: ${link}`;
}

export function InviteMessagePreview({ channel, message, link, defaultOpen = false }: { channel: InviteChannel; message: string; link: string; defaultOpen?: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(defaultOpen);
  const parts = message.split(link);
  return (
    <View style={styles.preview} testID="message-preview">
      <Pressable onPress={() => setOpen((current) => !current)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.rowBetween} hitSlop={8}>
        <ChatText variant="bodySmall" style={styles.flex}>
          Message preview · {channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
        </ChatText>
        {open ? <ChevronUp size={18} color={colors.textSecondary} /> : <ChevronDown size={18} color={colors.textSecondary} />}
      </Pressable>
      {open ? (
        <View style={[styles.bubble, channel === 'whatsapp' ? styles.bubbleWa : styles.bubbleSms]}>
          <ChatText variant="body" selectable>
            {parts[0]}
            <ChatText variant="body" color="accentPrimary">
              {link}
            </ChatText>
            {parts[1]}
          </ChatText>
        </View>
      ) : null}
      <ChatText variant="caption" color="textSecondary">
        This link is unique to this invitation, so Briz can track the seller&apos;s progress for you.
      </ChatText>
    </View>
  );
}

export function ContactRow({ name, phone, note, onPress }: { name: string; phone: string; note?: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${maskPhone(phone)}`}
      testID={`contact-${phone}`}
      style={({ pressed }) => [styles.contact, pressed && styles.pressed]}
    >
      <View style={styles.contactAvatar}>
        <BookUser size={18} color={colors.textSecondary} strokeWidth={1.75} />
      </View>
      <View style={styles.flex}>
        <ChatText variant="bodySmall">{name}</ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {maskPhone(phone)}
          {note ? ` · ${note}` : ''}
        </ChatText>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Terms accordion
// ---------------------------------------------------------------------------

export function TermsAccordionItem({ index, title, body, defaultOpen }: { index: number; title: string; body: string; defaultOpen?: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <View style={styles.accordion}>
      <Pressable
        onPress={() => setOpen((current) => !current)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${index}. ${title}`}
        testID={`terms-${index}`}
        style={styles.accordionHead}
      >
        <ChatText variant="titleSmall" style={styles.flex}>
          {title}
        </ChatText>
        {open ? <ChevronUp size={18} color={colors.textSecondary} /> : <ChevronDown size={18} color={colors.textSecondary} />}
      </Pressable>
      {open ? (
        <ChatText variant="body" color="textSecondary" style={styles.accordionBody}>
          {body}
        </ChatText>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    tabular: { fontVariant: ['tabular-nums'] },
    gap2: { gap: theme.spacing.xxs },
    gap6: { gap: theme.spacing.sm },
    right: { textAlign: 'right' },
    strike: { textDecorationLine: 'line-through', color: theme.colors.textSecondary },
    pressed: { opacity: 0.85 },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md },
    rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outline },
    compact: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.accentPrimaryContainer,
      minHeight: 64,
    },
    compactIcon: {
      width: 40,
      height: 40,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    compactCta: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    promo: {
      padding: theme.spacing.xl,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      gap: theme.spacing.lg,
      boxShadow: theme.shadows.sm,
    },
    promoOpen: { gap: theme.spacing.lg },
    promoTop: { flexDirection: 'row', gap: theme.spacing.lg, alignItems: 'center' },
    amountPill: {
      alignSelf: 'flex-start',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xxs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    promoStats: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceDim,
    },
    vr: { width: 1, alignSelf: 'stretch', backgroundColor: theme.colors.outline },
    hero: { gap: theme.spacing.xl },
    heroTop: { flexDirection: 'row', gap: theme.spacing.lg, alignItems: 'flex-start' },
    heroTitle: { ...theme.typography.display, fontSize: 22, lineHeight: 28, color: theme.colors.textPrimary },
    steps: { flexDirection: 'row', gap: theme.spacing.md },
    step: {
      flex: 1,
      gap: theme.spacing.xxs,
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceDim,
    },
    earningsRow: { flexDirection: 'row', gap: theme.spacing.md },
    earningsCard: {
      flex: 1,
      gap: theme.spacing.xxs,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    earningsIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.xs },
    summary: {
      flexDirection: 'row',
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      paddingVertical: theme.spacing.lg,
    },
    summaryCell: { flex: 1, alignItems: 'center', gap: theme.spacing.xxs },
    summaryDivider: { borderLeftWidth: 1, borderLeftColor: theme.colors.outline },
    limit: { gap: theme.spacing.sm },
    limitDots: { flexDirection: 'row', gap: theme.spacing.xs },
    limitDot: { flex: 1, height: 6, borderRadius: 3 },
    listCard: {
      padding: theme.spacing.xl,
      gap: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    listCardPressed: { backgroundColor: theme.colors.surfaceContainer },
    listFoot: { flexDirection: 'row', gap: theme.spacing.md, alignItems: 'flex-start' },
    listReward: { alignItems: 'flex-end', gap: theme.spacing.xs, maxWidth: '50%' },
    viewDetails: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xxs,
      paddingTop: theme.spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outline,
    },
    rewardRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, paddingVertical: theme.spacing.lg, paddingHorizontal: theme.spacing.xl },
    rewardRight: { alignItems: 'flex-end', gap: theme.spacing.xs },
    notification: {
      flexDirection: 'row',
      gap: theme.spacing.lg,
      padding: theme.spacing.xl,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    notificationUnread: { backgroundColor: theme.colors.accentPrimaryContainer },
    notificationIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    notificationFoot: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, marginTop: theme.spacing.xs },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.colors.accentPrimary,
    },
    methodCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      minHeight: 64,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    methodIcon: {
      width: 40,
      height: 40,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radio: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: theme.colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.accentPrimary },
    channels: { flexDirection: 'row', gap: theme.spacing.md },
    channelContainer: { flex: 1 },
    channel: {
      flex: 1,
      gap: theme.spacing.xs,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    channelPressed: { backgroundColor: theme.colors.surfaceContainer },
    preview: {
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceDim,
      borderWidth: 1,
      borderColor: theme.colors.outline,
    },
    bubble: { padding: theme.spacing.lg, borderRadius: theme.radius.lg, maxWidth: '92%' },
    bubbleWa: { backgroundColor: theme.isDark ? '#1E3A2B' : '#DCF8C6', alignSelf: 'flex-end', borderTopRightRadius: theme.radius.xs },
    bubbleSms: { backgroundColor: theme.colors.surfaceContainer, alignSelf: 'flex-start', borderTopLeftRadius: theme.radius.xs },
    contact: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, minHeight: 56, paddingVertical: theme.spacing.xs },
    contactAvatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.colors.surfaceContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    accordion: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outline },
    accordionHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, minHeight: 52, paddingHorizontal: theme.spacing.xl },
    accordionBody: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.lg },
  });
