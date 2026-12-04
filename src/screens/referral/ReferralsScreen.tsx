import { ArrowUpRight, ChevronRight, LoaderCircle, ReceiptText, UserPlus, Users } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { describeMethod, getMethodLabel } from '../../components/referral/cards';
import { Group, Row } from '../../components/referral/clean';
import { AnimatedProgress, PressableScale } from '../../components/referral/motion';
import { GradientCard, ON_GRADIENT } from '../../components/referral/GradientCard';
import { Button, IconButton, ScreenBody, ScreenHeader, StateBlock } from '../../components/referral/primitives';
import { HERO_GRADIENT } from '../../components/referral/theme';
import { useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { formatShortDate } from '../../utils/referralFormat';
import type { Referral, Reward } from '../../utils/referralModel';
import { PAYOUT_MINIMUM, REWARD_AMOUNT, formatNpr, getDaysLeft, getPayoutReadiness, isActiveState, maskPhone } from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';

export type TrackTab = 'referrals' | 'earnings';

type SectionId = 'progress' | 'earned' | 'ended';

const SECTION_TITLES: Record<SectionId, string> = {
  progress: 'In progress',
  earned: 'Earned',
  ended: 'Ended',
};

function sectionOf(referral: Referral, reward?: Reward): SectionId {
  if (isActiveState(referral.state)) return 'progress';
  if (referral.state === 'approved' && reward?.status !== 'cancelled') return 'earned';
  return 'ended';
}

/** One plain line per referral: where it stands, in the referrer's words. */
function lineFor(referral: Referral, reward: Reward | undefined, now: Date): string {
  const days = getDaysLeft(referral.invitedAt, now);
  const left = `${days} day${days === 1 ? '' : 's'} left to join`;
  switch (referral.state) {
    case 'invited':
      return `Hasn't joined yet · ${left}`;
    case 'app_installed':
      return `Installed Briz · ${left}`;
    case 'registered':
      return 'Joined · setting up their store';
    case 'verification':
      return 'Joined · Briz is reviewing their store';
    case 'approved':
      if (reward?.status === 'cancelled') return 'Reward cancelled';
      if (reward?.status === 'paid') return 'Store approved · paid';
      if (reward?.status === 'processing') return 'Store approved · payout on its way';
      return `Store approved ${formatShortDate(reward?.earnedAt ?? referral.invitedAt)}`;
    case 'expired':
      return "Didn't join within 7 days";
    case 'rejected':
      return "Store wasn't approved";
    case 'not_eligible':
      return 'Already on Briz';
  }
}

/**
 * My referrals — one place for the money and the people.
 * Top: what you can withdraw, and the single action that makes sense right now.
 * Below: your referrals grouped by where they are (in progress, earned, ended),
 * one plain line each.
 */
export function ReferralsScreen(_props: { initialFilter?: unknown; initialTab?: TrackTab }) {
  const nav = useReferralNav();
  const styles = useThemedStyles(createStyles);
  const { data, me, myReferrals, myRewards, earnings, eligibility, now } = useReferralStore();
  const current = now();

  const processing = data.payouts.find((payout) => payout.referrerId === me.id && payout.status === 'processing');
  const readiness = getPayoutReadiness(earnings.earned, !!me.method?.verified);
  const totalEarned = earnings.earned + earnings.processing + earnings.paid;

  const sections = useMemo(() => {
    const groups: Record<SectionId, { referral: Referral; reward?: Reward }[]> = { progress: [], earned: [], ended: [] };
    for (const referral of myReferrals) {
      const reward = myRewards.find((item) => item.referralId === referral.id);
      groups[sectionOf(referral, reward)].push({ referral, reward });
    }
    return (Object.keys(groups) as SectionId[]).filter((id) => groups[id].length > 0).map((id) => ({ id, items: groups[id] }));
  }, [myReferrals, myRewards]);

  const header = (
    <ScreenHeader
      title="My referrals"
      onBack={nav.pop}
      right={<IconButton icon={UserPlus} label="Invite a seller" onPress={() => nav.push({ name: 'invite' })} testID="referrals-invite" />}
    />
  );

  if (myReferrals.length === 0) {
    return (
      <>
        {header}
        <ScreenBody testID="referrals-empty" centered>
          <StateBlock icon={Users} tone="primary" title="No referrals yet" message="Invite your first seller and earn NPR 200 when they get approved.">
            <Button label="Invite a seller" icon={UserPlus} onPress={() => nav.push({ name: 'invite' })} />
          </StateBlock>
        </ScreenBody>
      </>
    );
  }

  return (
    <>
      {header}
      <ScreenBody testID="referrals">
        {/* Earnings, on the same gradient as the main page: what you can take out, and one action. */}
        <GradientCard style={styles.card} testID="referrals-earnings">
          <View style={styles.cardTop}>
            <View style={styles.flex}>
              <ChatText variant="bodySmall" style={styles.soft}>
                Available to withdraw
              </ChatText>
              <ChatText style={styles.amount} testID="summary-available">
                {formatNpr(earnings.earned)}
              </ChatText>
            </View>
            {!processing && readiness !== 'below_minimum' ? (
              <PressableScale
                onPress={() => nav.push({ name: 'withdraw' })}
                accessibilityRole="button"
                accessibilityLabel={`Withdraw ${formatNpr(earnings.earned)}`}
                testID="withdraw"
                style={styles.withdrawBtn}
                pressedStyle={styles.withdrawPressed}
              >
                <ArrowUpRight size={16} color={HERO_GRADIENT[0]} strokeWidth={2.25} />
                <ChatText variant="labelLarge" style={styles.withdrawLabel}>
                  Withdraw
                </ChatText>
              </PressableScale>
            ) : null}
          </View>

          {processing ? (
            <View style={styles.inline} testID="withdraw-status">
              <LoaderCircle size={16} color={ON_GRADIENT.text} strokeWidth={2} />
              <ChatText variant="bodySmall" style={[styles.light, styles.flex]}>
                {formatNpr(processing.amount)} on its way to {processing.method.bankName ?? getMethodLabel(processing.method.kind)}
              </ChatText>
            </View>
          ) : readiness === 'below_minimum' ? (
            <View style={styles.progress}>
              <AnimatedProgress
                progress={Math.min(1, earnings.earned / PAYOUT_MINIMUM)}
                color={ON_GRADIENT.text}
                trackColor={ON_GRADIENT.track}
                height={6}
                accessibilityLabel={`${formatNpr(earnings.earned)} of ${formatNpr(PAYOUT_MINIMUM)} needed to withdraw`}
              />
              <ChatText variant="bodyXSmall" style={styles.soft} testID="withdraw-caption">
                {totalEarned === 0
                  ? `Earn ${formatNpr(REWARD_AMOUNT)} per approved store · withdraw from ${formatNpr(PAYOUT_MINIMUM)}`
                  : `${formatNpr(eligibility.remaining)} more to withdraw · minimum ${formatNpr(PAYOUT_MINIMUM)}`}
              </ChatText>
            </View>
          ) : (
            <ChatText variant="bodyXSmall" style={styles.soft} testID="withdraw-caption">
              {readiness === 'no_method' ? 'Ready to withdraw · add a payout account in the next step' : `Ready to withdraw to ${me.method ? describeMethod(me.method) : 'your account'}`}
            </ChatText>
          )}

          <View style={styles.stats}>
            <View style={styles.flex}>
              <ChatText variant="bodyXSmall" style={styles.soft}>
                Total earned
              </ChatText>
              <ChatText variant="titleSmall" style={[styles.light, styles.tabular]} testID="summary-total">
                {formatNpr(totalEarned)}
              </ChatText>
            </View>
            <View style={styles.flex}>
              <ChatText variant="bodyXSmall" style={styles.soft}>
                Withdrawn
              </ChatText>
              <ChatText variant="titleSmall" style={[styles.light, styles.tabular]} testID="summary-withdrawn">
                {formatNpr(earnings.paid)}
              </ChatText>
            </View>
          </View>

          <PressableScale
            onPress={() => nav.push({ name: 'payoutDetails' })}
            accessibilityRole="button"
            accessibilityLabel="Withdrawal history"
            testID="open-withdrawals"
            style={styles.link}
            pressedStyle={styles.linkPressed}
            scaleTo={0.99}
          >
            <ReceiptText size={16} color={ON_GRADIENT.soft} strokeWidth={2} />
            <ChatText variant="bodySmall" style={[styles.light, styles.flex]}>
              Withdrawal history
            </ChatText>
            <ChevronRight size={18} color={ON_GRADIENT.soft} strokeWidth={2} />
          </PressableScale>
        </GradientCard>

        {/* People, grouped by where they are. The heading carries the status, so rows don't repeat it. */}
        {sections.map((section) => (
          <Group key={section.id} title={`${SECTION_TITLES[section.id]} · ${section.items.length}`} testID={`section-${section.id}`}>
            {section.items.map(({ referral, reward }, index) => {
              const earned = section.id === 'earned';
              return (
                <Row
                  key={referral.id}
                  label={referral.shopName ?? referral.sellerName ?? maskPhone(referral.phone)}
                  caption={lineFor(referral, reward, current)}
                  value={earned ? `+${formatNpr(reward?.amount ?? REWARD_AMOUNT)}` : undefined}
                  valueColor={earned ? 'accentSuccess' : undefined}
                  onPress={() => nav.push({ name: 'detail', id: referral.id })}
                  last={index === section.items.length - 1}
                  testID={`referral-card-${referral.id}`}
                />
              );
            })}
          </Group>
        ))}
      </ScreenBody>

    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    tabular: { fontVariant: ['tabular-nums'] },
    soft: { color: ON_GRADIENT.soft },
    light: { color: ON_GRADIENT.text },
    card: { gap: theme.spacing.md, paddingTop: theme.spacing.xl, paddingHorizontal: theme.spacing.xl },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    amount: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 32,
      lineHeight: 38,
      letterSpacing: -0.7,
      fontVariant: ['tabular-nums'],
      color: ON_GRADIENT.text,
    },
    withdrawBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      minHeight: 40,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: 999,
      backgroundColor: '#FFFFFF',
    },
    withdrawPressed: { backgroundColor: '#E6ECFF' },
    withdrawLabel: { color: HERO_GRADIENT[0] },
    progress: { gap: theme.spacing.sm },
    inline: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    stats: {
      flexDirection: 'row',
      paddingTop: theme.spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ON_GRADIENT.divider,
    },
    link: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 48,
      marginHorizontal: -theme.spacing.xl,
      paddingHorizontal: theme.spacing.xl,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ON_GRADIENT.divider,
    },
    linkPressed: { backgroundColor: ON_GRADIENT.pressed },
  });
