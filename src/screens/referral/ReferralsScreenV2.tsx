import { ArrowUpRight, ChevronRight, CircleAlert, Clock, ReceiptText, UserPlus, Users } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { getMethodLabel } from '../../components/referral/cards';
import { GradientCard, ON_GRADIENT } from '../../components/referral/GradientCard';
import { AnimatedProgress, PressableScale } from '../../components/referral/motion';
import { ReferralStatusBadge } from '../../components/referral/status';
import { Button, IconButton, ScreenBody, ScreenHeader, StateBlock } from '../../components/referral/primitives';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { formatShortDate } from '../../utils/referralFormat';
import type { Referral, Reward } from '../../utils/referralModel';
import {
  PAYOUT_MINIMUM,
  REFERRAL_STATUS_LABELS,
  REFERRAL_STATUS_LINES,
  REWARD_AMOUNT,
  formatNpr,
  getBalanceCaption,
  getPayoutReadiness,
  getReferralStatus,
  getRewardOutcome,
  maskPhone,
} from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { ReferralDetailSheet } from './ReferralDetailScreen';
import { useReferralStore } from './ReferralStore';
import { CardAction } from './WithdrawalHistory';

/** One short line per card, the same wording as the detail page. */
function lineFor(referral: Referral): string {
  const status = getReferralStatus(referral.state);
  if (status !== 'verified') return REFERRAL_STATUS_LINES[status];
  const approved = referral.history.find((entry) => entry.stage === 'approved');
  return approved ? `Store approved ${formatShortDate(approved.at)}` : 'Store approved';
}

/** The reward outcome, shown on the card only once there's something to say about the money. */
function rewardFor(referral: Referral, reward: Reward | undefined): { text: string; tone: 'accentSuccess' | 'textSecondary' | 'accentDanger' } | null {
  const outcome = getRewardOutcome(referral.state, reward?.status);
  const amount = formatNpr(reward?.amount ?? REWARD_AMOUNT);
  switch (outcome) {
    case 'earned':
      return { text: `+${amount}`, tone: 'accentSuccess' };
    case 'processing':
      return { text: `+${amount} · Processing`, tone: 'accentSuccess' };
    case 'paid':
      return { text: `${amount} · Paid`, tone: 'textSecondary' };
    case 'cancelled':
      return { text: 'Reward cancelled', tone: 'accentDanger' };
    default:
      return null;
  }
}

/**
 * My referrals v2 — one plain earnings card (balance, Withdraw, totals, history), then
 * every referral as its own card, with a status chip, in one list.
 */
export function ReferralsScreenV2({ openId }: { openId?: string } = {}) {
  const nav = useReferralNav();
  // The referral open in the detail sheet. Opened from elsewhere (a link), closing goes back there.
  const [selected, setSelected] = useState<string | null>(openId ?? null);
  const closeDetail = () => {
    setSelected(null);
    if (openId) nav.pop();
  };
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { data, me, myReferrals, myRewards, earnings } = useReferralStore();

  const processing = data.payouts.find((payout) => payout.referrerId === me.id && payout.status === 'processing');
  const readiness = getPayoutReadiness(earnings.earned, true);
  const totalEarned = earnings.earned + earnings.processing + earnings.paid;
  const canWithdraw = !processing && readiness !== 'below_minimum';
  const hasHistory = data.payouts.some((payout) => payout.referrerId === me.id);
  const latest = data.payouts.filter((payout) => payout.referrerId === me.id).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  const lastRejected = latest?.status === 'rejected' ? latest : undefined;

  if (myReferrals.length === 0) {
    return (
      <>
        <ScreenHeader title="My referrals" onBack={nav.pop} />
        <ScreenBody testID="referrals-empty" centered>
          <StateBlock icon={Users} tone="primary" title="No referrals yet" message="Invite your first seller and earn NPR 200 when they get approved.">
            <Button label="Invite seller" icon={UserPlus} onPress={() => nav.push({ name: 'invite' })} />
          </StateBlock>
        </ScreenBody>
      </>
    );
  }

  // A pending or rejected withdrawal gets its own callout card below the balance.
  const callout = processing ?? lastRejected;
  // One line under the balance. One payout at a time: while one is pending, a balance
  // that has reached the minimum says it's waiting; a rejection's callout speaks for itself.
  const balance = getBalanceCaption(earnings.earned, processing?.amount, totalEarned);
  const caption = lastRejected && !processing ? undefined : balance.text;

  return (
    <>
      <ScreenHeader
        title="My referrals"
        onBack={nav.pop}
        right={<IconButton icon={UserPlus} label="Invite a seller" onPress={() => nav.push({ name: 'invite' })} testID="referrals-invite" />}
      />
      <ScreenBody testID="referrals">
        {/* Earnings: balance, why, the one action, then the totals and history — one card. */}
        <GradientCard style={styles.earnings} testID="referrals-earnings">
          {/* Balance on the left, the one action top-right — always there, so it never moves. */}
          <View style={styles.head}>
            <View style={styles.top}>
              <View style={styles.balance}>
                <ChatText variant="bodySmall" style={styles.soft}>
                  Available to withdraw
                </ChatText>
                <ChatText style={styles.amount} testID="summary-available">
                  {formatNpr(earnings.earned)}
                </ChatText>
              </View>
              {hasHistory ? (
                // After the first payout, withdrawals are requested from the history page.
                <CardAction
                  label="History"
                  icon={ReceiptText}
                  tone="quiet"
                  onPress={() => nav.push({ name: 'payoutDetails' })}
                  accessibilityLabel="Withdrawal history"
                  testID="open-withdrawals"
                />
              ) : (
                // First payout: Withdraw, inert until the balance reaches the minimum.
                <CardAction
                  label="Withdraw"
                  icon={ArrowUpRight}
                  onPress={() => nav.push({ name: 'withdraw' })}
                  disabled={!canWithdraw}
                  accessibilityLabel={canWithdraw ? `Withdraw ${formatNpr(earnings.earned)}` : `Withdraw, available from ${formatNpr(PAYOUT_MINIMUM)}`}
                  testID="withdraw"
                />
              )}
            </View>
            {caption ? (
              <ChatText variant="bodySmall" style={balance.waiting ? styles.light : styles.soft} testID="withdraw-caption">
                {caption}
              </ChatText>
            ) : null}
          </View>

          {balance.showProgress && caption ? (
            <AnimatedProgress
              progress={Math.min(1, earnings.earned / PAYOUT_MINIMUM)}
              color={ON_GRADIENT.text}
              trackColor={ON_GRADIENT.track}
              height={6}
              accessibilityLabel={`${formatNpr(earnings.earned)} of ${formatNpr(PAYOUT_MINIMUM)} needed to withdraw`}
            />
          ) : null}

          <View style={styles.stats}>
            <View style={styles.stat}>
              <ChatText variant="bodyXSmall" style={styles.soft}>
                Total earned
              </ChatText>
              <ChatText variant="titleSmall" style={[styles.tabular, styles.light]} testID="summary-total">
                {formatNpr(totalEarned)}
              </ChatText>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <ChatText variant="bodyXSmall" style={styles.soft}>
                Withdrawn
              </ChatText>
              <ChatText variant="titleSmall" style={[styles.tabular, styles.light]} testID="summary-withdrawn">
                {formatNpr(earnings.paid)}
              </ChatText>
            </View>
          </View>
        </GradientCard>

        {/* Where the last withdrawal stands, as its own card: pending or rejected. Opens the history. */}
        {callout ? (
          <PressableScale
            onPress={() => nav.push({ name: 'payoutDetails' })}
            accessibilityRole="button"
            testID={processing ? 'withdraw-status' : 'withdraw-rejected'}
            style={[styles.callout, processing ? styles.calloutInfo : styles.calloutDanger]}
            pressedStyle={styles.calloutPressed}
            scaleTo={0.985}
          >
            <View style={styles.calloutIcon}>
              {processing ? (
                <Clock size={18} color={colors.accentWarning} strokeWidth={2.25} />
              ) : (
                <CircleAlert size={18} color={colors.accentDanger} strokeWidth={2.25} />
              )}
            </View>
            <View style={styles.calloutText}>
              <ChatText variant="titleSmall">
                {processing
                  ? `${formatNpr(callout.amount)} on its way to ${callout.method.bankName ?? getMethodLabel(callout.method.kind)}`
                  : `Withdrawal of ${formatNpr(callout.amount)} rejected`}
              </ChatText>
              <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={3}>
                {processing
                  ? "Briz is sending it. We'll notify you with the transaction reference once it's paid."
                  : `The amount is back in your balance. ${callout.remarks ?? ''}`.trim()}
              </ChatText>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
          </PressableScale>
        ) : null}

        {/* One list, newest first. Each referral is its own card with its status. */}
        <View style={styles.list} testID="referrals-list">
          <ChatText variant="titleSmall" color="textSecondary" style={styles.listTitle} accessibilityRole="header">
            Your referrals · {myReferrals.length}
          </ChatText>
          {myReferrals.map((referral) => {
            const reward = myRewards.find((item) => item.referralId === referral.id);
            const name = referral.shopName ?? referral.sellerName ?? maskPhone(referral.phone);
            const line = lineFor(referral);
            const money = rewardFor(referral, reward);
            return (
              <PressableScale
                key={referral.id}
                onPress={() => setSelected(referral.id)}
                accessibilityRole="button"
                accessibilityLabel={`${name}, ${REFERRAL_STATUS_LABELS[getReferralStatus(referral.state)]}, ${line}${money ? `, ${money.text}` : ''}`}
                testID={`referral-card-${referral.id}`}
                style={styles.card}
                pressedStyle={styles.cardPressed}
                scaleTo={0.985}
              >
                <View style={styles.cardTop}>
                  <ChatText variant="titleSmall" numberOfLines={1} style={styles.flex}>
                    {name}
                  </ChatText>
                  <ReferralStatusBadge state={referral.state} size="sm" />
                </View>
                <View style={styles.cardBottom}>
                  <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1} style={styles.flex}>
                    {line}
                  </ChatText>
                  {money ? (
                    <ChatText variant="labelMedium" color={money.tone} testID={`referral-reward-${referral.id}`}>
                      {money.text}
                    </ChatText>
                  ) : null}
                </View>
              </PressableScale>
            );
          })}
        </View>
      </ScreenBody>
      <ReferralDetailSheet id={selected} onClose={closeDetail} />
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tabular: { fontVariant: ['tabular-nums'] },
    // Same hero gradient as the Refer & Earn home; everything inside is white.
    earnings: { gap: theme.spacing.lg, paddingTop: theme.spacing.xl, paddingHorizontal: theme.spacing.xl },
    soft: { color: ON_GRADIENT.soft },
    light: { color: ON_GRADIENT.text },
    head: { gap: theme.spacing.xs },
    top: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
    },
    balance: { flex: 1, gap: theme.spacing.xs },
    amount: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 36,
      lineHeight: 42,
      letterSpacing: -0.8,
      fontVariant: ['tabular-nums'],
      color: ON_GRADIENT.text,
    },
    stats: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: theme.spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ON_GRADIENT.divider,
    },
    stat: { flex: 1, gap: 2 },
    statDivider: {
      width: StyleSheet.hairlineWidth,
      alignSelf: 'stretch',
      backgroundColor: ON_GRADIENT.divider,
      marginRight: theme.spacing.lg,
    },
    flex: { flex: 1 },
    callout: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
    },
    calloutInfo: { backgroundColor: theme.colors.accentWarningContainer, borderColor: theme.colors.accentWarningContainer },
    calloutDanger: { backgroundColor: theme.colors.accentDangerContainer, borderColor: theme.colors.accentDangerContainer },
    calloutPressed: { opacity: 0.85 },
    calloutIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surface },
    calloutText: { flex: 1, gap: 2 },
    list: { gap: theme.spacing.md },
    listTitle: { paddingHorizontal: theme.spacing.xs },
    card: {
      gap: theme.spacing.xs,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    cardPressed: { backgroundColor: theme.colors.surfaceContainer },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    cardBottom: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
  });
