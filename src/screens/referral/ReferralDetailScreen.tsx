import { Ban, BellRing, Check, CircleCheck, CircleX, Clock, Hourglass, RefreshCw, Send, TimerOff, X, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { ChannelSelector } from '../../components/referral/cards';
import { Appear } from '../../components/referral/motion';
import { Button, Notice, Sheet } from '../../components/referral/primitives';
import { ReferralStatusBadge } from '../../components/referral/status';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import { formatLongDate, formatShortDate } from '../../utils/referralFormat';
import type { InviteChannel, Referral, Reward } from '../../utils/referralModel';
import {
  REFERRAL_STAGES,
  REWARD_AMOUNT,
  STAGE_LABELS,
  formatNpr,
  getDaysLeft,
  getRewardOutcome,
  maskPhone,
  type ReferralStage,
  type RewardOutcome,
} from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';

type RowKind = 'done' | 'current' | 'upcoming' | 'failed' | 'skipped' | 'ended';
interface Row {
  key: string;
  label: string;
  kind: RowKind;
  description: string;
  /** Only real event dates — never invented. */
  date?: string;
}

/** What each stage means, in the referrer's words, for each way it can look. */
function describe(stage: ReferralStage, kind: RowKind, referral: Referral, rewardCancelled: boolean): string {
  const amount = formatNpr(REWARD_AMOUNT);
  switch (stage) {
    case 'invited':
      return `Invite sent on ${referral.channel === 'sms' ? 'SMS' : 'WhatsApp'}`;
    case 'app_installed':
      return kind === 'done' ? 'They installed Briz' : kind === 'skipped' ? 'Not completed' : 'Waiting for them to install Briz';
    case 'registered':
      return kind === 'done' ? 'They created a seller account' : kind === 'skipped' ? 'Not completed' : 'They create a seller account';
    case 'verification':
      return kind === 'done'
        ? 'Briz checked their store'
        : kind === 'current'
          ? 'Briz is reviewing their store'
          : kind === 'failed'
            ? 'Store wasn’t approved'
            : kind === 'skipped'
              ? 'Not completed'
              : 'Briz reviews their store';
    case 'approved':
      return kind === 'done' ? (rewardCancelled ? 'Store approved' : `Store approved · you earned ${amount}`) : kind === 'skipped' ? 'Not completed' : `You earn ${amount} here`;
  }
}

/**
 * The five stages, from what actually happened. In progress: done → current
 * (verification) → upcoming. Ended: the progression stops and the outcome is
 * the last row. Not eligible shows only the stages that occurred.
 */
function buildRows(referral: Referral, rewardCancelled: boolean): Row[] {
  const at = new Map<ReferralStage, string>(referral.history.map((entry) => [entry.stage, entry.at]));
  const state = referral.state;
  const rows: Row[] = [];
  for (const stage of REFERRAL_STAGES) {
    const date = at.get(stage);
    let kind: RowKind | null;
    if (state === 'rejected' && stage === 'verification') kind = 'failed';
    else if (date) kind = state === 'verification' && stage === 'verification' ? 'current' : 'done';
    else if (state === 'not_eligible') kind = null;
    else if (state === 'rejected' || state === 'expired') kind = 'skipped';
    else kind = 'upcoming';
    if (!kind) continue;
    rows.push({
      key: stage,
      label: STAGE_LABELS[stage],
      kind,
      date: kind === 'failed' ? (referral.endedAt ?? date) : date,
      description: describe(stage, kind, referral, rewardCancelled),
    });
  }
  if (state === 'expired') rows.push({ key: 'end', label: 'Expired', kind: 'ended', date: referral.endedAt, description: 'Didn’t join within 7 days' });
  if (state === 'not_eligible') rows.push({ key: 'end', label: 'Not eligible', kind: 'ended', date: referral.endedAt, description: 'Already registered on Briz' });
  return rows;
}

function Progress({ rows }: { rows: Row[] }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.section} testID="referral-timeline" accessibilityLabel="Referral progress">
      <ChatText variant="bodyXSmall" color="textSecondary" accessibilityRole="header">
        Progress
      </ChatText>
      <View>
        {rows.map((row, index) => {
          const last = index === rows.length - 1;
          const next = rows[index + 1];
          const color =
            row.kind === 'done'
              ? colors.accentSuccess
              : row.kind === 'failed'
                ? colors.accentDanger
                : row.kind === 'ended'
                  ? colors.textSecondary
                  : row.kind === 'current'
                    ? colors.accentPrimary
                    : colors.outline;
          const lineColor =
            row.kind === 'done' && next?.kind === 'done'
              ? colors.accentSuccess
              : row.kind === 'done' && next?.kind === 'current'
                ? colors.accentPrimary
                : colors.outline;
          const filled = row.kind === 'done' || row.kind === 'failed' || row.kind === 'ended';
          const titleVariant = row.kind === 'upcoming' || row.kind === 'skipped' ? 'bodySmall' : 'titleSmall';
          return (
            <View key={row.key} style={styles.row} testID={`timeline-${row.key}-${row.kind}`}>
              <View style={styles.rail}>
                <View
                  style={[
                    styles.dot,
                    { borderColor: color },
                    filled && { backgroundColor: color },
                    row.kind === 'current' && [styles.dotCurrent, { backgroundColor: colors.accentPrimaryContainer }],
                    row.kind === 'skipped' && { backgroundColor: colors.surfaceDim },
                  ]}
                >
                  {row.kind === 'done' ? <Check size={11} color={colors.textOnAccent} strokeWidth={2.75} /> : null}
                  {row.kind === 'failed' || row.kind === 'ended' ? <X size={11} color={colors.textOnAccent} strokeWidth={2.75} /> : null}
                  {row.kind === 'current' ? <View style={[styles.core, { backgroundColor: color }]} /> : null}
                </View>
                {!last ? <View style={[styles.line, { backgroundColor: lineColor }]} /> : null}
              </View>
              <View style={[styles.rowBody, last && styles.rowBodyLast]}>
                <View style={styles.rowTop}>
                  <ChatText
                    variant={titleVariant}
                    color={row.kind === 'failed' ? 'accentDanger' : row.kind === 'current' ? 'accentPrimary' : row.kind === 'upcoming' || row.kind === 'skipped' ? 'textSecondary' : 'textPrimary'}
                    style={styles.flex}
                  >
                    {row.label}
                  </ChatText>
                  {row.date ? (
                    <ChatText variant="bodyXSmall" color="textSecondary" style={styles.tabular}>
                      {formatShortDate(row.date)}
                    </ChatText>
                  ) : null}
                </View>
                <ChatText variant="bodyXSmall" color="textSecondary">
                  {row.description}
                </ChatText>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

interface InfoCopy {
  tone: Tone;
  icon: LucideIcon;
  title: string;
  body: string;
  reason?: string;
}

/** One information card for where the referral — and the NPR 200 — stands. */
function infoFor(referral: Referral, reward: Reward | undefined, outcome: RewardOutcome, now: Date): InfoCopy {
  const amount = formatNpr(reward?.amount ?? REWARD_AMOUNT);
  const approvedAt = referral.history.find((entry) => entry.stage === 'approved')?.at;
  const approved = approvedAt ? formatShortDate(approvedAt) : '';
  switch (outcome) {
    case 'pending': {
      if (referral.state === 'verification') return { tone: 'primary', icon: Hourglass, title: `${amount} pending`, body: `Briz is reviewing their store. You'll earn ${amount} once it's approved.` };
      if (referral.state === 'registered') return { tone: 'primary', icon: Clock, title: `${amount} pending`, body: 'They joined Briz. You earn the reward once their store is approved.' };
      const days = getDaysLeft(referral.invitedAt, now);
      return { tone: 'neutral', icon: Clock, title: `${amount} pending`, body: `They have ${days} day${days === 1 ? '' : 's'} left to join. You earn the reward once their store is approved.` };
    }
    case 'earned':
      return { tone: 'success', icon: CircleCheck, title: `${amount} earned`, body: `Added to your balance ${approved}. Not paid yet: withdraw it from My referrals.` };
    case 'processing':
      return { tone: 'primary', icon: RefreshCw, title: `${amount} · payout processing`, body: `Earned ${approved}. Your withdrawal with this reward is on its way.` };
    case 'paid':
      return { tone: 'success', icon: CircleCheck, title: `${amount} paid`, body: `Earned ${approved}${reward?.paidAt ? ` and paid to you ${formatShortDate(reward.paidAt)}` : ' and paid to you'}.` };
    case 'cancelled':
      return { tone: 'danger', icon: Ban, title: 'Reward cancelled', body: "The store was approved, but this referral's reward was cancelled.", reason: reward?.cancelReason };
    case 'not_earned':
      return referral.state === 'expired'
        ? { tone: 'neutral', icon: TimerOff, title: 'Invite expired', body: "They didn't join within 7 days, so no reward was earned. You can invite them again." }
        : { tone: 'danger', icon: CircleX, title: 'Store not approved', body: 'No reward for this referral. You only earn it when the store is approved.', reason: referral.endReason };
    case 'not_eligible':
      return { tone: 'neutral', icon: Ban, title: 'Not eligible', body: 'This seller was already on Briz, so no reward is available for this referral.' };
  }
}

function InfoCard({ info }: { info: InfoCopy }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, info.tone);
  const neutral = info.tone === 'neutral';
  const Icon = info.icon;
  return (
    <View
      style={[
        styles.info,
        neutral
          ? { backgroundColor: colors.surfaceDim, borderColor: colors.outline }
          : { backgroundColor: container, borderColor: 'transparent' },
      ]}
      testID="detail-info"
    >
      <View style={styles.infoIcon}>
        <Icon size={18} color={foreground} strokeWidth={1.75} />
      </View>
      <View style={styles.infoText}>
        <ChatText variant="titleSmall">{info.title}</ChatText>
        <ChatText variant="bodySmall" color="textSecondary">
          {info.body}
        </ChatText>
        {info.reason ? (
          <ChatText variant="bodyXSmall" color="textPrimary" style={styles.reason} testID="detail-reason">
            Reason: {info.reason}
          </ChatText>
        ) : null}
      </View>
    </View>
  );
}

function formatNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 ? `+977 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}

/**
 * Referral detail as a bottom sheet over My referrals — just what matters:
 * who (name, number, invite date, status), progress with a line per step,
 * one information card for the outcome, and Send reminder / Invite again
 * when it applies.
 */
export function ReferralDetailSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const nav = useReferralNav();
  const styles = useThemedStyles(createStyles);
  const { myReferrals, myRewards, dispatch, device, now } = useReferralStore();
  const [reminding, setReminding] = useState(false);
  const [channel, setChannel] = useState<InviteChannel>(device.whatsappInstalled ? 'whatsapp' : 'sms');
  const [sentFor, setSentFor] = useState<string | null>(null);

  const referral = id ? myReferrals.find((item) => item.id === id) : undefined;
  const close = () => {
    setReminding(false);
    onClose();
  };
  if (!referral) return <Sheet visible={false} title="Referral" onClose={close}>{null}</Sheet>;

  const reward = myRewards.find((item) => item.referralId === referral.id);
  const title = referral.shopName ?? referral.sellerName ?? maskPhone(referral.phone);
  const state = referral.state;
  const outcome = getRewardOutcome(state, reward?.status);
  const canRemind = state === 'invited' || state === 'app_installed' || state === 'registered';
  const rows = buildRows(referral, outcome === 'cancelled');

  const sendReminder = () => {
    dispatch({ type: 'REMIND', referralId: referral.id, channel: device.whatsappInstalled ? channel : 'sms' });
    triggerHaptic('success');
    setSentFor(referral.id);
    setReminding(false);
  };

  return (
    <Sheet visible title={reminding ? 'Remind seller' : title} onClose={close} testID="referral-sheet">
      {reminding ? (
        // Reminder step stays inside the same sheet: pick a channel, send.
        <Appear key="remind" distance={6} duration={180} style={styles.stack} testID="remind-sheet">
          <ChatText variant="body" color="textSecondary">
            Send a friendly reminder to {title} to continue joining Briz.
          </ChatText>
          {device.whatsappInstalled ? <ChannelSelector value={channel} onChange={setChannel} /> : <Notice tone="neutral" message="Reminder will be sent via SMS." />}
          <View style={styles.actions}>
            <Button label="Send reminder" icon={Send} onPress={sendReminder} testID="sheet-send" />
            <Button label="Back" variant="ghost" size="md" onPress={() => setReminding(false)} />
          </View>
        </Appear>
      ) : (
        <Appear key={`detail-${referral.id}`} distance={6} duration={180} style={styles.stack} testID={`detail-${referral.id}`}>
          {/* Who: the name is the sheet's title; seller name, status, number and invite date sit under it. */}
          <View style={styles.identity}>
            <View style={styles.identityTop}>
              {referral.shopName && referral.sellerName ? (
                <ChatText variant="bodySmall" color="textPrimary" numberOfLines={1} style={styles.flex}>
                  {referral.sellerName}
                </ChatText>
              ) : null}
              <ReferralStatusBadge state={state} testID="detail-status" />
            </View>
            <ChatText variant="bodySmall" color="textSecondary" style={styles.tabular} testID="detail-number">
              {formatNumber(referral.phone)} · Invited {formatLongDate(referral.invitedAt)}
            </ChatText>
          </View>

          {sentFor === referral.id ? (
            <Appear distance={6} duration={180}>
              <Notice tone="success" title="Reminder sent" message={`Sent a friendly reminder to ${title}.`} testID="detail-sent-note" />
            </Appear>
          ) : null}

          <Progress rows={rows} />
          <InfoCard info={infoFor(referral, reward, outcome, now())} />

          {canRemind ? (
            <Button
              label="Send reminder"
              icon={BellRing}
              onPress={() => {
                setChannel(device.whatsappInstalled ? 'whatsapp' : 'sms');
                setReminding(true);
              }}
              testID="send-reminder"
            />
          ) : state === 'expired' ? (
            <Button
              label="Invite again"
              icon={Send}
              variant="outline"
              onPress={() => {
                close();
                nav.push({ name: 'invite', phone: referral.phone, sellerName: referral.sellerName, shopName: referral.shopName });
              }}
              testID="invite-again"
            />
          ) : null}
        </Appear>
      )}
    </Sheet>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    tabular: { fontVariant: ['tabular-nums'] },
    stack: { gap: theme.spacing.xl },
    actions: { gap: theme.spacing.sm },
    identity: {
      gap: theme.spacing.xs,
      paddingBottom: theme.spacing.xl,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outline,
    },
    identityTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md },
    section: { gap: theme.spacing.lg },
    row: { flexDirection: 'row', gap: theme.spacing.lg },
    rail: { alignItems: 'center', width: 20 },
    dot: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
    },
    dotCurrent: { borderWidth: 2 },
    core: { width: 6, height: 6, borderRadius: 3 },
    line: { width: 2, flex: 1, minHeight: 16, marginVertical: 2 },
    rowBody: { flex: 1, gap: 2, paddingBottom: theme.spacing.lg },
    rowBodyLast: { paddingBottom: 0 },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minHeight: 20 },
    info: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.lg,
      padding: theme.spacing.xl,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
    },
    infoIcon: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
    infoText: { flex: 1, gap: theme.spacing.xs },
    reason: { marginTop: theme.spacing.xxs },
  });
