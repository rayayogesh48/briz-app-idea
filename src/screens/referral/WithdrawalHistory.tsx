import { ChevronRight, CircleCheck, CircleX, Clock, ReceiptText, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { describeMethod, getMethodLabel } from '../../components/referral/cards';
import { Amount, Group, Row } from '../../components/referral/clean';
import { ON_GRADIENT } from '../../components/referral/GradientCard';
import { PressableScale } from '../../components/referral/motion';
import { HERO_GRADIENT } from '../../components/referral/theme';
import { Button, Notice, Sheet, StateBlock } from '../../components/referral/primitives';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../theme/theme';
import { formatDateTime, formatLongDate, formatShortDate } from '../../utils/referralFormat';
import { referralTitle, type Payout } from '../../utils/referralModel';
import { PAYOUT_STATUS_LABELS, formatNpr, getPayoutReadiness, maskPhone } from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';

const paidOn = (payout: Payout) => payout.paymentDate ?? payout.paidAt ?? payout.startedAt;
/** The date that matters for each status: paid on, rejected on, or requested on. */
const dateOf = (payout: Payout) =>
  payout.status === 'paid' ? paidOn(payout) : payout.status === 'rejected' ? (payout.rejectedAt ?? payout.startedAt) : payout.startedAt;

const STATUS_META = {
  processing: { tone: 'warning', icon: Clock },
  paid: { tone: 'success', icon: CircleCheck },
  rejected: { tone: 'danger', icon: CircleX },
} as const;

/** Pending (amber), Successful (green), Rejected (red) — always with its label and icon. */
export function PayoutStatusChip({ status }: { status: Payout['status'] }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const meta = STATUS_META[status];
  const { foreground, container } = getToneColors(colors, meta.tone);
  const Icon = meta.icon;
  return (
    <View style={[styles.chip, { backgroundColor: container }]} testID={`payout-status-${status}`}>
      <Icon size={12} color={foreground} strokeWidth={2.25} />
      <ChatText variant="labelSmall" style={{ color: foreground }}>
        {PAYOUT_STATUS_LABELS[status]}
      </ChatText>
    </View>
  );
}
/**
 * The small top-right action on the gradient money cards. Solid white when it's
 * the next step, frosted when it's navigation, faded and inert when unavailable.
 */
export function CardAction({
  label,
  icon: Icon,
  onPress,
  tone = 'primary',
  disabled,
  testID,
  accessibilityLabel,
}: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  tone?: 'primary' | 'quiet';
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const styles = useThemedStyles(createStyles);
  // Sits on the hero gradient: white for the next step, frosted glass otherwise.
  const fg = disabled ? 'rgba(255, 255, 255, 0.55)' : tone === 'primary' ? HERO_GRADIENT[0] : ON_GRADIENT.text;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={[styles.action, disabled ? styles.actionDisabled : tone === 'primary' ? styles.actionPrimary : styles.actionQuiet]}
      pressedStyle={styles.actionPressed}
    >
      <Icon size={16} color={fg} strokeWidth={2.25} />
      <ChatText variant="labelLarge" style={{ color: fg }}>
        {label}
      </ChatText>
    </PressableScale>
  );
}

/**
 * The referrer's withdrawals, newest first, grouped by month. Each is a card
 * with its status (Pending, Successful, Rejected + remarks) and opens its details.
 * `limit` shows only the latest few, with a "See all" link to the full list.
 */
export function WithdrawalHistory({ limit, title }: { limit?: number; title?: string }) {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, me, earnings } = useReferralStore();
  const [openPayout, setOpenPayout] = useState<Payout | null>(null);

  const myPayouts = data.payouts.filter((payout) => payout.referrerId === me.id).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const shown = limit ? myPayouts.slice(0, limit) : myPayouts;
  const processing = myPayouts.find((payout) => payout.status === 'processing');
  const readiness = getPayoutReadiness(earnings.earned, true);
  const canWithdraw = !processing && readiness !== 'below_minimum';

  const titleFor = (referralId: string) => {
    const referral = data.referrals.find((item) => item.id === referralId);
    return referral ? referralTitle(referral, maskPhone(referral.phone)) : 'Seller';
  };
  const rewardsOf = (ids: readonly string[]) => data.rewards.filter((reward) => ids.includes(reward.id));

  return (
    <View style={styles.wrap}>
      {title ? (
        <View style={styles.head}>
          <ChatText variant="titleSmall" color="textSecondary" style={styles.flex} accessibilityRole="header">
            {title}
          </ChatText>
          {limit && myPayouts.length > limit ? (
            <PressableScale onPress={() => nav.push({ name: 'payoutDetails' })} accessibilityRole="button" testID="see-all-withdrawals" style={styles.seeAll}>
              <ChatText variant="labelMedium" color="accentPrimary">
                See all {myPayouts.length}
              </ChatText>
              <ChevronRight size={16} color={colors.accentPrimary} strokeWidth={2} />
            </PressableScale>
          ) : null}
        </View>
      ) : null}
      {shown.length === 0 ? (
        <StateBlock
          icon={ReceiptText}
          tone="neutral"
          title="No withdrawals yet"
          message="Each withdrawal shows up here with its status: pending, successful or rejected."
          testID="withdrawals-empty"
        />
      ) : (
        // Withdrawals, newest first, one list. Each card carries its date and status.
        <View style={styles.list} testID="payout-history">
          {shown.map((payout) => (
            <PressableScale
              key={payout.id}
              onPress={() => setOpenPayout(payout)}
              accessibilityRole="button"
              accessibilityLabel={`${formatNpr(payout.amount)}, ${PAYOUT_STATUS_LABELS[payout.status]}, ${formatLongDate(dateOf(payout))}. View details`}
              testID={`payout-row-${payout.id}`}
              style={styles.card}
              pressedStyle={styles.cardPressed}
              scaleTo={0.985}
            >
              <View style={styles.cardTop}>
                <ChatText variant="titleSmall" style={[styles.flex, styles.tabular]}>
                  {formatNpr(payout.amount)}
                </ChatText>
                <PayoutStatusChip status={payout.status} />
              </View>
              <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
                {formatShortDate(dateOf(payout))} · {payout.method.bankName ?? getMethodLabel(payout.method.kind)}
                {payout.status === 'processing' ? ' · Briz is sending it' : ''}
                {payout.status === 'rejected' ? ' · Returned to your balance' : ''}
              </ChatText>
              {payout.status === 'rejected' && payout.remarks ? (
                <View style={styles.remarks}>
                  <ChatText variant="bodyXSmall" color="accentDanger" numberOfLines={2}>
                    {payout.remarks}
                  </ChatText>
                </View>
              ) : null}
            </PressableScale>
          ))}
        </View>
      )}

      {/* Details: status first, then the facts. Rejected shows Briz's remarks. */}
      <Sheet visible={openPayout !== null} title="Withdrawal" onClose={() => setOpenPayout(null)} testID="transaction-sheet">
        {openPayout ? (
          <>
            <View style={styles.receiptTop}>
              <Amount value={formatNpr(openPayout.amount)} />
              <PayoutStatusChip status={openPayout.status} />
            </View>
            {openPayout.status === 'rejected' ? (
              <Notice
                tone="danger"
                title="Why it was rejected"
                message={`${openPayout.remarks ?? 'Briz couldn’t send this withdrawal.'} ${formatNpr(openPayout.amount)} is back in your balance.`}
                testID="payout-remarks"
              />
            ) : null}
            <Group>
              {openPayout.status === 'paid' ? <Row label="Reference" value={openPayout.transactionId ?? '—'} testID="transaction-reference" /> : null}
              {openPayout.status === 'paid' ? <Row label="Paid on" value={formatLongDate(paidOn(openPayout))} /> : null}
              {openPayout.status === 'rejected' ? <Row label="Rejected on" value={formatLongDate(dateOf(openPayout))} /> : null}
              <Row label="Requested" value={formatDateTime(openPayout.startedAt)} />
              <Row label="To" value={describeMethod(openPayout.method)} />
              <Row label="Account holder" value={openPayout.method.accountHolder} last />
            </Group>
            <Group title="Rewards">
              {rewardsOf(openPayout.rewardIds).map((reward, index, list) => (
                <Row key={reward.id} label={titleFor(reward.referralId)} value={formatNpr(reward.amount)} last={index === list.length - 1} />
              ))}
            </Group>
            {openPayout.status === 'rejected' ? (
              <Button
                label="Withdraw again"
                onPress={() => {
                  setOpenPayout(null);
                  nav.push({ name: 'withdraw', from: 'history' });
                }}
                disabled={!canWithdraw}
                testID="withdraw-again"
              />
            ) : (
              <ChatText variant="caption" color="textSecondary" style={styles.center}>
                {openPayout.status === 'paid' ? 'Keep the reference if you contact Briz support about this withdrawal.' : "We'll notify you once it's paid."}
              </ChatText>
            )}
          </>
        ) : null}
      </Sheet>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    center: { textAlign: 'center' },
    flex: { flex: 1 },
    wrap: { gap: theme.spacing.md },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xs,
    },
    action: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      minHeight: 36,
      paddingHorizontal: theme.spacing.md,
      borderRadius: 999,
    },
    actionPrimary: { backgroundColor: '#FFFFFF' },
    actionQuiet: { backgroundColor: 'rgba(255, 255, 255, 0.16)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.24)' },
    actionDisabled: { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
    actionPressed: { opacity: 0.85 },
    seeAll: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      minHeight: 32,
    },
    tabular: { fontVariant: ['tabular-nums'] },
    list: { gap: theme.spacing.md },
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
    remarks: {
      marginTop: theme.spacing.xs,
      paddingTop: theme.spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outline,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
      borderRadius: 999,
    },
    receiptTop: { gap: theme.spacing.sm, alignItems: 'flex-start' },
  });
