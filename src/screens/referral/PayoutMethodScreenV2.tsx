import { CircleCheck, ChevronDown, Lock, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { PAYOUT_METHODS } from '../../components/referral/cards';
import { Group, Row } from '../../components/referral/clean';
import { Appear, PressableScale } from '../../components/referral/motion';
import { PayoutCard } from '../../components/referral/PayoutCard';
import { Button, Checkbox, Field, Notice, ScreenBody, ScreenHeader, Sheet } from '../../components/referral/primitives';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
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

export const BANKS = [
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

function maskedNumber(kind: PayoutMethodKind, value: string): string {
  return kind === 'bank' ? maskAccount(value) : maskPhone(normalizeNepalMobile(value) ?? value);
}

/** What the card shows while typing: the number grouped as you go, dots for the rest. */
function previewNumber(kind: PayoutMethodKind, value: string): string {
  const digits = value.replace(/\D/g, '');
  if (!digits) return kind === 'bank' ? '•••• •••• ••••' : '98•• ••• •••';
  if (kind === 'bank') return digits.replace(/(.{4})/g, '$1 ').trim();
  const local = digits.startsWith('977') ? digits.slice(3) : digits;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7, 10)}`.trim();
}

/**
 * Payout account v2. Saved: the account as a card and a way to change it.
 * Adding or changing: the card fills in as you type, so there's no separate
 * confirm step — you've already seen what you're saving.
 */
export function PayoutMethodScreenV2({ returnTo }: { returnTo?: 'withdraw' } = {}) {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { me, dispatch } = useReferralStore();
  const saved = me.method;

  const [editing, setEditing] = useState(!saved);
  const [justSaved, setJustSaved] = useState(false);
  const [draft, setDraft] = useState<PayoutMethodDraft>({
    kind: saved?.kind ?? 'esewa',
    accountHolder: saved?.accountHolder ?? '',
    accountNumber: saved?.accountNumber ?? '',
    bankName: saved?.bankName,
    ownershipConfirmed: false,
  });
  const [errors, setErrors] = useState<PayoutMethodErrors>({});
  const [bankSheet, setBankSheet] = useState(false);
  const methodMeta = PAYOUT_METHODS.find((method) => method.kind === draft.kind);

  const update = (patch: Partial<PayoutMethodDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors({});
  };

  const save = () => {
    const next = validatePayoutMethod(draft, me.name);
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const accountNumber = draft.kind === 'bank' ? draft.accountNumber.replace(/\s/g, '') : (normalizeNepalMobile(draft.accountNumber) ?? draft.accountNumber);
    dispatch({
      type: 'SAVE_METHOD',
      referrerId: me.id,
      method: { kind: draft.kind, accountHolder: draft.accountHolder.trim(), accountNumber, bankName: draft.kind === 'bank' ? draft.bankName : undefined },
    });
    if (returnTo === 'withdraw') {
      nav.pop();
      return;
    }
    setJustSaved(true);
    setEditing(false);
  };

  // ---------------------------------------------------------------------------
  // Saved account
  // ---------------------------------------------------------------------------
  if (!editing && me.method) {
    const method = me.method;
    return (
      <>
        <ScreenHeader title="Payout account" onBack={nav.pop} />
        <ScreenBody testID={justSaved ? 'payout-method-saved' : 'payout-method-view'}>
          {justSaved ? (
            <Appear distance={6} duration={220}>
              <Notice tone="success" message="Payout method saved" />
            </Appear>
          ) : null}

          <PayoutCard
              kind={method.kind}
              bankName={method.bankName}
              number={maskedNumber(method.kind, method.accountNumber)}
              holder={method.accountHolder}
              verified={method.verified}
              testID="payout-card"
            />

          <Group>
            <Row icon={Pencil} label="Change account" onPress={() => setEditing(true)} testID="edit-payout-method" last />
          </Group>

          <View style={styles.note}>
            <Lock size={14} color={colors.textSecondary} strokeWidth={2} />
            <ChatText variant="bodyXSmall" color="textSecondary" style={styles.flex}>
              Withdrawals only go to an account in your name. Changing it doesn&apos;t affect a payout already on its way.
            </ChatText>
          </View>
        </ScreenBody>
      </>
    );
  }

  // ---------------------------------------------------------------------------
  // Add / change — with a live card
  // ---------------------------------------------------------------------------
  return (
    <>
      <ScreenHeader title={saved ? 'Change account' : 'Add payout account'} onBack={saved ? () => setEditing(false) : nav.pop} />
      <ScreenBody
        testID="payout-method-form"
        footer={
          <>
            <Button label={saved ? 'Save new account' : 'Save account'} onPress={save} testID="payout-continue" />
            {saved ? <Button label="Cancel" variant="ghost" size="md" onPress={() => setEditing(false)} /> : null}
          </>
        }
      >
        <PayoutCard
          kind={draft.kind}
          bankName={draft.bankName}
          number={previewNumber(draft.kind, draft.accountNumber)}
          holder={draft.accountHolder.trim() || me.name}
          preview
          testID="payout-preview"
        />

        {/* Method: a segmented control — three options, one row. */}
        <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel="Payout method">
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
            onChangeText={(value) => update({ accountNumber: value.replace(draft.kind === 'bank' ? /[^\d\s]/g : /[^\d+\s-]/g, '') })}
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
            onChangeText={(value) => update({ accountHolder: value })}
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
    note: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.xs },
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
