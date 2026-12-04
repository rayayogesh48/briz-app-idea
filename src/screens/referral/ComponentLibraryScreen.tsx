import { CircleAlert, CircleCheck, Users } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import {
  ChannelSelector,
  ContactRow,
  DailyInviteLimit,
  EarningsSummaryCards,
  InviteMessagePreview,
  NotificationCard,
  PayoutMethodCard,
  PayoutProgressCard,
  ReferralHeroCard,
  ReferralHomeBanner,
  ReferralListCard,
  ReferralSummaryCard,
  RewardHistoryRow,
  TermsAccordionItem,
  buildInviteMessage,
} from '../../components/referral/cards';
import { Button, Card, ConfirmModal, Field, KeyValue, Notice, ScreenBody, ScreenHeader, StateBlock } from '../../components/referral/primitives';
import { ExpiryIndicator, ReferralStatusChip, ReferralTimeline, RewardStatusChip, StageTracker } from '../../components/referral/status';
import { useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import type { InviteChannel } from '../../utils/referralModel';
import { getDailyLimit, getPayoutEligibility, type ReferralState, type RewardStatus } from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';

const REFERRAL_STATES: ReferralState[] = ['invited', 'app_installed', 'registered', 'verification', 'approved', 'rejected', 'expired', 'not_eligible'];
const REWARD_STATUSES: RewardStatus[] = ['earned', 'processing', 'paid', 'cancelled'];

function Specimen({ name, children }: { name: string; children: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.specimen}>
      <ChatText variant="labelMedium" color="textSecondary">
        {name.toUpperCase()}
      </ChatText>
      {children}
    </View>
  );
}

/** Spec §21 — every reusable Refer & Earn component, with live sample data. */
export function ComponentLibraryScreen() {
  const nav = useReferralNav();
  const styles = useThemedStyles(createStyles);
  const { myReferrals, myRewards, earnings, me, now, data } = useReferralStore();
  const [channel, setChannel] = useState<InviteChannel>('whatsapp');
  const [modal, setModal] = useState(false);
  const current = now();
  const ram = myReferrals.find((referral) => referral.id === 'ref-ram') ?? myReferrals[0];
  const hariReward = myRewards[0];
  const link = 'https://briz.app/join/RAMT24-8KQ2M';

  return (
    <>
      <ScreenHeader title="Component library" subtitle="Refer & Earn" onBack={nav.pop} />
      <ScreenBody testID="component-library">
        <Specimen name="Referral home banner · compact">
          <ReferralHomeBanner variant="compact" onOpen={() => undefined} onInvite={() => undefined} earned={earnings.lifetime} approved={3} />
        </Specimen>
        <Specimen name="Referral home banner · promotional">
          <ReferralHomeBanner variant="promo" onOpen={() => undefined} onInvite={() => undefined} earned={earnings.lifetime} approved={3} />
        </Specimen>
        <Specimen name="Referral hero card">
          <ReferralHeroCard onInvite={() => undefined} />
        </Specimen>
        <Specimen name="Earnings summary card">
          <EarningsSummaryCards earnings={earnings} />
        </Specimen>
        <Specimen name="Payout progress card · below / at minimum">
          <PayoutProgressCard eligibility={getPayoutEligibility(400)} />
          <PayoutProgressCard eligibility={getPayoutEligibility(600)} onViewDetails={() => undefined} />
        </Specimen>
        <Specimen name="Referral summary card">
          <ReferralSummaryCard total={5} inProgress={3} approved={1} />
        </Specimen>
        <Specimen name="Referral status chip">
          <View style={styles.wrap}>
            {REFERRAL_STATES.map((state) => (
              <ReferralStatusChip key={state} state={state} />
            ))}
          </View>
        </Specimen>
        <Specimen name="Reward status chip">
          <View style={styles.wrap}>
            {REWARD_STATUSES.map((status) => (
              <RewardStatusChip key={status} status={status} />
            ))}
          </View>
        </Specimen>
        {ram ? (
          <>
            <Specimen name="Five-stage progress tracker">
              <Card>
                <StageTracker state="app_installed" history={ram.history.slice(0, 2)} />
                <StageTracker state="verification" history={ram.history} />
                <StageTracker state="rejected" history={ram.history} />
              </Card>
            </Specimen>
            <Specimen name="Referral list card">
              <ReferralListCard referral={ram} now={current} onPress={() => undefined} />
            </Specimen>
            <Specimen name="Referral timeline">
              <Card>
                <ReferralTimeline state={ram.state} history={ram.history} currentNote="Waiting for Briz review" />
              </Card>
            </Specimen>
            <Specimen name="Expiry indicator">
              <ExpiryIndicator invitedAt={ram.invitedAt} state="registered" now={current} />
              <ExpiryIndicator invitedAt={new Date(current.getTime() - 6 * 86_400_000).toISOString()} state="invited" now={current} />
            </Specimen>
          </>
        ) : null}
        <Specimen name="Referral empty state">
          <Card>
            <StateBlock icon={Users} title="No referrals yet" message="Invite your first seller and earn NPR 200 when their store is approved.">
              <Button label="Invite a seller" />
            </StateBlock>
          </Card>
        </Specimen>
        <Specimen name="Invite phone number input">
          <Field label="Seller's phone number" value="98123" onChangeText={() => undefined} prefix="+977" keyboardType="phone-pad" error="Enter a valid phone number." />
        </Specimen>
        <Specimen name="Contact selector row">
          <Card>
            <ContactRow name="Binod Kirana Pasal" phone="9812345670" onPress={() => undefined} />
          </Card>
        </Specimen>
        <Specimen name="WhatsApp / SMS channel selector">
          <ChannelSelector value={channel} onChange={setChannel} />
        </Specimen>
        <Specimen name="Invite message preview">
          <InviteMessagePreview channel={channel} link={link} message={buildInviteMessage(channel, me.name, link)} />
        </Specimen>
        <Specimen name="Daily invite limit indicator">
          <DailyInviteLimit limit={getDailyLimit([], current)} />
          <DailyInviteLimit limit={{ used: 4, limit: 5, remaining: 1, reached: false }} />
          <DailyInviteLimit limit={{ used: 5, limit: 5, remaining: 0, reached: true }} />
        </Specimen>
        <Specimen name="Payout method card">
          <PayoutMethodCard kind="esewa" selected onPress={() => undefined} />
          <PayoutMethodCard kind="khalti" selected={false} onPress={() => undefined} />
          <PayoutMethodCard kind="bank" selected={false} onPress={() => undefined} />
        </Specimen>
        {hariReward ? (
          <Specimen name="Reward history row">
            <Card style={styles.flush}>
              {myRewards.map((reward, index) => {
                const referral = data.referrals.find((item) => item.id === reward.referralId);
                return <RewardHistoryRow key={reward.id} reward={reward} title={referral?.shopName ?? 'Seller'} last={index === myRewards.length - 1} />;
              })}
            </Card>
          </Specimen>
        ) : null}
        <Specimen name="Notification card · unread / read">
          <View style={styles.bleed}>
            <NotificationCard kind="approved" seller="Hari Electronics" at={current.toISOString()} read={false} now={current} onPress={() => undefined} />
            <NotificationCard kind="expired" seller="Krishna Shop" at={new Date(current.getTime() - 3 * 86_400_000).toISOString()} read now={current} onPress={() => undefined} />
          </View>
        </Specimen>
        <Specimen name="Confirmation modal">
          <Button label="Open confirmation modal" variant="outline" onPress={() => setModal(true)} />
        </Specimen>
        <Specimen name="Error / success state">
          <Notice tone="danger" message="This seller has already been invited by another Briz user." />
          <Notice tone="success" message="Referral code applied." />
          <Card>
            <StateBlock icon={CircleAlert} tone="danger" title="Something went wrong" message="We couldn't load your referrals. Check your connection and try again.">
              <Button label="Try again" variant="outline" />
            </StateBlock>
          </Card>
          <Card>
            <StateBlock icon={CircleCheck} tone="success" title="Invitation ready!" message="Your invitation has been prepared. We'll keep you updated when the seller joins Briz." />
          </Card>
        </Specimen>
        <Specimen name="Terms accordion">
          <Card style={styles.flush}>
            <TermsAccordionItem index={1} title="Reward eligibility" body="Rewards are paid only when the referred seller's store is approved by Briz." defaultOpen />
            <TermsAccordionItem index={6} title="Tracking period" body="Each referral is tracked for 7 days from the invitation." />
          </Card>
        </Specimen>
        <Specimen name="Buttons">
          <Button label="Primary" />
          <Button label="Secondary" variant="secondary" />
          <Button label="Outline" variant="outline" />
          <Button label="Success" variant="success" />
          <Button label="Danger" variant="danger" />
          <Button label="Disabled" disabled />
        </Specimen>
      </ScreenBody>
      <ConfirmModal visible={modal} title="Confirm payout details" message="Check these details before saving." confirmLabel="Confirm and save" onConfirm={() => setModal(false)} onCancel={() => setModal(false)}>
        <Card>
          <KeyValue label="Method" value="eSewa" />
          <KeyValue label="Account holder" value="Ram Thapa" />
          <KeyValue label="Wallet number" value="+977 984•••••01" />
        </Card>
      </ConfirmModal>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    specimen: { gap: theme.spacing.md },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
    flush: { padding: 0, gap: 0, overflow: 'hidden' },
    bleed: { borderRadius: theme.radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.outline },
  });
