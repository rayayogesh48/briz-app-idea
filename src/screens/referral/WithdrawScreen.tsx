import { ChevronDown, CircleCheck, Info } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { PAYOUT_METHODS, describeMethod } from '../../components/referral/cards';
import { Group, Row } from '../../components/referral/clean';
import { GradientCard, ON_GRADIENT } from '../../components/referral/GradientCard';
import { AnimatedProgress, PressableScale } from '../../components/referral/motion';
import { Button, Checkbox, Field, ScreenBody, ScreenHeader, Sheet } from '../../components/referral/primitives';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import {
  PAYOUT_MINIMUM,
  TDS_RATE,
  formatNpr,
  getPayoutBreakdown,
  getWithdrawOptions,
  normalizeNepalMobile,
  validatePan,
  validatePayoutMethod,
  type PayoutMethodKind,
} from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { BANKS } from './PayoutMethodScreenV2';
import { HERO_GRADIENT } from '../../components/referral/theme';
import { useReferralStore } from './ReferralStore';

interface Details {
  name: string;
  pan: string;
  kind: PayoutMethodKind;
  /** Wallet mobile number (eSewa / Khalti) or bank account number. */
  number: string;
  bankName?: string;
}

type DetailErrors = Partial<Record<'name' | 'pan' | 'number' | 'bankName', string>>;

const NUMBER_LABEL: Record<PayoutMethodKind, string> = { esewa: 'eSewa ID (mobile number)', khalti: 'Khalti ID (mobile number)', bank: 'Account number' };

/**
 * Withdraw (payout request), one form, top to bottom:
 * 1. Amount — the full balance is chosen; smaller amounts are one tap away.
 * 2. Your information — name and PAN.
 * 3. Payout to — eSewa, Khalti or bank; the fields follow the type.
 * 4. "Save information for next time" — prefills the form on the next withdrawal.
 * 5. Summary — amount, TDS (10%) and what you'll receive, then Withdraw.
 * Submitting lands on Withdrawal history, where the request shows as Pending.
 */
export function WithdrawScreen({ from }: { from?: 'history' } = {}) {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, me, earnings, myRewards, dispatch, dispatchRaw } = useReferralStore();

  const processing = data.payouts.find((payout) => payout.referrerId === me.id && payout.status === 'processing');
  // Whole rewards, oldest first: the choices are the running totals from the minimum up.
  const earnedRewards = myRewards.filter((reward) => reward.status === 'earned').sort((a, b) => a.earnedAt.localeCompare(b.earnedAt));
  const options = getWithdrawOptions(earnedRewards.map((reward) => reward.amount));
  const all = earnings.earned;
  const [chosen, setChosen] = useState<number | null>(null);
  // Default to everything; a smaller choice only sticks while it's still possible.
  const amount = chosen !== null && options.includes(chosen) ? chosen : all;
  const remaining = all - amount;

  // Prefilled from last time when the user chose to save it.
  const saved = me.method;
  const [details, setDetails] = useState<Details>(() => ({
    name: saved?.accountHolder ?? '',
    pan: saved?.pan ?? '',
    kind: saved?.kind ?? 'esewa',
    number: saved?.accountNumber ?? '',
    bankName: saved?.bankName,
  }));
  const [remember, setRemember] = useState(!!saved);
  const [errors, setErrors] = useState<DetailErrors>({});
  const [bankSheet, setBankSheet] = useState(false);

  const update = (patch: Partial<Details>) => {
    setDetails((current) => ({ ...current, ...patch }));
    // Clear only the errors for the fields being edited.
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[(key === 'kind' ? 'number' : key) as keyof DetailErrors];
      return next;
    });
  };

  const header = <ScreenHeader title="Withdraw" onBack={nav.pop} />;

  // Nothing to withdraw right now: say why, in one line.
  if (processing || all < PAYOUT_MINIMUM) {
    return (
      <>
        {header}
        <ScreenBody testID="withdraw-unavailable">
          <GradientCard style={styles.card}>
            <ChatText variant="bodySmall" style={styles.soft}>
              Available to withdraw
            </ChatText>
            <ChatText style={styles.amount}>{formatNpr(all)}</ChatText>
            <ChatText variant="bodySmall" style={processing ? styles.light : styles.soft} accessibilityRole="header">
              {processing
                ? all >= PAYOUT_MINIMUM
                  ? `${formatNpr(all)} is ready. One payout at a time: you can withdraw it once your ${formatNpr(processing.amount)} payout to ${describeMethod(processing.method)} is paid.`
                  : `${formatNpr(processing.amount)} is on its way to ${describeMethod(processing.method)}. You can withdraw again once it's paid.`
                : `You can withdraw from ${formatNpr(PAYOUT_MINIMUM)} · ${formatNpr(PAYOUT_MINIMUM - all)} to go.`}
            </ChatText>
            {!processing ? (
              <View style={styles.progress}>
                <AnimatedProgress
                  progress={Math.min(1, all / PAYOUT_MINIMUM)}
                  color={ON_GRADIENT.text}
                  trackColor={ON_GRADIENT.track}
                  height={6}
                  accessibilityLabel={`${formatNpr(all)} of ${formatNpr(PAYOUT_MINIMUM)} needed to withdraw`}
                />
              </View>
            ) : null}
          </GradientCard>
        </ScreenBody>
      </>
    );
  }

  const isBank = details.kind === 'bank';
  const normalizedNumber = isBank ? details.number.replace(/\s/g, '') : (normalizeNepalMobile(details.number) ?? details.number.trim());
  const { tds, net } = getPayoutBreakdown(amount);

  const submit = () => {
    const payout = validatePayoutMethod(
      { kind: details.kind, accountHolder: details.name, accountNumber: details.number, bankName: details.bankName, ownershipConfirmed: true },
      me.name,
    );
    const next: DetailErrors = {
      name: payout.accountHolder,
      pan: validatePan(details.pan),
      number: payout.accountNumber,
      bankName: payout.bankName,
    };
    (Object.keys(next) as (keyof DetailErrors)[]).forEach((key) => next[key] === undefined && delete next[key]);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      triggerHaptic('error');
      return;
    }
    const method = {
      kind: details.kind,
      accountHolder: details.name.trim(),
      accountNumber: normalizedNumber,
      bankName: isBank ? details.bankName : undefined,
      pan: details.pan.replace(/\s/g, ''),
    };
    dispatch({ type: 'START_PAYOUT', referrerIds: [me.id], amount, details: method });
    // Saved only when asked; unticking forgets what was saved before.
    if (remember) dispatch({ type: 'SAVE_METHOD', referrerId: me.id, method });
    else if (saved) dispatchRaw({ type: 'CLEAR_METHOD', referrerId: me.id });
    triggerHaptic('success');
    // Back to the history page it came from, or open it for the first time.
    if (from === 'history') nav.pop();
    else nav.replace({ name: 'payoutDetails' });
  };

  return (
    <>
      {header}
      <ScreenBody
        testID="withdraw-review"
        footer={
          <Button label={`Withdraw ${formatNpr(amount)}`} onPress={submit} testID="confirm-withdraw" />
        }
      >
        {/* 1. Amount — on the same gradient as the money cards */}
        <GradientCard style={styles.card} testID="withdraw-amount-card">
          <ChatText variant="bodySmall" style={styles.soft}>
            Amount
          </ChatText>
          <ChatText style={styles.amount} testID="withdraw-amount">
            {formatNpr(amount)}
          </ChatText>
          <ChatText variant="bodyXSmall" style={styles.soft} testID="withdraw-remaining">
            {remaining > 0 ? `${formatNpr(remaining)} stays in your balance` : `Your full balance · minimum ${formatNpr(PAYOUT_MINIMUM)}`}
          </ChatText>
          {options.length > 1 ? (
            <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Amount to withdraw">
              {options.map((option) => {
                const selected = option === amount;
                const isAll = option === all;
                return (
                  <PressableScale
                    key={option}
                    onPress={() => setChosen(option)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={isAll ? `All, ${formatNpr(option)}` : formatNpr(option)}
                    testID={`withdraw-option-${option}`}
                    style={[styles.option, selected && styles.optionSelected]}
                  >
                    <ChatText variant="labelMedium" style={selected ? styles.optionSelectedText : styles.light}>
                      {isAll ? `All · ${formatNpr(option)}` : formatNpr(option)}
                    </ChatText>
                  </PressableScale>
                );
              })}
            </View>
          ) : null}
        </GradientCard>

        {/* 2. Your information */}
        <View style={styles.section}>
          <ChatText variant="titleSmall" color="textSecondary" style={styles.sectionTitle} accessibilityRole="header">
            Your information
          </ChatText>
          <Field
            label="Full name"
            value={details.name}
            onChangeText={(value) => update({ name: value })}
            placeholder={me.name}
            autoComplete="name"
            autoCapitalize="words"
            hint="As on your account and PAN"
            error={errors.name}
            testID="withdraw-name"
          />
          <Field
            label="PAN number"
            value={details.pan}
            onChangeText={(value) => update({ pan: value.replace(/\D/g, '') })}
            placeholder="9 digits"
            keyboardType="number-pad"
            maxLength={9}
            error={errors.pan}
            testID="withdraw-pan"
          />
        </View>

        {/* 3. Payout to — the fields follow the type */}
        <View style={styles.section}>
          <ChatText variant="titleSmall" color="textSecondary" style={styles.sectionTitle} accessibilityRole="header">
            Payout to
          </ChatText>
          <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel="Account type">
            {PAYOUT_METHODS.map((method) => {
              const selected = details.kind === method.kind;
              const Icon = method.icon;
              return (
                <PressableScale
                  key={method.kind}
                  onPress={() => update({ kind: method.kind, number: '', bankName: undefined })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={method.label}
                  testID={`withdraw-type-${method.kind}`}
                  containerStyle={styles.flex}
                  style={[styles.segmentItem, selected && styles.segmentSelected]}
                >
                  <Icon size={16} color={selected ? colors.accentPrimary : colors.textSecondary} strokeWidth={2} />
                  <ChatText variant="labelMedium" color={selected ? 'textPrimary' : 'textSecondary'} numberOfLines={1}>
                    {method.kind === 'bank' ? 'Bank' : method.label}
                  </ChatText>
                </PressableScale>
              );
            })}
          </View>
          {isBank ? (
            <View style={styles.field}>
              <ChatText variant="bodyXSmall" color="textSecondary">
                Bank
              </ChatText>
              <Pressable
                onPress={() => setBankSheet(true)}
                accessibilityRole="button"
                accessibilityLabel={`Bank, ${details.bankName ?? 'not selected'}`}
                testID="withdraw-bank"
                style={[styles.select, errors.bankName ? { borderColor: colors.accentDanger } : null]}
              >
                <ChatText variant="bodyLarge" color={details.bankName ? 'textPrimary' : 'textSecondary'} style={styles.flex}>
                  {details.bankName ?? 'Choose your bank'}
                </ChatText>
                <ChevronDown size={18} color={colors.textSecondary} />
              </Pressable>
              {errors.bankName ? (
                <ChatText variant="bodyXSmall" color="accentDanger">
                  {errors.bankName}
                </ChatText>
              ) : null}
            </View>
          ) : null}
          <Field
            key={details.kind}
            label={NUMBER_LABEL[details.kind]}
            value={details.number}
            onChangeText={(value) => update({ number: value.replace(isBank ? /[^\d\s]/g : /[^\d+\s-]/g, '') })}
            placeholder={isBank ? 'e.g. 0191 0017 5045 23' : '98XXXXXXXX'}
            prefix={isBank ? undefined : '+977'}
            keyboardType="number-pad"
            maxLength={isBank ? 24 : 14}
            error={errors.number}
            testID="withdraw-number"
          />
          <Checkbox checked={remember} onChange={setRemember} label="Save information for next time" testID="withdraw-remember" />
        </View>

        {/* 4. Summary — what's deducted and what lands in the account */}
        <View style={styles.section} testID="withdraw-summary">
          <ChatText variant="titleSmall" color="textSecondary" style={styles.sectionTitle} accessibilityRole="header">
            Summary
          </ChatText>
          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <ChatText variant="bodySmall" color="textSecondary">
                Amount
              </ChatText>
              <ChatText variant="bodySmall" style={styles.tabular} testID="summary-amount">
                {formatNpr(amount)}
              </ChatText>
            </View>
            <View style={styles.summaryRow}>
              <ChatText variant="bodySmall" color="textSecondary">
                TDS ({Math.round(TDS_RATE * 100)}%)
              </ChatText>
              <ChatText variant="bodySmall" color="accentDanger" style={styles.tabular} testID="summary-tds">
                −{formatNpr(tds)}
              </ChatText>
            </View>
            <View style={[styles.summaryRow, styles.summaryTotal]}>
              <ChatText variant="titleSmall">You will receive</ChatText>
              <ChatText style={styles.net} testID="summary-net">
                {formatNpr(net)}
              </ChatText>
            </View>
          </View>
        </View>

        {/* What to know, once — instead of fine print under the button. */}
        <View style={styles.info} testID="withdraw-info">
          <Info size={18} color={colors.accentPrimary} strokeWidth={2} />
          <View style={styles.infoText}>
            <ChatText variant="bodyXSmall" color="textSecondary">
              Withdrawals only go to an account in your name. TDS is deducted under Nepal tax rules and filed against your PAN.
            </ChatText>
            <ChatText variant="bodyXSmall" color="textSecondary">
              Briz checks the request and sends the money. You&apos;ll be notified with the transaction reference once it&apos;s paid.
            </ChatText>
          </View>
        </View>
      </ScreenBody>

      <Sheet visible={bankSheet} title="Choose your bank" onClose={() => setBankSheet(false)}>
        <Group>
          {BANKS.map((bank, index) => (
            <Row
              key={bank}
              label={bank}
              accessory={details.bankName === bank ? <CircleCheck size={18} color={colors.accentPrimary} /> : undefined}
              onPress={() => {
                update({ bankName: bank });
                setBankSheet(false);
              }}
              last={index === BANKS.length - 1}
            />
          ))}
        </Group>
      </Sheet>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { textAlign: 'center' },
    card: { gap: theme.spacing.xs, padding: theme.spacing.xl },
    soft: { color: ON_GRADIENT.soft },
    light: { color: ON_GRADIENT.text },
    tabular: { fontVariant: ['tabular-nums'] },
    amount: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 36,
      lineHeight: 42,
      letterSpacing: -0.8,
      fontVariant: ['tabular-nums'],
      color: ON_GRADIENT.text,
    },
    progress: { marginTop: theme.spacing.md },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginTop: theme.spacing.md },
    option: {
      minHeight: 40,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.24)',
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
    },
    optionSelected: { borderColor: '#FFFFFF', backgroundColor: '#FFFFFF' },
    optionSelectedText: { color: HERO_GRADIENT[0] },
    summary: {
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
    summaryTotal: { minHeight: 56, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.outline },
    net: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 20,
      lineHeight: 26,
      fontVariant: ['tabular-nums'],
      color: theme.colors.accentSuccess,
    },
    info: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    infoText: { flex: 1, gap: theme.spacing.sm },
    section: { gap: theme.spacing.md },
    sectionTitle: { paddingHorizontal: theme.spacing.xs },
    segment: {
      flexDirection: 'row',
      gap: 4,
      padding: 4,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    segmentItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      minHeight: 40,
      borderRadius: theme.radius.md,
    },
    segmentSelected: { backgroundColor: theme.colors.surface, boxShadow: theme.shadows.sm },
    field: { gap: theme.spacing.sm },
    select: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 48,
      paddingHorizontal: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      borderRadius: theme.radius.lg,
    },
  });
