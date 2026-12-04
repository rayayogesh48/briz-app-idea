import { BellOff, Gift, Send, Store, Wallet, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { NotificationCard, TermsAccordionItem } from '../../components/referral/cards';
import { Button, Card, ScreenBody, ScreenHeader, StateBlock } from '../../components/referral/primitives';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { referralTitle } from '../../utils/referralModel';
import { maskPhone } from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';

/** Screen 08 — Notifications (spec §16): unread, read and empty states. */
export function NotificationsScreen() {
  const nav = useReferralNav();
  const styles = useThemedStyles(createStyles);
  const { data, dispatchRaw, now, unreadCount } = useReferralStore();
  const current = now();

  const sellerFor = (referralId?: string) => {
    const referral = data.referrals.find((item) => item.id === referralId);
    return referral ? referralTitle(referral, maskPhone(referral.phone)) : 'Your seller';
  };

  return (
    <>
      <ScreenHeader
        title="Notifications"
        onBack={nav.pop}
        right={
          unreadCount > 0 ? (
            <Button label="Mark all read" variant="ghost" size="md" fullWidth={false} onPress={() => dispatchRaw({ type: 'MARK_ALL_READ' })} testID="mark-all-read" />
          ) : undefined
        }
      />
      {data.notifications.length === 0 ? (
        <ScreenBody testID="notifications-empty">
          <StateBlock icon={BellOff} tone="neutral" title="No notifications yet" message="We'll let you know when a seller you invited installs Briz, registers, or gets approved.">
            <Button label="Invite a seller" onPress={() => nav.push({ name: 'invite' })} />
          </StateBlock>
        </ScreenBody>
      ) : (
        <ScreenBody testID="notifications">
          <View style={styles.list}>
            {data.notifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                kind={notification.kind}
                seller={sellerFor(notification.referralId)}
                at={notification.at}
                read={notification.read}
                now={current}
                testID={`notification-${notification.id}`}
                onPress={() => {
                  dispatchRaw({ type: 'MARK_READ', id: notification.id });
                  if (notification.kind === 'payout_sent' || notification.kind === 'payout_rejected') nav.push({ name: 'payoutDetails' });
                  else if (notification.referralId) nav.push({ name: 'detail', id: notification.referralId });
                }}
              />
            ))}
          </View>
        </ScreenBody>
      )}
    </>
  );
}

const HOW_STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Send, title: 'Invite a seller', body: 'Send your unique referral link through WhatsApp or SMS.' },
  { icon: Store, title: 'They join Briz', body: 'The seller installs Briz, registers, and submits their business documents.' },
  { icon: Gift, title: 'Get rewarded', body: 'Once their store is approved, you earn NPR 200.' },
  { icon: Wallet, title: 'Receive your earnings', body: 'Rewards accumulate until you reach NPR 500. The Briz team processes eligible payouts.' },
];

/** Screen 09 — How it works (spec §17). */
export function HowItWorksScreen() {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <>
      <ScreenHeader title="How it works" onBack={nav.pop} />
      <ScreenBody testID="how-it-works" footer={<Button label="Invite a seller" onPress={() => nav.replace({ name: 'invite' })} />}>
        <ChatText variant="display" accessibilityRole="header">
          How Refer & Earn works
        </ChatText>
        {HOW_STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <View key={step.title} style={styles.howRow}>
              <View style={styles.howRail}>
                <View style={[styles.howIcon, { backgroundColor: index === 2 ? colors.accentSuccessContainer : colors.accentPrimaryContainer }]}>
                  <Icon size={24} color={index === 2 ? colors.accentSuccess : colors.accentPrimary} strokeWidth={1.75} />
                </View>
                {index < HOW_STEPS.length - 1 ? <View style={styles.howLine} /> : null}
              </View>
              <View style={styles.howText}>
                <ChatText variant="title">{step.title}</ChatText>
                <ChatText variant="body" color="textSecondary">
                  {step.body}
                </ChatText>
              </View>
            </View>
          );
        })}
        <Card tone="primary">
          <ChatText variant="titleSmall">Good to know</ChatText>
          <ChatText variant="bodySmall" color="textSecondary">
            Installing the app or registering doesn&apos;t earn a reward on its own — the reward comes when Briz approves the store. Each referral is tracked for 7 days, and you can send up to 5 invitations a day.
          </ChatText>
          <Button label="Read the full terms" variant="ghost" size="md" fullWidth={false} onPress={() => nav.push({ name: 'terms' })} />
        </Card>
      </ScreenBody>
    </>
  );
}

const TERMS: { title: string; body: string }[] = [
  { title: 'Reward amount', body: 'You earn NPR 200 for each referred seller whose store is approved on Briz.' },
  {
    title: 'Seller approval requirement',
    body: 'Rewards are unlocked only when the referred seller completes registration and gets approved by Briz. Sending an invite, installing the app, or registering alone does not earn a reward.',
  },
  {
    title: 'Referral tracking period',
    body: 'Each referral is tracked for 7 days from the invitation date. If the seller does not complete the required steps within that window, the invitation expires.',
  },
  { title: 'Daily invitation limit', body: 'You can send up to 5 invitations per day.' },
  { title: 'Existing sellers', body: 'Existing Briz sellers are not eligible for referral rewards.' },
  {
    title: 'Duplicate referrals',
    body: 'If more than one person invites the same seller, only the first valid referral receives credit.',
  },
  {
    title: 'Self-referrals',
    body: 'You cannot refer yourself or your own secondary accounts. Linked accounts are not eligible.',
  },
  {
    title: 'Reward eligibility',
    body: 'The referred seller must join using your referral link or code, submit valid business information, and pass Briz store verification.',
  },
  {
    title: 'Fraud or abuse',
    body: 'Briz may withhold or cancel rewards if fake accounts, self-referrals, or abusive activity are detected.',
  },
  {
    title: 'Reward cancellation',
    body: 'Rewards may be cancelled if program rules are violated. When cancelled, the reason is shown in your referral details.',
  },
  {
    title: 'Payout requirements',
    body: 'Earned rewards accumulate until they reach the minimum payout balance of NPR 500 and are sent to a verified eSewa, Khalti, or bank account in your name.',
  },
];

/** Screen 10 — Terms & conditions (§10). Reading is enough; nothing to accept. */
export function TermsScreen() {
  const nav = useReferralNav();
  const styles = useThemedStyles(createStyles);
  return (
    <>
      <ScreenHeader title="Terms & Conditions" onBack={nav.pop} />
      <ScreenBody testID="terms" footer={<Button label="Back to Refer & Earn" onPress={nav.pop} testID="terms-back" />}>
        <ChatText variant="body" color="textSecondary">
          The rules in plain language. Tap a rule to read it.
        </ChatText>
        <Card style={styles.flush}>
          {TERMS.map((term, index) => (
            <TermsAccordionItem key={term.title} index={index + 1} title={term.title} body={term.body} defaultOpen={index === 0} />
          ))}
        </Card>
      </ScreenBody>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: { marginHorizontal: -theme.spacing.xl, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.outline },
    flush: { padding: 0, gap: 0, overflow: 'hidden' },
    howRow: { flexDirection: 'row', gap: theme.spacing.xl },
    howRail: { alignItems: 'center' },
    howIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    howLine: { flex: 1, width: 2, backgroundColor: theme.colors.outline, marginVertical: theme.spacing.xs, minHeight: 16 },
    howText: { flex: 1, gap: theme.spacing.xxs, paddingTop: theme.spacing.xs, paddingBottom: theme.spacing.md },
  });
