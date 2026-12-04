import { ArrowUpRight, BadgeCheck, Landmark, ReceiptText, RefreshCw } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { describeMethod, getMethodLabel } from '../../components/referral/cards';
import { Amount, Group, Row } from '../../components/referral/clean';
import { ScreenBody, ScreenHeader, Sheet, StateBlock } from '../../components/referral/primitives';
import { ADMIN_NAME } from '../../mocks/referral';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { formatDateTime, formatLongDate, formatShortDate } from '../../utils/referralFormat';
import { referralTitle, type Payout } from '../../utils/referralModel';
import { formatNpr, getPayoutReadiness, maskPhone } from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { DemoAction, PrototypeControls } from './PrototypeControls';
import { useReferralStore } from './ReferralStore';

const paidOn = (payout: Payout) => payout.paymentDate ?? payout.paidAt ?? payout.startedAt;

/**
 * Screen 07 — Withdrawals (spec §15). What's on its way, what you've been paid,
 * and where it goes. Each withdrawal opens a receipt with its reference.
 * Balances and the Withdraw action live in the My referrals summary.
 */
export function PayoutDetailsScreen() {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, me, earnings, dispatch, now } = useReferralStore();
  const [openPayout, setOpenPayout] = useState<Payout | null>(null);

  const myPayouts = data.payouts.filter((payout) => payout.referrerId === me.id).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const processing = myPayouts.find((payout) => payout.status === 'processing');
  const paid = myPayouts.filter((payout) => payout.status === 'paid');
  const readiness = getPayoutReadiness(earnings.earned, !!me.method?.verified);
  const titleFor = (referralId: string) => {
    const referral = data.referrals.find((item) => item.id === referralId);
    return referral ? referralTitle(referral, maskPhone(referral.phone)) : 'Seller';
  };
  const rewardsOf = (ids: readonly string[]) => data.rewards.filter((reward) => ids.includes(reward.id));

  return (
    <>
      <ScreenHeader title="Withdrawals" onBack={nav.pop} />
      <ScreenBody testID="payout-details">
        {/* On its way: the only live thing on this page, so it leads. */}
        {processing ? (
          <View style={styles.live} testID="payout-processing">
            <View style={styles.liveHead}>
              <View style={[styles.liveIcon, { backgroundColor: colors.accentPrimaryContainer }]}>
                <RefreshCw size={18} color={colors.accentPrimary} strokeWidth={2} />
              </View>
              <ChatText variant="bodySmall" color="accentPrimary">
                Being processed
              </ChatText>
            </View>
            <Amount value={formatNpr(processing.amount)} />
            <ChatText variant="bodySmall" color="textSecondary">
              Your payout is on its way to {describeMethod(processing.method)}. Requested {formatShortDate(processing.startedAt)}. We&apos;ll send the
              transaction reference once it&apos;s paid.
            </ChatText>
            <View style={styles.liveRow}>
              <Row
                label={`In this payout · ${processing.rewardIds.length} reward${processing.rewardIds.length === 1 ? '' : 's'}`}
                onPress={() => setOpenPayout(processing)}
                last
                testID="processing-breakdown"
              />
            </View>
          </View>
        ) : null}

        {paid.length === 0 && !processing ? (
          <StateBlock
            icon={ArrowUpRight}
            tone="neutral"
            title="No withdrawals yet"
            message="When you withdraw your earnings, each payout shows up here with its transaction reference."
            testID="withdrawals-empty"
          />
        ) : null}

        {paid.length > 0 ? (
          <Group title="Paid" testID="payout-history">
            {paid.map((payout, index) => (
              <Row
                key={payout.id}
                leading={
                  <View style={[styles.rowIcon, { backgroundColor: colors.accentSuccessContainer }]}>
                    <BadgeCheck size={16} color={colors.accentSuccess} strokeWidth={2} />
                  </View>
                }
                label={formatNpr(payout.amount)}
                caption={`${formatLongDate(paidOn(payout))} · ${getMethodLabel(payout.method.kind)}`}
                onPress={() => setOpenPayout(payout)}
                last={index === paid.length - 1}
                testID={`payout-row-${payout.id}`}
                accessibilityLabel={`Paid ${formatNpr(payout.amount)} on ${formatLongDate(paidOn(payout))} to ${getMethodLabel(payout.method.kind)}. View receipt`}
              />
            ))}
          </Group>
        ) : null}

        <Group title="Paid to" footer="Withdrawals only go to a verified account in your name.">
          <Row
            icon={Landmark}
            label={me.method ? describeMethod(me.method) : 'No account yet'}
            caption={me.method ? me.method.accountHolder : 'Add eSewa, Khalti or a bank account'}
            value={me.method ? 'Change' : 'Add'}
            valueColor="accentPrimary"
            onPress={() => nav.push({ name: 'payoutMethod' })}
            testID="details-method"
            last
          />
        </Group>

        <PrototypeControls hint="Simulate the Briz team's side. The admin panel does the same.">
          <DemoAction
            label={readiness === 'ready' ? 'Briz starts payout' : readiness === 'no_method' ? 'Briz starts payout (needs account)' : 'Briz starts payout (below NPR 500)'}
            disabled={readiness !== 'ready'}
            onPress={() => dispatch({ type: 'START_PAYOUT', referrerIds: [me.id] })}
            testID="demo-start-payout"
          />
          <DemoAction
            label="Briz marks as paid"
            disabled={!processing}
            onPress={() =>
              processing &&
              dispatch({
                type: 'MARK_PAID',
                payoutId: processing.id,
                transactionId: `${processing.method.kind === 'bank' ? 'BNK' : processing.method.kind === 'khalti' ? 'KHT' : 'ESW'}-7F3K9Q2M`,
                paymentDate: now().toISOString(),
                admin: ADMIN_NAME,
              })
            }
            testID="demo-mark-paid"
          />
          <DemoAction label="Open admin payout queue" onPress={nav.openAdmin} testID="demo-open-admin" />
        </PrototypeControls>
      </ScreenBody>

      {/* Receipt */}
      <Sheet visible={openPayout !== null} title={openPayout?.status === 'paid' ? 'Receipt' : 'Payout in progress'} onClose={() => setOpenPayout(null)} testID="transaction-sheet">
        {openPayout ? (
          <>
            <View style={styles.receiptTop}>
              <Amount value={formatNpr(openPayout.amount)} />
              <View style={styles.receiptStatus}>
                {openPayout.status === 'paid' ? (
                  <BadgeCheck size={16} color={colors.accentSuccess} strokeWidth={2} />
                ) : (
                  <RefreshCw size={16} color={colors.accentPrimary} strokeWidth={2} />
                )}
                <ChatText variant="bodySmall" color={openPayout.status === 'paid' ? 'accentSuccess' : 'accentPrimary'}>
                  {openPayout.status === 'paid' ? `Paid ${formatLongDate(paidOn(openPayout))}` : `Requested ${formatShortDate(openPayout.startedAt)}`}
                </ChatText>
              </View>
            </View>
            <Group>
              {openPayout.status === 'paid' ? (
                <Row label="Reference" value={openPayout.transactionId ?? '—'} testID="transaction-reference" />
              ) : (
                <Row label="Requested" value={formatDateTime(openPayout.startedAt)} />
              )}
              <Row label="Paid to" value={describeMethod(openPayout.method)} />
              <Row label="Account holder" value={openPayout.method.accountHolder} last />
            </Group>
            <Group title="Rewards">
              {rewardsOf(openPayout.rewardIds).map((reward, index, list) => (
                <Row key={reward.id} label={titleFor(reward.referralId)} value={formatNpr(reward.amount)} last={index === list.length - 1} />
              ))}
            </Group>
            <View style={styles.receiptFoot}>
              <ReceiptText size={14} color={colors.textSecondary} strokeWidth={2} />
              <ChatText variant="caption" color="textSecondary">
                Keep the reference if you contact Briz support about this payout.
              </ChatText>
            </View>
          </>
        ) : null}
      </Sheet>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    live: {
      gap: theme.spacing.md,
      paddingTop: theme.spacing.xl,
      paddingHorizontal: theme.spacing.xl,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    liveHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    liveIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    // The breakdown row bleeds to the card edges, with a hairline above it.
    liveRow: {
      marginHorizontal: -theme.spacing.xl,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outline,
    },
    rowIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    receiptTop: { gap: theme.spacing.xs },
    receiptStatus: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    receiptFoot: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  });
