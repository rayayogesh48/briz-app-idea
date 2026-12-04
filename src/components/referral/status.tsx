import {
  Ban,
  BadgeCheck,
  Check,
  CircleCheck,
  CircleX,
  Clock,
  Download,
  Hourglass,
  RefreshCw,
  Send,
  TimerOff,
  UserCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../chat/primitives/ChatText';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../theme/theme';
import { formatLongDate, formatShortDate } from '../../utils/referralFormat';
import type { StageEntry } from '../../utils/referralModel';
import {
  REFERRAL_STAGES,
  REWARD_AMOUNT,
  REWARD_STATUS_LABELS,
  SIMPLE_STATUS_LABELS,
  getSimpleStatus,
  getReferralStatus,
  REFERRAL_STATUS_LABELS,
  REWARD_OUTCOME_LABELS,
  type ReferralStatus,
  type RewardOutcome,
  type SimpleStatus,
  STAGE_LABELS,
  formatNpr,
  getDaysLeft,
  getExpiresAt,
  getExpiryCopy,
  getReferralStateLabel,
  isEndState,
  stageIndex,
  type ReferralStage,
  type ReferralState,
  type RewardStatus,
} from '../../utils/referralRules';

interface StatusMeta {
  tone: Tone;
  icon: LucideIcon;
}

/** Spec §21 status colours; every chip also carries its label and an icon. */
export const REFERRAL_STATE_META: Record<ReferralState, StatusMeta> = {
  invited: { tone: 'neutral', icon: Send },
  app_installed: { tone: 'primary', icon: Download },
  registered: { tone: 'primary', icon: UserCheck },
  verification: { tone: 'primary', icon: Hourglass },
  approved: { tone: 'success', icon: CircleCheck },
  rejected: { tone: 'danger', icon: CircleX },
  expired: { tone: 'neutral', icon: TimerOff },
  not_eligible: { tone: 'neutral', icon: Ban },
};

export const REWARD_STATUS_META: Record<RewardStatus, StatusMeta> = {
  earned: { tone: 'warning', icon: Wallet },
  processing: { tone: 'primary', icon: RefreshCw },
  paid: { tone: 'success', icon: BadgeCheck },
  cancelled: { tone: 'danger', icon: Ban },
};

function Chip({ label, meta, size = 'md', testID, prefix }: { label: string; meta: StatusMeta; size?: 'sm' | 'md'; testID?: string; prefix: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, meta.tone);
  const Icon = meta.icon;
  return (
    <View
      style={[styles.chip, size === 'sm' && styles.chipSm, { backgroundColor: container }]}
      accessible
      accessibilityLabel={`${prefix}: ${label}`}
      testID={testID}
    >
      <Icon size={size === 'sm' ? 12 : 14} color={foreground} strokeWidth={2.25} />
      <ChatText variant={size === 'sm' ? 'labelSmall' : 'bodyXSmall'} style={{ color: foreground }}>
        {label}
      </ChatText>
    </View>
  );
}

/** Referral stage / end-state chip. */
export function ReferralStatusChip({ state, size, testID }: { state: ReferralState; size?: 'sm' | 'md'; testID?: string }) {
  return <Chip label={getReferralStateLabel(state)} meta={REFERRAL_STATE_META[state]} size={size} testID={testID} prefix="Referral stage" />;
}

/** Reward / payout status chip — a different vocabulary from referral stages. */
export function RewardStatusChip({ status, size, testID }: { status: RewardStatus; size?: 'sm' | 'md'; testID?: string }) {
  return <Chip label={REWARD_STATUS_LABELS[status]} meta={REWARD_STATUS_META[status]} size={size} testID={testID} prefix="Reward" />;
}

/** The stage a referral reached before it ended (or its current stage). */
export function lastStage(history: readonly StageEntry[]): ReferralStage {
  return history[history.length - 1]?.stage ?? 'invited';
}

/**
 * Compact five-stage tracker: dots joined by a line, labels underneath.
 * Completed stages carry a check, the current one a ring, so it reads without color.
 */
export function StageTracker({ state, history, compact }: { state: ReferralState; history: readonly StageEntry[]; compact?: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const reached = stageIndex(lastStage(history));
  const ended = isEndState(state);
  const doneColor = state === 'approved' ? colors.accentSuccess : ended ? colors.textSecondary : colors.accentPrimary;
  const summary = ended
    ? `${getReferralStateLabel(state)} after ${STAGE_LABELS[lastStage(history)]}`
    : `Stage ${reached + 1} of 5: ${STAGE_LABELS[lastStage(history)]}`;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Referral progress. ${summary}`}
      accessibilityValue={{ min: 1, max: 5, now: reached + 1 }}
      style={styles.tracker}
    >
      <View style={styles.trackerRow}>
        {REFERRAL_STAGES.map((stage, index) => {
          const done = index < reached || (index === reached && (state === 'approved' || ended));
          const current = index === reached && !done;
          return (
            <View key={stage} style={styles.trackerCell}>
              <View style={styles.trackerLineRow}>
                <View style={[styles.trackerLine, index === 0 && styles.hidden, { backgroundColor: index <= reached ? doneColor : colors.outline }]} />
                <View
                  style={[
                    styles.dot,
                    done && { backgroundColor: doneColor, borderColor: doneColor },
                    current && { borderColor: doneColor, borderWidth: 2 },
                  ]}
                >
                  {done ? <Check size={10} color={colors.textOnAccent} strokeWidth={3.5} /> : null}
                  {current ? <View style={[styles.dotInner, { backgroundColor: doneColor }]} /> : null}
                </View>
                <View
                  style={[styles.trackerLine, index === 4 && styles.hidden, { backgroundColor: index < reached ? doneColor : colors.outline }]}
                />
              </View>
              {compact ? null : (
                <ChatText
                  variant="caption"
                  color={index <= reached ? 'textPrimary' : 'textSecondary'}
                  style={[styles.trackerLabel, current && styles.bold]}
                  numberOfLines={2}
                >
                  {STAGE_LABELS[stage]}
                </ChatText>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export interface TimelineProps {
  state: ReferralState;
  history: readonly StageEntry[];
  endedAt?: string;
  /** Extra copy under the current stage. */
  currentNote?: string;
}

/** Vertical 5-stage timeline for Referral Detail (§7): dates only, no timestamps or long copy. */
export function ReferralTimeline({ state, history, endedAt }: TimelineProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const reachedIndex = stageIndex(lastStage(history));
  const ended = isEndState(state);

  const rows = REFERRAL_STAGES.map((stage, index) => {
    const entry = history.find((item) => item.stage === stage);
    const completed = !!entry && (index < reachedIndex || state === 'approved' || ended);
    const current = index === reachedIndex && !completed;
    return { stage, entry, completed, current, future: !entry };
  });

  return (
    <View accessibilityRole="list" style={styles.timeline}>
      {rows.map(({ stage, entry, completed, current, future }, index) => {
        const last = index === rows.length - 1 && !ended;
        const accent = stage === 'approved' && completed ? colors.accentSuccess : colors.accentPrimary;
        const dateLabel = entry ? formatShortDate(entry.at) : undefined;
        const trailing =
          current
            ? 'In progress'
            : completed && dateLabel
              ? dateLabel
              : stage === 'approved' && future
                ? `Earn ${formatNpr(REWARD_AMOUNT)}`
                : ended && future
                  ? 'Not reached'
                  : undefined;
        const status = completed ? 'Completed' : current ? 'In progress' : ended ? 'Not reached' : 'Upcoming';
        return (
          <View
            key={stage}
            style={styles.timelineRow}
            accessible
            accessibilityLabel={`${STAGE_LABELS[stage]}. ${status}${dateLabel ? `, ${dateLabel}` : ''}`}
          >
            <View style={styles.timelineRail}>
              <View
                style={[
                  styles.timelineDot,
                  completed && { backgroundColor: accent, borderColor: accent },
                  current && { borderColor: accent, backgroundColor: colors.accentPrimaryContainer, borderWidth: 2 },
                ]}
              >
                {completed ? <Check size={12} color={colors.textOnAccent} strokeWidth={3} /> : null}
                {current ? <Clock size={12} color={accent} strokeWidth={2.5} /> : null}
              </View>
              {last ? null : <View style={[styles.timelineLine, { backgroundColor: completed ? accent : colors.outline }]} />}
            </View>
            <View style={[styles.timelineBody, current && styles.timelineCurrent]}>
              <View style={styles.timelineTitleRow}>
                <ChatText variant={current ? 'titleSmall' : 'bodySmall'} color={future && !current ? 'textSecondary' : 'textPrimary'} style={styles.flex}>
                  {STAGE_LABELS[stage]}
                </ChatText>
                {trailing ? (
                  <ChatText
                    variant={current ? 'labelSmall' : 'bodyXSmall'}
                    color={current ? 'accentPrimary' : stage === 'approved' && completed ? 'accentSuccess' : 'textSecondary'}
                  >
                    {trailing}
                  </ChatText>
                ) : null}
              </View>
            </View>
          </View>
        );
      })}
      {ended ? (
        <View
          style={styles.timelineRow}
          accessible
          accessibilityLabel={`${getReferralStateLabel(state)}${endedAt ? `, ${formatShortDate(endedAt)}` : ''}`}
        >
          <View style={styles.timelineRail}>
            <View
              style={[
                styles.timelineDot,
                {
                  backgroundColor: state === 'rejected' ? colors.accentDanger : colors.textSecondary,
                  borderColor: state === 'rejected' ? colors.accentDanger : colors.textSecondary,
                },
              ]}
            >
              {state === 'rejected' ? (
                <CircleX size={12} color={colors.textOnAccent} strokeWidth={3} />
              ) : (
                <Ban size={12} color={colors.textOnAccent} strokeWidth={3} />
              )}
            </View>
          </View>
          <View style={styles.timelineBody}>
            <View style={styles.timelineTitleRow}>
              <ChatText variant="titleSmall" color={state === 'rejected' ? 'accentDanger' : 'textPrimary'} style={styles.flex}>
                {getReferralStateLabel(state)}
              </ChatText>
              {endedAt ? (
                <ChatText variant="bodyXSmall" color="textSecondary">
                  {formatShortDate(endedAt)}
                </ChatText>
              ) : null}
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Calm expiry line: "3 days left · Tracking ends Nov 1". */
export function ExpiryIndicator({ invitedAt, state, now }: { invitedAt: string; state: ReferralState; now: Date }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  if (state !== 'invited' && state !== 'app_installed' && state !== 'registered') return null;
  const days = getDaysLeft(invitedAt, now);
  const soon = days <= 2;
  return (
    <View style={styles.expiry} accessible accessibilityLabel={`${getExpiryCopy(days)}. Tracking ends ${formatLongDate(getExpiresAt(invitedAt))}`}>
      <Clock size={14} color={soon ? colors.accentWarning : colors.textSecondary} strokeWidth={2} />
      <ChatText variant="bodyXSmall" color={soon ? 'accentWarning' : 'textSecondary'}>
        {getExpiryCopy(days)} · Tracking ends {formatLongDate(getExpiresAt(invitedAt))}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing.xs,
      minHeight: 24,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xxs,
      borderRadius: theme.radius.pill,
    },
    chipSm: { minHeight: 20, paddingHorizontal: theme.spacing.sm },
    tracker: { gap: theme.spacing.xs },
    trackerRow: { flexDirection: 'row' },
    trackerCell: { flex: 1, alignItems: 'center', gap: theme.spacing.xs },
    trackerLineRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
    trackerLine: { flex: 1, height: 2 },
    hidden: { opacity: 0 },
    dot: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 1.5,
      borderColor: theme.colors.skeleton,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dotInner: { width: 6, height: 6, borderRadius: 3 },
    trackerLabel: { textAlign: 'center', paddingHorizontal: 1 },
    bold: { fontFamily: theme.typography.labelMedium.fontFamily },
    timeline: { gap: 0 },
    timelineRow: { flexDirection: 'row', gap: theme.spacing.lg },
    timelineRail: { width: 24, alignItems: 'center' },
    timelineDot: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: theme.colors.skeleton,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timelineLine: { flex: 1, width: 2, minHeight: 16, marginVertical: 2 },
    timelineBody: { flex: 1, paddingTop: 2, paddingBottom: theme.spacing.lg, gap: theme.spacing.xxs },
    timelineCurrent: {
      backgroundColor: theme.colors.accentPrimaryContainer,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.xs,
      paddingBottom: theme.spacing.xs,
      marginTop: -2,
      marginBottom: theme.spacing.md,
    },
    timelineTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md },
    flex: { flex: 1 },
    expiry: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  });

const SIMPLE_STATUS_META: Record<SimpleStatus, StatusMeta> = {
  invited: { tone: 'neutral', icon: Send },
  joined: { tone: 'primary', icon: UserCheck },
  verified: { tone: 'success', icon: BadgeCheck },
  expired: { tone: 'neutral', icon: TimerOff },
  not_verified: { tone: 'danger', icon: CircleX },
  not_eligible: { tone: 'neutral', icon: Ban },
};

/** The referrer-facing chip: Invited, Joined, Verified (or why it stopped). */
export function SimpleStatusChip({ state, size, testID }: { state: ReferralState; size?: 'sm' | 'md'; testID?: string }) {
  const status = getSimpleStatus(state);
  return <Chip label={SIMPLE_STATUS_LABELS[status]} meta={SIMPLE_STATUS_META[status]} size={size} testID={testID} prefix="Referral" />;
}

/** Referral status colours: blue/neutral while in progress, green when verified, red or muted when it ended. */
const REFERRAL_STATUS_META: Record<ReferralStatus, StatusMeta> = {
  invited: { tone: 'neutral', icon: Send },
  joined: { tone: 'primary', icon: UserCheck },
  under_review: { tone: 'primary', icon: Hourglass },
  verified: { tone: 'success', icon: BadgeCheck },
  not_approved: { tone: 'danger', icon: CircleX },
  expired: { tone: 'neutral', icon: TimerOff },
  not_eligible: { tone: 'neutral', icon: Ban },
};

/** The one referral status badge, used on the list and the detail page. */
export function ReferralStatusBadge({ state, size, testID }: { state: ReferralState; size?: 'sm' | 'md'; testID?: string }) {
  const status = getReferralStatus(state);
  return <Chip label={REFERRAL_STATUS_LABELS[status]} meta={REFERRAL_STATUS_META[status]} size={size} testID={testID} prefix="Referral" />;
}

const REWARD_OUTCOME_META: Record<RewardOutcome, StatusMeta> = {
  pending: { tone: 'neutral', icon: Clock },
  earned: { tone: 'success', icon: Wallet },
  processing: { tone: 'primary', icon: RefreshCw },
  paid: { tone: 'success', icon: BadgeCheck },
  cancelled: { tone: 'danger', icon: Ban },
  not_earned: { tone: 'neutral', icon: CircleX },
  not_eligible: { tone: 'neutral', icon: Ban },
};

/** The reward's own status — separate from the referral status. */
export function RewardOutcomeBadge({ outcome, size, testID }: { outcome: RewardOutcome; size?: 'sm' | 'md'; testID?: string }) {
  return <Chip label={REWARD_OUTCOME_LABELS[outcome]} meta={REWARD_OUTCOME_META[outcome]} size={size} testID={testID} prefix="Reward" />;
}
