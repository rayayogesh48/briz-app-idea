import { ArrowUpRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { GradientCard, ON_GRADIENT } from '../../components/referral/GradientCard';
import { AnimatedProgress, Appear } from '../../components/referral/motion';
import { Notice, ScreenBody, ScreenHeader } from '../../components/referral/primitives';
import { useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { PAYOUT_MINIMUM, formatNpr, getBalanceCaption, getPayoutReadiness } from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';
import { CardAction, WithdrawalHistory } from './WithdrawalHistory';

/**
 * Withdrawal history v2 — once someone has been paid, this is where payouts are
 * requested. Top: the balance and Withdraw (inert until the minimum, or while one
 * is pending) and what's been withdrawn. Below: every withdrawal
 * by month with its status — Pending, Successful, or Rejected with remarks.
 */
export function PayoutDetailsScreenV2() {
  const nav = useReferralNav();
  const styles = useThemedStyles(createStyles);
  const { data, me, earnings, now } = useReferralStore();

  const myPayouts = data.payouts.filter((payout) => payout.referrerId === me.id).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const paid = myPayouts.filter((payout) => payout.status === 'paid');
  const processing = myPayouts.find((payout) => payout.status === 'processing');
  const readiness = getPayoutReadiness(earnings.earned, true);
  const canWithdraw = !processing && readiness !== 'below_minimum';
  // Arriving straight from a submitted request: confirm it once, above the list.
  const justRequested = processing && now().getTime() - new Date(processing.startedAt).getTime() < 2 * 60 * 1000 ? processing : undefined;
  // One payout at a time: with one pending, say what's waiting (or that it's pending, if nothing is).
  const balance = getBalanceCaption(earnings.earned, processing?.amount, earnings.earned + earnings.processing + earnings.paid);
  const caption = balance.text ?? (processing ? `${formatNpr(processing.amount)} is pending. You can withdraw again once it's paid.` : '');

  return (
    <>
      <ScreenHeader title="Withdrawal history" onBack={nav.pop} />
      <ScreenBody testID="payout-details">
        {justRequested ? (
          <Appear distance={6} duration={220}>
            <Notice
              tone="success"
              title="Withdrawal requested"
              message={`${formatNpr(justRequested.amount)} is pending. We'll notify you with the reference once it's paid.`}
              testID="withdraw-requested"
            />
          </Appear>
        ) : null}

        {/* Balance and the one action, what's been withdrawn, and where it goes. */}
        <GradientCard style={styles.summary} testID="history-summary">
          <View style={styles.head}>
            <View style={styles.top}>
              <View style={styles.balance}>
                <ChatText variant="bodySmall" style={styles.soft}>
                  Available to withdraw
                </ChatText>
                <ChatText style={styles.amount} testID="history-available">
                  {formatNpr(earnings.earned)}
                </ChatText>
              </View>
              <CardAction
                label="Withdraw"
                icon={ArrowUpRight}
                onPress={() => nav.push({ name: 'withdraw', from: 'history' })}
                disabled={!canWithdraw}
                accessibilityLabel={canWithdraw ? `Withdraw ${formatNpr(earnings.earned)}` : 'Withdraw, not available yet'}
                testID="history-withdraw"
              />
            </View>
            <ChatText variant="bodySmall" style={processing && !balance.showProgress ? styles.light : styles.soft} testID="history-caption">
              {caption}
            </ChatText>
          </View>
          {balance.showProgress ? (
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
                Withdrawn so far
              </ChatText>
              <ChatText variant="titleSmall" style={[styles.tabular, styles.light]} testID="history-total">
                {formatNpr(earnings.paid)}
              </ChatText>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <ChatText variant="bodyXSmall" style={styles.soft}>
                Successful
              </ChatText>
              <ChatText variant="titleSmall" style={[styles.tabular, styles.light]}>
                {paid.length}
              </ChatText>
            </View>
          </View>
        </GradientCard>

        <WithdrawalHistory title="History" />
      </ScreenBody>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    center: { textAlign: 'center' },
    flex: { flex: 1 },
    // Same hero gradient as the Refer & Earn home; everything inside is white.
    summary: { gap: theme.spacing.lg, paddingTop: theme.spacing.xl, paddingHorizontal: theme.spacing.xl },
    soft: { color: ON_GRADIENT.soft },
    light: { color: ON_GRADIENT.text },
    tabular: { fontVariant: ['tabular-nums'] },
    head: { gap: theme.spacing.xs },
    top: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
    balance: { flex: 1, gap: theme.spacing.xs },
    stats: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingTop: theme.spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ON_GRADIENT.divider,
    },
    stat: { flex: 1, gap: 2 },
    statDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: ON_GRADIENT.divider, marginRight: theme.spacing.lg },
    amount: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 36,
      lineHeight: 42,
      letterSpacing: -0.8,
      fontVariant: ['tabular-nums'],
      color: ON_GRADIENT.text,
    },
  });
