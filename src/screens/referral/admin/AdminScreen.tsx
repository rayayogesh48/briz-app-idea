import {
  ArrowLeft,
  Ban,
  CircleCheck,
  Flag,
  FlagOff,
  Search,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatText } from '../../../components/chat/primitives/ChatText';
import { getMethodLabel } from '../../../components/referral/cards';
import { Button, Card, ConfirmModal, Divider, Field, FilterChips, KeyValue, Notice, StateBlock } from '../../../components/referral/primitives';
import { ReferralStatusChip, RewardStatusChip } from '../../../components/referral/status';
import { ADMIN_NAME } from '../../../mocks/referral';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { formatDateTime, formatLongDate, formatShortDate, fromDateInput, toDateInput } from '../../../utils/referralFormat';
import { referralLink, type Payout, type Referral, type Referrer, type Reward } from '../../../utils/referralModel';
import {
  PAYOUT_MINIMUM,
  REFERRAL_STAGES,
  STAGE_LABELS,
  formatNpr,
  formatPhone,
  getExpiresAt,
  getPayoutReadiness,
  getReferralStateLabel,
  isActiveState,
  isEndState,
  maskAccount,
  maskPhone,
  type PayoutReadiness,
  type ReferralState,
  type RewardStatus,
} from '../../../utils/referralRules';
import { useReferralStore } from '../ReferralStore';

const WIDE = 960;

type Tab = 'referrals' | 'payouts';
type StageFilter = 'all' | ReferralState;
type RewardFilter = 'all' | RewardStatus | 'none';
type DateFilter = 'all' | '7d' | '30d';

const READINESS: Record<PayoutReadiness, { label: string; tone: 'success' | 'warning' | 'neutral' }> = {
  ready: { label: 'Eligible', tone: 'success' },
  below_minimum: { label: `Below ${formatNpr(PAYOUT_MINIMUM)}`, tone: 'neutral' },
  no_method: { label: 'No payout method', tone: 'warning' },
};

function Tag({ label, tone, icon: Icon }: { label: string; tone: 'success' | 'warning' | 'neutral' | 'danger'; icon?: LucideIcon }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const map = {
    success: [colors.accentSuccess, colors.accentSuccessContainer],
    warning: [colors.accentWarning, colors.accentWarningContainer],
    danger: [colors.accentDanger, colors.accentDangerContainer],
    neutral: [colors.textSecondary, colors.surfaceContainer],
  } as const;
  const [fg, bg] = map[tone];
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      {Icon ? <Icon size={12} color={fg} strokeWidth={2.25} /> : null}
      <ChatText variant="labelSmall" style={{ color: fg }}>
        {label}
      </ChatText>
    </View>
  );
}

/** Two-column panel layout on wide screens; a single column with a back link on narrow ones. */
function SplitView({ wide, list, detail, onCloseDetail }: { wide: boolean; list: ReactNode; detail: ReactNode | null; onCloseDetail: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  if (wide) {
    return (
      <View style={styles.split}>
        <View style={styles.splitList}>{list}</View>
        {detail ? (
          <View style={styles.splitDetail}>
            <ScrollView contentContainerStyle={styles.detailContent}>
              <Pressable onPress={onCloseDetail} accessibilityRole="button" accessibilityLabel="Close details" style={styles.closeDetail} hitSlop={8}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
              {detail}
            </ScrollView>
          </View>
        ) : null}
      </View>
    );
  }
  if (detail) {
    return (
      <ScrollView contentContainerStyle={styles.detailContent}>
        <Button label="Back to list" variant="ghost" icon={ArrowLeft} size="md" fullWidth={false} onPress={onCloseDetail} />
        {detail}
      </ScrollView>
    );
  }
  return <View style={styles.flex}>{list}</View>;
}

/**
 * Admin panel (spec §22–23): referral management and the payout queue. A
 * desktop / tablet web layout reached from the prototype; on a phone-width
 * window it collapses to one column.
 */
export function AdminScreen({ onExit }: { onExit: () => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('referrals');

  return (
    <View style={[styles.root, { paddingTop: insets.top }]} testID="admin">
      <View style={styles.topbar}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <ChatText variant="titleSmall" color="textOnAccent">
              b
            </ChatText>
          </View>
          <View>
            <ChatText variant="titleSmall">Briz Admin</ChatText>
            {wide ? (
              <ChatText variant="caption" color="textSecondary">
                Refer & Earn
              </ChatText>
            ) : null}
          </View>
        </View>
        <View style={styles.tabs} accessibilityRole="tablist">
          {(
            [
              ['referrals', 'Referrals', Users],
              ['payouts', 'Payout queue', Wallet],
            ] as const
          ).map(([id, label, Icon]) => {
            const selected = tab === id;
            return (
              <Pressable
                key={id}
                onPress={() => setTab(id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                testID={`admin-tab-${id}`}
                style={[styles.tab, selected && styles.tabSelected]}
              >
                <Icon size={16} color={selected ? colors.accentPrimary : colors.textSecondary} strokeWidth={2} />
                <ChatText variant="titleSmall" color={selected ? 'accentPrimary' : 'textSecondary'}>
                  {label}
                </ChatText>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.topRight}>
          {wide ? (
            <ChatText variant="bodyXSmall" color="textSecondary">
              Signed in as {ADMIN_NAME}
            </ChatText>
          ) : null}
          <Button label={wide ? 'Back to app' : 'App'} variant="outline" size="md" fullWidth={false} icon={ArrowLeft} onPress={onExit} testID="admin-exit" />
        </View>
      </View>
      {tab === 'referrals' ? <ReferralsAdmin wide={wide} /> : <PayoutQueue wide={wide} />}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Referral management (§22)
// ---------------------------------------------------------------------------

function ReferralsAdmin({ wide }: { wide: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, now } = useReferralStore();
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState<StageFilter>('all');
  const [reward, setReward] = useState<RewardFilter>('all');
  const [range, setRange] = useState<DateFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const current = now();

  const referrerOf = (referral: Referral) => data.referrers.find((item) => item.id === referral.referrerId);
  const rewardOf = (referral: Referral) => data.rewards.find((item) => item.referralId === referral.id);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const since = range === '7d' ? current.getTime() - 7 * 86_400_000 : range === '30d' ? current.getTime() - 30 * 86_400_000 : 0;
    return data.referrals
      .filter((referral) => {
        const r = rewardOf(referral);
        if (stage !== 'all' && referral.state !== stage) return false;
        if (reward !== 'all' && (reward === 'none' ? !!r : r?.status !== reward)) return false;
        if (new Date(referral.invitedAt).getTime() < since) return false;
        if (!q) return true;
        const referrer = referrerOf(referral);
        return [referral.shopName, referral.sellerName, referrer?.name, referral.phone, referral.linkToken].some((value) => value?.toLowerCase().includes(q));
      })
      .sort((a, b) => b.invitedAt.localeCompare(a.invitedAt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, query, stage, reward, range]);

  const selected = data.referrals.find((referral) => referral.id === selectedId) ?? null;

  const list = (
    <ScrollView contentContainerStyle={styles.listContent} stickyHeaderIndices={wide ? [1] : undefined}>
      <View style={styles.filters}>
        <View style={styles.search}>
          <Search size={16} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search referrer, seller, shop, phone or code"
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
            accessibilityLabel="Search referrals"
            testID="admin-search"
          />
        </View>
        <FilterChips<StageFilter>
          value={stage}
          onChange={setStage}
          testIDPrefix="admin-stage"
          options={[
            { id: 'all', label: 'All stages' },
            ...REFERRAL_STAGES.map((id) => ({ id, label: STAGE_LABELS[id] })),
            { id: 'rejected', label: 'Rejected' },
            { id: 'expired', label: 'Expired' },
            { id: 'not_eligible', label: 'Not eligible' },
          ]}
        />
        <View style={styles.filterRow}>
          <FilterChips<RewardFilter>
            value={reward}
            onChange={setReward}
            testIDPrefix="admin-reward"
            options={[
              { id: 'all', label: 'Any reward' },
              { id: 'none', label: 'No reward yet' },
              { id: 'earned', label: 'Earned' },
              { id: 'processing', label: 'Processing' },
              { id: 'paid', label: 'Paid' },
              { id: 'cancelled', label: 'Cancelled' },
            ]}
          />
        </View>
        <FilterChips<DateFilter>
          value={range}
          onChange={setRange}
          options={[
            { id: 'all', label: 'All dates' },
            { id: '7d', label: 'Invited last 7 days' },
            { id: '30d', label: 'Last 30 days' },
          ]}
        />
        <ChatText variant="bodyXSmall" color="textSecondary">
          {rows.length} referral{rows.length === 1 ? '' : 's'}
        </ChatText>
      </View>

      {wide ? (
        <View style={[styles.tr, styles.th]}>
          {['Referrer', 'Referred seller', 'Phone', 'Referral stage', 'Invited', 'Expires', 'Reward status', 'Reward'].map((label, index) => (
            <ChatText key={label} variant="labelSmall" color="textSecondary" style={[styles.td, COLUMN_FLEX[index] ? { flex: COLUMN_FLEX[index] } : null]}>
              {label.toUpperCase()}
            </ChatText>
          ))}
        </View>
      ) : null}

      {rows.length === 0 ? <StateBlock icon={Search} tone="neutral" title="No referrals match" message="Clear a filter or search for something else." /> : null}
      {rows.map((referral) => {
        const referrer = referrerOf(referral);
        const r = rewardOf(referral);
        const isSelected = referral.id === selectedId;
        const seller = referral.shopName ?? referral.sellerName ?? '—';
        return wide ? (
          <Pressable
            key={referral.id}
            onPress={() => setSelectedId(referral.id)}
            accessibilityRole="button"
            accessibilityLabel={`${seller}, referred by ${referrer?.name}. ${getReferralStateLabel(referral.state)}`}
            testID={`admin-row-${referral.id}`}
            style={({ pressed }) => [styles.tr, isSelected && styles.trSelected, pressed && styles.pressed]}
          >
            <ChatText variant="bodySmall" style={[styles.td, { flex: COLUMN_FLEX[0] }]} numberOfLines={1}>
              {referrer?.name}
            </ChatText>
            <View style={[styles.td, styles.sellerCell, { flex: COLUMN_FLEX[1] }]}>
              <ChatText variant="titleSmall" numberOfLines={1} style={styles.flexShrink}>
                {seller}
              </ChatText>
              {referral.suspicious ? <Flag size={14} color={colors.accentDanger} strokeWidth={2.25} accessibilityLabel="Flagged as suspicious" /> : null}
            </View>
            <ChatText variant="bodyXSmall" style={[styles.td, { flex: COLUMN_FLEX[2] }]} numberOfLines={1}>
              {formatPhone(referral.phone)}
            </ChatText>
            <View style={[styles.td, { flex: COLUMN_FLEX[3] }]}>
              <ReferralStatusChip state={referral.state} size="sm" />
            </View>
            <ChatText variant="bodyXSmall" style={[styles.td, { flex: COLUMN_FLEX[4] }]}>
              {formatShortDate(referral.invitedAt)}
            </ChatText>
            <ChatText variant="bodyXSmall" color="textSecondary" style={[styles.td, { flex: COLUMN_FLEX[5] }]}>
              {formatShortDate(getExpiresAt(referral.invitedAt))}
            </ChatText>
            <View style={[styles.td, { flex: COLUMN_FLEX[6] }]}>{r ? <RewardStatusChip status={r.status} size="sm" /> : <ChatText variant="bodyXSmall" color="textSecondary">—</ChatText>}</View>
            <ChatText variant="bodySmall" style={[styles.td, { flex: COLUMN_FLEX[7] }]}>
              {r ? formatNpr(r.amount) : '—'}
            </ChatText>
          </Pressable>
        ) : (
          <Pressable key={referral.id} onPress={() => setSelectedId(referral.id)} testID={`admin-row-${referral.id}`} style={({ pressed }) => [styles.mobileRow, pressed && styles.pressed]}>
            <View style={styles.rowBetween}>
              <ChatText variant="titleSmall" style={styles.flex} numberOfLines={1}>
                {seller}
              </ChatText>
              <ReferralStatusChip state={referral.state} size="sm" />
            </View>
            <ChatText variant="bodyXSmall" color="textSecondary">
              by {referrer?.name} · {formatPhone(referral.phone)} · Invited {formatShortDate(referral.invitedAt)}
            </ChatText>
            {r ? (
              <View style={styles.rowGap}>
                <RewardStatusChip status={r.status} size="sm" />
                <ChatText variant="bodyXSmall">{formatNpr(r.amount)}</ChatText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );

  return <SplitView wide={wide} list={list} detail={selected ? <ReferralAdminDetail referral={selected} /> : null} onCloseDetail={() => setSelectedId(null)} />;
}

const COLUMN_FLEX = [1.1, 1.4, 1.2, 1.2, 0.7, 0.7, 1.1, 0.8];

function eligibilityOf(referral: Referral, reward?: Reward): { label: string; tone: 'success' | 'warning' | 'neutral' | 'danger' } {
  if (referral.state === 'not_eligible') return { label: 'Not eligible — already registered or referred', tone: 'neutral' };
  if (referral.state === 'expired') return { label: 'Expired — tracking window ended', tone: 'neutral' };
  if (referral.state === 'rejected') return { label: 'Store rejected — no reward', tone: 'danger' };
  if (reward?.status === 'cancelled') return { label: 'Reward cancelled', tone: 'danger' };
  if (referral.state === 'approved') return { label: 'Eligible — reward earned', tone: 'success' };
  return { label: 'Eligible — reward after approval', tone: 'warning' };
}

function ReferralAdminDetail({ referral }: { referral: Referral }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, dispatch, dispatchRaw } = useReferralStore();
  const [reasonOpen, setReasonOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [done, setDone] = useState<string | null>(null);

  const referrer = data.referrers.find((item) => item.id === referral.referrerId) as Referrer;
  const reward = data.rewards.find((item) => item.referralId === referral.id);
  const eligibility = eligibilityOf(referral, reward);
  const cancellable = reward && (reward.status === 'earned' || reward.status === 'processing');

  return (
    <View style={styles.detail} testID={`admin-detail-${referral.id}`}>
      <View style={styles.rowBetween}>
        <View style={styles.flex}>
          <ChatText variant="labelSmall" color="textSecondary">
            REFERRAL {referral.id.toUpperCase()}
          </ChatText>
          <ChatText variant="titleLarge">{referral.shopName ?? referral.sellerName}</ChatText>
        </View>
        <ReferralStatusChip state={referral.state} />
      </View>
      {referral.suspicious ? <Notice tone="danger" title="Flagged as suspicious" message="Review before approving any reward for this referral." /> : null}
      {done ? <Notice tone="success" message={done} /> : null}

      <View style={styles.detailGrid}>
        <Card style={styles.gridCell}>
          <ChatText variant="titleSmall">Referrer</ChatText>
          <KeyValue label="Name" value={referrer.name} />
          <KeyValue label="Phone" value={formatPhone(referrer.phone)} />
          <KeyValue label="Referral code" value={referrer.code} />
          <KeyValue label="Payout method" value={referrer.method ? `${getMethodLabel(referrer.method.kind)} (verified)` : 'Not set'} />
        </Card>
        <Card style={styles.gridCell}>
          <ChatText variant="titleSmall">Referred seller</ChatText>
          <KeyValue label="Seller" value={referral.sellerName ?? '—'} />
          <KeyValue label="Shop" value={referral.shopName ?? '—'} />
          <KeyValue label="Phone" value={formatPhone(referral.phone)} />
          <KeyValue label="Invited via" value={referral.channel === 'whatsapp' ? 'WhatsApp' : 'SMS'} />
        </Card>
      </View>

      <Card>
        <ChatText variant="titleSmall">Referral link & code</ChatText>
        <ChatText variant="bodySmall" selectable>
          {referralLink(referral.linkToken)}
        </ChatText>
        <KeyValue label="Code" value={referral.linkToken} />
        <KeyValue label="Tracking window" value={`${formatLongDate(referral.invitedAt)} – ${formatLongDate(getExpiresAt(referral.invitedAt))}`} />
      </Card>

      <Card>
        <ChatText variant="titleSmall">Stage history</ChatText>
        {referral.history.map((entry) => (
          <View key={entry.stage} style={styles.rowBetween}>
            <View style={styles.rowGap}>
              <CircleCheck size={14} color={colors.accentSuccess} />
              <ChatText variant="bodySmall">{STAGE_LABELS[entry.stage]}</ChatText>
            </View>
            <ChatText variant="bodyXSmall" color="textSecondary">
              {formatDateTime(entry.at)}
            </ChatText>
          </View>
        ))}
        {isEndState(referral.state) && referral.endedAt ? (
          <View style={styles.rowBetween}>
            <View style={styles.rowGap}>
              <Ban size={14} color={colors.textSecondary} />
              <ChatText variant="bodySmall">{getReferralStateLabel(referral.state)}</ChatText>
            </View>
            <ChatText variant="bodyXSmall" color="textSecondary">
              {formatDateTime(referral.endedAt)}
            </ChatText>
          </View>
        ) : null}
        {referral.endReason ? (
          <ChatText variant="bodyXSmall" color="textSecondary">
            Reason shown to referrer: {referral.endReason}
          </ChatText>
        ) : null}
      </Card>

      <Card>
        <ChatText variant="titleSmall">Reward & eligibility</ChatText>
        <View style={styles.rowBetween}>
          <ChatText variant="bodySmall" color="textSecondary">
            Eligibility
          </ChatText>
          <Tag label={eligibility.label} tone={eligibility.tone} />
        </View>
        <View style={styles.rowBetween}>
          <ChatText variant="bodySmall" color="textSecondary">
            Reward status
          </ChatText>
          {reward ? <RewardStatusChip status={reward.status} size="sm" /> : <ChatText variant="bodySmall">Not earned yet</ChatText>}
        </View>
        {reward ? <KeyValue label="Amount" value={formatNpr(reward.amount)} /> : null}
        {reward?.cancelReason ? <KeyValue label="Cancellation reason" value={reward.cancelReason} /> : null}
      </Card>

      <View style={styles.actionsRow}>
        <Button
          label={referral.suspicious ? 'Remove suspicious flag' : 'Flag as suspicious'}
          icon={referral.suspicious ? FlagOff : Flag}
          variant="outline"
          size="md"
          fullWidth={false}
          onPress={() => dispatchRaw({ type: 'TOGGLE_SUSPICIOUS', referralId: referral.id })}
          testID="admin-flag"
        />
        {cancellable ? (
          <Button label="Cancel reward" icon={Ban} variant="danger" size="md" fullWidth={false} onPress={() => setReasonOpen(true)} testID="admin-cancel-reward" />
        ) : null}
        {isActiveState(referral.state) && referral.state === 'verification' ? (
          <Button
            label="Approve store"
            variant="success"
            size="md"
            fullWidth={false}
            onPress={() => dispatch({ type: 'REFERRAL_EVENT', referralId: referral.id, event: { type: 'APPROVE' } })}
            testID="admin-approve"
          />
        ) : null}
      </View>

      <ConfirmModal
        visible={reasonOpen}
        title="Cancel reward"
        message="The referrer will see this reason on the referral. Keep it clear and respectful; don't include private details."
        confirmLabel="Continue"
        confirmDisabled={reason.trim().length < 5}
        destructive
        onConfirm={() => {
          setReasonOpen(false);
          setConfirmOpen(true);
        }}
        onCancel={() => setReasonOpen(false)}
        testID="cancel-reason-modal"
      >
        <Field label="Cancellation reason (required)" value={reason} onChangeText={setReason} placeholder="e.g. The seller account was found to be a duplicate." testID="cancel-reason" />
      </ConfirmModal>
      <ConfirmModal
        visible={confirmOpen}
        title={`Cancel ${formatNpr(reward?.amount ?? 0)} reward?`}
        message={`${referrer.name} will no longer receive this reward for ${referral.shopName ?? 'this seller'}. This can't be undone.`}
        confirmLabel="Cancel reward"
        cancelLabel="Keep reward"
        destructive
        onConfirm={() => {
          if (reward) dispatch({ type: 'CANCEL_REWARD', rewardId: reward.id, reason });
          setConfirmOpen(false);
          setDone('Reward cancelled. The referrer can see the reason.');
          setReason('');
        }}
        onCancel={() => setConfirmOpen(false)}
        testID="cancel-confirm-modal"
      >
        <Card>
          <KeyValue label="Reason" value={reason} />
        </Card>
      </ConfirmModal>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Payout queue (§23)
// ---------------------------------------------------------------------------

interface QueueGroup {
  referrer: Referrer;
  earned: Reward[];
  total: number;
  readiness: PayoutReadiness;
  processing?: Payout;
  lastPaid?: Payout;
}

function PayoutQueue({ wide }: { wide: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, dispatch } = useReferralStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const groups: QueueGroup[] = useMemo(
    () =>
      data.referrers
        .map((referrer) => {
          const earned = data.rewards.filter((reward) => reward.referrerId === referrer.id && reward.status === 'earned');
          const total = earned.reduce((sum, reward) => sum + reward.amount, 0);
          const payouts = data.payouts.filter((payout) => payout.referrerId === referrer.id);
          return {
            referrer,
            earned,
            total,
            readiness: getPayoutReadiness(total, !!referrer.method?.verified),
            processing: payouts.find((payout) => payout.status === 'processing'),
            lastPaid: payouts.filter((payout) => payout.status === 'paid').sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? ''))[0],
          };
        })
        .filter((group) => group.earned.length > 0 || group.processing)
        .sort((a, b) => Number(b.readiness === 'ready') - Number(a.readiness === 'ready') || b.total - a.total),
    [data],
  );
  const readyGroups = groups.filter((group) => group.readiness === 'ready');
  const chosen = readyGroups.filter((group) => selected.includes(group.referrer.id));
  const paidHistory = data.payouts.filter((payout) => payout.status === 'paid').sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? ''));
  const open = groups.find((group) => group.referrer.id === openId) ?? null;

  const list = (
    <ScrollView contentContainerStyle={styles.listContent}>
      {flash ? <Notice tone="success" message={flash} testID="queue-flash" /> : null}
      <ChatText variant="bodyXSmall" color="textSecondary">
        Earned rewards grouped by referrer. A referrer is eligible at {formatNpr(PAYOUT_MINIMUM)} with a verified payout method in their name.
      </ChatText>

      {chosen.length > 0 ? (
        <View style={styles.bulkBar} testID="bulk-bar">
          <ChatText variant="titleSmall" style={styles.flex}>
            {chosen.length} recipient{chosen.length === 1 ? '' : 's'} · {chosen.reduce((sum, group) => sum + group.earned.length, 0)} rewards ·{' '}
            {formatNpr(chosen.reduce((sum, group) => sum + group.total, 0))}
          </ChatText>
          <Button label="Start processing" size="md" fullWidth={false} onPress={() => setBulkOpen(true)} testID="bulk-start" />
        </View>
      ) : null}

      {wide ? (
        <View style={[styles.tr, styles.th]}>
          <View style={styles.checkCell} />
          {['Referrer', 'Rewards', 'Total', 'Method', 'Account name', 'Account', 'Eligibility', 'Status'].map((label, index) => (
            <ChatText key={label} variant="labelSmall" color="textSecondary" style={[styles.td, { flex: QUEUE_FLEX[index] }]}>
              {label.toUpperCase()}
            </ChatText>
          ))}
        </View>
      ) : null}

      {groups.length === 0 ? <StateBlock icon={Wallet} tone="neutral" title="Queue is empty" message="No earned rewards are waiting for payout." /> : null}
      {groups.map((group) => {
        const ready = group.readiness === 'ready';
        const isChecked = selected.includes(group.referrer.id);
        const method = group.processing?.method ?? group.referrer.method;
        const status = group.processing ? <RewardStatusChip status="processing" size="sm" /> : <RewardStatusChip status="earned" size="sm" />;
        const readiness = READINESS[group.readiness];
        const checkbox = (
          <Pressable
            onPress={() => setSelected((current) => (isChecked ? current.filter((id) => id !== group.referrer.id) : [...current, group.referrer.id]))}
            disabled={!ready}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isChecked, disabled: !ready }}
            accessibilityLabel={`Select ${group.referrer.name}`}
            testID={`select-${group.referrer.id}`}
            style={[styles.checkCell, !ready && styles.disabled]}
            hitSlop={8}
          >
            <View style={[styles.checkbox, isChecked && { backgroundColor: colors.accentPrimary, borderColor: colors.accentPrimary }]}>
              {isChecked ? <CircleCheck size={12} color={colors.textOnAccent} /> : null}
            </View>
          </Pressable>
        );
        return wide ? (
          <Pressable
            key={group.referrer.id}
            onPress={() => setOpenId(group.referrer.id)}
            testID={`queue-row-${group.referrer.id}`}
            style={({ pressed }) => [styles.tr, openId === group.referrer.id && styles.trSelected, pressed && styles.pressed]}
          >
            {checkbox}
            <ChatText variant="titleSmall" style={[styles.td, { flex: QUEUE_FLEX[0] }]}>
              {group.referrer.name}
            </ChatText>
            <ChatText variant="bodySmall" style={[styles.td, { flex: QUEUE_FLEX[1] }]}>
              {group.processing ? group.processing.rewardIds.length : group.earned.length}
            </ChatText>
            <ChatText variant="labelLarge" style={[styles.td, { flex: QUEUE_FLEX[2] }]}>
              {formatNpr(group.processing ? group.processing.amount : group.total)}
            </ChatText>
            <ChatText variant="bodySmall" style={[styles.td, { flex: QUEUE_FLEX[3] }]}>
              {method ? getMethodLabel(method.kind) : '—'}
            </ChatText>
            <ChatText variant="bodySmall" style={[styles.td, { flex: QUEUE_FLEX[4] }]} numberOfLines={1}>
              {method?.accountHolder ?? '—'}
            </ChatText>
            <ChatText variant="bodyXSmall" style={[styles.td, { flex: QUEUE_FLEX[5] }]}>
              {method ? (method.kind === 'bank' ? maskAccount(method.accountNumber) : maskPhone(method.accountNumber)) : '—'}
            </ChatText>
            <View style={[styles.td, { flex: QUEUE_FLEX[6] }]}>
              {group.processing ? <Tag label="In payout" tone="neutral" /> : <Tag label={readiness.label} tone={readiness.tone} />}
            </View>
            <View style={[styles.td, { flex: QUEUE_FLEX[7] }]}>{status}</View>
          </Pressable>
        ) : (
          <Pressable key={group.referrer.id} onPress={() => setOpenId(group.referrer.id)} testID={`queue-row-${group.referrer.id}`} style={({ pressed }) => [styles.mobileRow, styles.mobileQueueRow, pressed && styles.pressed]}>
            {checkbox}
            <View style={[styles.flex, styles.gap4]}>
              <View style={styles.rowBetween}>
                <ChatText variant="titleSmall">{group.referrer.name}</ChatText>
                <ChatText variant="labelLarge">{formatNpr(group.processing ? group.processing.amount : group.total)}</ChatText>
              </View>
              <ChatText variant="bodyXSmall" color="textSecondary">
                {(() => {
                  const count = group.processing ? group.processing.rewardIds.length : group.earned.length;
                  return `${count} reward${count === 1 ? '' : 's'}`;
                })()}{' '}
                · {method ? `${getMethodLabel(method.kind)} · ${method.accountHolder}` : 'No payout method'}
              </ChatText>
              <View style={styles.rowGap}>
                {group.processing ? <Tag label="In payout" tone="neutral" /> : <Tag label={readiness.label} tone={readiness.tone} />}
                {status}
              </View>
            </View>
          </Pressable>
        );
      })}

      <ChatText variant="title" style={styles.historyTitle}>
        Recently paid
      </ChatText>
      {paidHistory.map((payout) => {
        const referrer = data.referrers.find((item) => item.id === payout.referrerId);
        return (
          <View key={payout.id} style={styles.mobileRow} testID={`paid-${payout.id}`}>
            <View style={styles.rowBetween}>
              <ChatText variant="titleSmall">
                {referrer?.name} · {formatNpr(payout.amount)}
              </ChatText>
              <RewardStatusChip status="paid" size="sm" />
            </View>
            <ChatText variant="bodyXSmall" color="textSecondary">
              Txn {payout.transactionId} · {formatLongDate(payout.paymentDate ?? payout.paidAt ?? payout.startedAt)} · {getMethodLabel(payout.method.kind)} · marked by {payout.markedBy}
            </ChatText>
          </View>
        );
      })}

      <ConfirmModal
        visible={bulkOpen}
        title="Start bulk payout"
        message="These rewards move to Processing. Referrers see “Your payout is being processed by Briz.” Mark each payout as paid with its transaction ID once sent."
        confirmLabel="Start processing"
        onConfirm={() => {
          dispatch({ type: 'START_PAYOUT', referrerIds: chosen.map((group) => group.referrer.id) });
          setFlash(`${chosen.length} payout${chosen.length === 1 ? '' : 's'} moved to Processing.`);
          setSelected([]);
          setBulkOpen(false);
        }}
        onCancel={() => setBulkOpen(false)}
        testID="bulk-modal"
      >
        <Card>
          <KeyValue label="Recipients" value={chosen.map((group) => group.referrer.name).join(', ')} />
          <KeyValue label="Rewards" value={`${chosen.reduce((sum, group) => sum + group.earned.length, 0)}`} />
          <KeyValue label="Total amount" value={formatNpr(chosen.reduce((sum, group) => sum + group.total, 0))} emphasis />
        </Card>
      </ConfirmModal>
    </ScrollView>
  );

  return (
    <SplitView
      wide={wide}
      list={list}
      detail={open ? <PayoutDetailPanel group={open} onDone={(message) => setFlash(message)} /> : null}
      onCloseDetail={() => setOpenId(null)}
    />
  );
}

const QUEUE_FLEX = [1.2, 0.6, 0.9, 0.8, 1.1, 1, 1.1, 0.9];

function PayoutDetailPanel({ group, onDone }: { group: QueueGroup; onDone: (message: string) => void }) {
  const styles = useThemedStyles(createStyles);
  const { data, dispatch, now } = useReferralStore();
  const [markOpen, setMarkOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [txn, setTxn] = useState('');
  const [date, setDate] = useState(toDateInput(now().toISOString()));
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<{ txn?: string; date?: string; amount?: string }>({});
  const [rejectOpen, setRejectOpen] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState<string>();

  const payout = group.processing;
  const rewardIds = payout ? payout.rewardIds : group.earned.map((reward) => reward.id);
  const total = payout ? payout.amount : group.total;
  const method = payout?.method ?? group.referrer.method;
  const canPay = !!payout || group.readiness === 'ready';

  const titleFor = (rewardId: string) => {
    const reward = data.rewards.find((item) => item.id === rewardId);
    const referral = data.referrals.find((item) => item.id === reward?.referralId);
    return referral?.shopName ?? referral?.sellerName ?? 'Seller';
  };

  const validate = () => {
    const next: typeof errors = {};
    if (!txn.trim()) next.txn = 'Enter the transaction ID from the payment provider.';
    if (!fromDateInput(date)) next.date = 'Use the format YYYY-MM-DD.';
    if (Number(amount.replace(/[^\d.]/g, '')) !== total) next.amount = `Amount must match the payout total, ${formatNpr(total)}.`;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const markPaid = () => {
    let payoutId = payout?.id;
    if (!payoutId) {
      // Earned → Processing first, so the status machine is followed even for a direct payment.
      payoutId = `po-${group.referrer.id}-${data.payouts.length + 1}`;
      dispatch({ type: 'START_PAYOUT', referrerIds: [group.referrer.id] });
    }
    const paymentDate = fromDateInput(date) ?? now().toISOString();
    dispatch({ type: 'MARK_PAID', payoutId, transactionId: txn, paymentDate, admin: ADMIN_NAME });
    setConfirmOpen(false);
    onDone(`Payment marked as paid. ${group.referrer.name} · ${formatNpr(total)} · Txn ${txn.trim()}`);
  };

  return (
    <View style={styles.detail} testID={`payout-detail-${group.referrer.id}`}>
      <View style={styles.rowBetween}>
        <View style={styles.flex}>
          <ChatText variant="labelSmall" color="textSecondary">
            PAYOUT
          </ChatText>
          <ChatText variant="titleLarge">{group.referrer.name}</ChatText>
        </View>
        <RewardStatusChip status={payout ? 'processing' : 'earned'} />
      </View>
      {!payout && group.readiness !== 'ready' ? <Notice tone="warning" message={group.readiness === 'no_method' ? 'This referrer has no verified payout method yet.' : `Balance is below the ${formatNpr(PAYOUT_MINIMUM)} minimum. Rewards keep accumulating.`} /> : null}

      <Card>
        <ChatText variant="titleSmall">Rewards included</ChatText>
        {rewardIds.map((rewardId) => (
          <View key={rewardId} style={styles.rowBetween}>
            <ChatText variant="bodySmall">{titleFor(rewardId)}</ChatText>
            <ChatText variant="bodySmall">{formatNpr(data.rewards.find((reward) => reward.id === rewardId)?.amount ?? 0)}</ChatText>
          </View>
        ))}
        <Divider />
        <KeyValue label="Total" value={formatNpr(total)} emphasis />
      </Card>

      <Card>
        <ChatText variant="titleSmall">Account details</ChatText>
        {method ? (
          <>
            <KeyValue label="Method" value={getMethodLabel(method.kind)} />
            {method.bankName ? <KeyValue label="Bank" value={method.bankName} /> : null}
            <KeyValue label="Account name" value={method.accountHolder} />
            <KeyValue label="Account" value={method.kind === 'bank' ? maskAccount(method.accountNumber) : maskPhone(method.accountNumber)} />
            <KeyValue label="Ownership" value={method.accountHolder === group.referrer.name ? 'Matches referrer' : 'Check name'} />
          </>
        ) : (
          <ChatText variant="bodySmall" color="textSecondary">
            Not set
          </ChatText>
        )}
      </Card>

      <View style={styles.actionsRow}>
        {!payout && group.readiness === 'ready' ? (
          <Button
            label="Start processing"
            variant="outline"
            size="md"
            fullWidth={false}
            onPress={() => {
              dispatch({ type: 'START_PAYOUT', referrerIds: [group.referrer.id] });
              onDone(`${group.referrer.name}'s payout moved to Processing.`);
            }}
            testID="admin-start-processing"
          />
        ) : null}
        {payout ? (
          <Button label="Reject" variant="outline" size="md" fullWidth={false} onPress={() => setRejectOpen(true)} testID="admin-reject" />
        ) : null}
        <Button
          label="Mark as paid"
          size="md"
          fullWidth={false}
          disabled={!canPay}
          onPress={() => {
            setAmount(String(total));
            setMarkOpen(true);
          }}
          testID="admin-mark-paid"
        />
      </View>

      <ConfirmModal
        visible={rejectOpen}
        title="Reject withdrawal"
        message={`${formatNpr(total)} goes back to ${group.referrer.name}'s balance. They see your remarks.`}
        confirmLabel="Reject"
        onConfirm={() => {
          if (!payout) return;
          if (!remarks.trim()) {
            setRemarksError('Tell the referrer why, so they can fix it.');
            return;
          }
          dispatch({ type: 'REJECT_PAYOUT', payoutId: payout.id, remarks, admin: ADMIN_NAME });
          setRejectOpen(false);
          onDone(`Withdrawal rejected. ${formatNpr(total)} is back in ${group.referrer.name}'s balance.`);
        }}
        onCancel={() => setRejectOpen(false)}
        testID="reject-payout-modal"
      >
        <Field
          label="Remarks"
          value={remarks}
          onChangeText={(value) => {
            setRemarks(value);
            setRemarksError(undefined);
          }}
          placeholder="e.g. Account name doesn't match"
          error={remarksError}
          testID="reject-remarks"
        />
      </ConfirmModal>
      <ConfirmModal
        visible={markOpen}
        title="Mark as paid"
        message={`Record the payment you sent to ${group.referrer.name}.`}
        confirmLabel="Mark as paid"
        onConfirm={() => {
          if (validate()) {
            setMarkOpen(false);
            setConfirmOpen(true);
          }
        }}
        onCancel={() => setMarkOpen(false)}
        testID="mark-paid-modal"
      >
        <Field label="Transaction ID" value={txn} onChangeText={setTxn} placeholder="e.g. ESW-7F3K9Q2M" autoCapitalize="characters" error={errors.txn} testID="mark-txn" />
        <Field label="Payment date" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" error={errors.date} testID="mark-date" />
        <Field label="Amount (NPR)" value={amount} onChangeText={setAmount} keyboardType="number-pad" error={errors.amount} testID="mark-amount" />
        <KeyValue label="Payout method" value={method ? `${getMethodLabel(method.kind)} · ${method.accountHolder}` : '—'} />
      </ConfirmModal>
      <ConfirmModal
        visible={confirmOpen}
        title="Confirm payout"
        message="The rewards become Paid and the referrer is notified with this transaction reference."
        confirmLabel="Confirm payout"
        onConfirm={markPaid}
        onCancel={() => setConfirmOpen(false)}
        testID="confirm-payout-modal"
      >
        <Card>
          <KeyValue label="Recipient" value={group.referrer.name} />
          <KeyValue label="Amount" value={formatNpr(total)} emphasis />
          <KeyValue label="Transaction ID" value={txn.trim()} />
          <KeyValue label="Payment date" value={formatLongDate(fromDateInput(date) ?? now().toISOString())} />
          <KeyValue label="Method" value={method ? getMethodLabel(method.kind) : '—'} />
        </Card>
        <KeyValue label="Marked by" value={ADMIN_NAME} />
      </ConfirmModal>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.colors.surfaceDim },
    flex: { flex: 1 },
    flexShrink: { flexShrink: 1 },
    gap4: { gap: theme.spacing.xs },
    pressed: { opacity: 0.8 },
    disabled: { opacity: 0.35 },
    topbar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
      minHeight: 60,
      backgroundColor: theme.colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.outline,
      flexWrap: 'wrap',
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    logo: { width: 32, height: 32, borderRadius: 8, backgroundColor: theme.colors.accentPrimary, alignItems: 'center', justifyContent: 'center' },
    tabs: { flex: 1, flexDirection: 'row', gap: theme.spacing.xs },
    tab: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 44,
      paddingHorizontal: theme.spacing.lg,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    tabSelected: { borderBottomColor: theme.colors.accentPrimary },
    topRight: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
    split: { flex: 1, flexDirection: 'row' },
    splitList: { flex: 1.6, minWidth: 0 },
    splitDetail: { flex: 1, minWidth: 360, maxWidth: 520, borderLeftWidth: 1, borderLeftColor: theme.colors.outline, backgroundColor: theme.colors.surface },
    detailContent: { padding: theme.spacing.xl, gap: theme.spacing.lg },
    closeDetail: { alignSelf: 'flex-end', padding: theme.spacing.xs },
    listContent: { padding: theme.spacing.xl, gap: theme.spacing.md, paddingBottom: theme.spacing.xxxl },
    filters: { gap: theme.spacing.md, paddingBottom: theme.spacing.sm, backgroundColor: theme.colors.surfaceDim },
    filterRow: { flexDirection: 'row' },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 44,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
      maxWidth: 520,
    },
    searchInput: { flex: 1, minHeight: 42, ...theme.typography.body, color: theme.colors.textPrimary },
    tr: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 52,
      paddingHorizontal: theme.spacing.md,
      backgroundColor: theme.colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outline,
      marginVertical: -theme.spacing.md / 2,
    },
    th: { minHeight: 40, backgroundColor: theme.colors.surfaceContainer, borderTopLeftRadius: theme.radius.md, borderTopRightRadius: theme.radius.md },
    trSelected: { backgroundColor: theme.colors.selection },
    td: { flex: 1, paddingHorizontal: theme.spacing.sm, minWidth: 0 },
    sellerCell: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    mobileRow: {
      gap: theme.spacing.xs,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.outline,
    },
    mobileQueueRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md },
    rowGap: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
      borderRadius: theme.radius.pill,
    },
    detail: { gap: theme.spacing.lg },
    detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.lg },
    gridCell: { flexGrow: 1, flexBasis: 220 },
    actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
    bulkBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    checkCell: { width: 32, alignItems: 'center', justifyContent: 'center', minHeight: 32 },
    checkbox: {
      width: 18,
      height: 18,
      borderRadius: 4,
      borderWidth: 2,
      borderColor: theme.colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    historyTitle: { marginTop: theme.spacing.xl },
  });
