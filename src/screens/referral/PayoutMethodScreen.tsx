import { BadgeCheck, Check, ChevronDown, CircleCheck, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { PAYOUT_METHODS, getMethodLabel } from '../../components/referral/cards';
import { Group, Row } from '../../components/referral/clean';
import { Appear, PressableScale } from '../../components/referral/motion';
import { Button, Checkbox, ConfirmModal, Field, Notice, ScreenBody, ScreenHeader, Sheet } from '../../components/referral/primitives';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { formatLongDate } from '../../utils/referralFormat';
import {
  maskAccount,
  maskPhone,
  normalizeNepalMobile,
  validatePayoutMethod,
  type PayoutMethodDraft,
  type PayoutMethodErrors,
  type PayoutMethodKind,
} from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';

/** Banks are configuration, not layout; the list can change without touching the screen. */
const BANKS = [
  'Nabil Bank',
  'Nepal Investment Mega Bank',
  'Global IME Bank',
  'NIC Asia Bank',
  'Himalayan Bank',
  'Rastriya Banijya Bank',
  'Nepal Bank',
  'Everest Bank',
  'Kumari Bank',
  'Prabhu Bank',
];

type Step = 'view' | 'form';

function maskedNumber(kind: PayoutMethodKind, value: string): string {
  return kind === 'bank' ? maskAccount(value) : maskPhone(normalizeNepalMobile(value) ?? value);
}

/**
 * Screen 06 — Payout account (spec §14). Saved: one card that shows where the
 * money goes, and a way to change it. Editing: pick a method, fill two or three
 * fields, confirm it's yours. Verification rules live in `validatePayoutMethod`.
 */
export function PayoutMethodScreen({ returnTo }: { returnTo?: 'withdraw' } = {}) {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { me, dispatch } = useReferralStore();
  const saved = me.method;

  const [step, setStep] = useState<Step>(saved ? 'view' : 'form');
  const [justSaved, setJustSaved] = useState(false);
  const [draft, setDraft] = useState<PayoutMethodDraft>({
    kind: saved?.kind ?? 'esewa',
    accountHolder: saved?.accountHolder ?? '',
    accountNumber: saved?.accountNumber ?? '',
    bankName: saved?.bankName,
    ownershipConfirmed: false,
  });
  const [errors, setErrors] = useState<PayoutMethodErrors>({});
  const [confirming, setConfirming] = useState(false);
  const [bankSheet, setBankSheet] = useState(false);
  const methodMeta = PAYOUT_METHODS.find((method) => method.kind === draft.kind);

  const update = (patch: Partial<PayoutMethodDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors({});
  };

  const review = () => {
    const next = validatePayoutMethod(draft, me.name);
    setErrors(next);
    if (Object.keys(next).length === 0) setConfirming(true);
  };

  const save = () => {
    const accountNumber = draft.kind === 'bank' ? draft.accountNumber.replace(/\s/g, '') : (normalizeNepalMobile(draft.accountNumber) ?? draft.accountNumber);
    dispatch({
      type: 'SAVE_METHOD',
      referrerId: me.id,
      method: { kind: draft.kind, accountHolder: draft.accountHolder.trim(), accountNumber, bankName: draft.kind === 'bank' ? draft.bankName : undefined },
    });
    setConfirming(false);
    // Added mid-withdrawal: go straight back to it instead of stopping on the account screen.
    if (returnTo === 'withdraw') {
      nav.pop();
      return;
    }
    setJustSaved(true);
    setStep('view');
  };

  // ---------------------------------------------------------------------------
  // Saved account
  // ---------------------------------------------------------------------------
  if (step === 'view' && me.method) {
    const method = me.method;
    const Icon = PAYOUT_METHODS.find((item) => item.kind === method.kind)?.icon ?? BadgeCheck;
    return (
      <>
        <ScreenHeader title="Payout account" onBack={nav.pop} />
        <ScreenBody testID={justSaved ? 'payout-method-saved' : 'payout-method-view'}>
          {justSaved ? (
            <Appear distance={6} duration={220}>
              <Notice tone="success" message="Payout method saved" />
            </Appear>
          ) : null}

          <View style={styles.account} accessible accessibilityLabel={`${getMethodLabel(method.kind)}, ${method.accountHolder}, ${maskedNumber(method.kind, method.accountNumber)}, verified`}>
            <View style={styles.accountTop}>
              <View style={styles.accountIcon}>
                <Icon size={22} color={colors.accentPrimary} strokeWidth={1.75} />
              </View>
              <View style={styles.verified}>
                <BadgeCheck size={14} color={colors.accentSuccess} strokeWidth={2.25} />
                <ChatText variant="bodyXSmall" color="accentSuccess">
                  Verified
                </ChatText>
              </View>
            </View>
            <ChatText variant="titleLarge">{method.bankName ?? getMethodLabel(method.kind)}</ChatText>
            <ChatText style={styles.number}>{maskedNumber(method.kind, method.accountNumber)}</ChatText>
            <ChatText variant="bodySmall" color="textSecondary">
              {method.accountHolder} · added {formatLongDate(method.savedAt)}
            </ChatText>
          </View>

          <Group footer="Withdrawals only go to an account in your name. Changing it doesn't affect a payout already being processed.">
            <Row icon={Pencil} label="Change account" onPress={() => setStep('form')} testID="edit-payout-method" last />
          </Group>
        </ScreenBody>
      </>
    );
  }

  // ---------------------------------------------------------------------------
  // Add / change
  // ---------------------------------------------------------------------------
  return (
    <>
      <ScreenHeader title="Payout account" onBack={saved ? () => setStep('view') : nav.pop} />
      <ScreenBody
        testID="payout-method-form"
        footer={
          <>
            <Button label="Continue" onPress={review} testID="payout-continue" />
            {saved ? <Button label="Cancel" variant="ghost" size="md" onPress={() => setStep('view')} /> : null}
          </>
        }
      >
        <ChatText variant="body" color="textSecondary">
          Where should Briz send your earnings?
        </ChatText>

        {/* Three choices side by side: one glance, one tap. */}
        <View style={styles.methods} accessibilityRole="radiogroup" accessibilityLabel="Payout method">
          {PAYOUT_METHODS.map((method) => {
            const selected = draft.kind === method.kind;
            const Icon = method.icon;
            return (
              <PressableScale
                key={method.kind}
                onPress={() => update({ kind: method.kind, accountNumber: '' })}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={method.label}
                testID={`method-${method.kind}`}
                containerStyle={styles.flex}
                style={[styles.method, selected && styles.methodSelected]}
              >
                {selected ? (
                  <View style={styles.methodCheck}>
                    <Check size={10} color={colors.background} strokeWidth={3.5} />
                  </View>
                ) : null}
                <Icon size={22} color={selected ? colors.accentPrimary : colors.textSecondary} strokeWidth={1.75} />
                <ChatText variant="titleSmall" color={selected ? 'textPrimary' : 'textSecondary'} numberOfLines={1}>
                  {method.kind === 'bank' ? 'Bank' : method.label}
                </ChatText>
              </PressableScale>
            );
          })}
        </View>

        <View style={styles.form}>
          {draft.kind === 'bank' ? (
            <View style={styles.field}>
              <ChatText variant="bodyXSmall" color="textSecondary">
                Bank
              </ChatText>
              <Pressable
                onPress={() => setBankSheet(true)}
                accessibilityRole="button"
                accessibilityLabel={`Bank, ${draft.bankName ?? 'not selected'}`}
                testID="bank-select"
                style={[styles.select, errors.bankName ? { borderColor: colors.accentDanger } : null]}
              >
                <ChatText variant="bodyLarge" color={draft.bankName ? 'textPrimary' : 'textSecondary'} style={styles.flex}>
                  {draft.bankName ?? 'Choose your bank'}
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
            label={methodMeta?.kind === 'bank' ? 'Account number' : `${methodMeta?.label ?? 'Wallet'} number`}
            value={draft.accountNumber}
            onChangeText={(text) => update({ accountNumber: text.replace(draft.kind === 'bank' ? /[^\d\s]/g : /[^\d+\s-]/g, '') })}
            placeholder={draft.kind === 'bank' ? 'e.g. 0191 0017 5045 23' : '98XXXXXXXX'}
            prefix={draft.kind === 'bank' ? undefined : '+977'}
            keyboardType="number-pad"
            maxLength={draft.kind === 'bank' ? 24 : 14}
            error={errors.accountNumber}
            testID="payout-number"
          />
          <Field
            label="Account holder"
            value={draft.accountHolder}
            onChangeText={(text) => update({ accountHolder: text })}
            placeholder={me.name}
            autoComplete="name"
            autoCapitalize="words"
            error={errors.accountHolder}
            hint={`Must match your Briz name, ${me.name}`}
            testID="payout-holder"
          />
          <Checkbox
            checked={draft.ownershipConfirmed}
            onChange={(checked) => update({ ownershipConfirmed: checked })}
            label="This account is in my name"
            error={errors.ownershipConfirmed}
            testID="payout-ownership"
          />
        </View>
      </ScreenBody>

      <ConfirmModal
        visible={confirming}
        title="Confirm payout account"
        message="Briz sends your referral earnings only to this account."
        confirmLabel="Confirm and save"
        cancelLabel="Edit"
        onConfirm={save}
        onCancel={() => setConfirming(false)}
        testID="confirm-payout-method"
      >
        <Group>
          <Row label="Method" value={draft.kind === 'bank' && draft.bankName ? draft.bankName : getMethodLabel(draft.kind)} />
          <Row label={draft.kind === 'bank' ? 'Account' : 'Number'} value={maskedNumber(draft.kind, draft.accountNumber)} />
          <Row label="Holder" value={draft.accountHolder.trim()} last />
        </Group>
      </ConfirmModal>

      <Sheet visible={bankSheet} title="Choose your bank" onClose={() => setBankSheet(false)}>
        <Group>
          {BANKS.map((bank, index) => (
            <Row
              key={bank}
              label={bank}
              accessory={draft.bankName === bank ? <CircleCheck size={18} color={colors.accentPrimary} /> : undefined}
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
    account: {
      gap: theme.spacing.xs,
      padding: theme.spacing.xl,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    accountTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.md },
    accountIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: theme.colors.accentPrimaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    verified: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    number: {
      ...theme.typography.title,
      fontVariant: ['tabular-nums'],
      letterSpacing: 0.5,
      color: theme.colors.textPrimary,
    },
    methods: { flexDirection: 'row', gap: theme.spacing.md },
    method: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      minHeight: 84,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.xl,
      borderWidth: 1.5,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    methodSelected: { borderColor: theme.colors.accentPrimary, backgroundColor: theme.colors.accentPrimaryContainer },
    methodCheck: {
      position: 'absolute',
      top: theme.spacing.sm,
      right: theme.spacing.sm,
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: theme.colors.accentPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    form: { gap: theme.spacing.lg },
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
