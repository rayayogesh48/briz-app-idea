import { BadgeCheck, EllipsisVertical } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { ConfirmDialog } from '../../components/chat/shared/ConfirmDialog';
import { StatusBadge } from '../../components/chat/primitives/StatusBadge';
import { Header, OnboardingScreen, PrimaryButton, SelectField, TextField, TitleBar } from '../../components/onboarding/primitives';
import { COUNTRY_CODE } from '../../mocks/onboarding';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import {
  OTP_ERROR_MESSAGES,
  OTP_LENGTH,
  RESEND_SECONDS,
  checkOtp,
  formatPhone,
  isValidMobile,
  issueOtp,
  sanitizePhone,
  type OtpChallenge,
  type VerifiedPhone,
} from '../../utils/phoneVerification';
import * as assets from './onboardingAssets';
import { MAX_STORE_CONTACTS, useSellerAccount } from './SellerAccountStore';

/* -------------------------------------------------------------------------- */
/* OTP Verification (6201:24503), shared by sign-in and contact number changes */
/* -------------------------------------------------------------------------- */

export interface PhoneOtpScreenProps {
  phone: string;
  /** Back arrow: cancels the verification. Nothing is saved. */
  onBack: () => void;
  onVerified: (phone: VerifiedPhone) => void;
  title?: string;
  subtitle?: string;
  testID?: string;
}

export function PhoneOtpScreen({
  phone,
  onBack,
  onVerified,
  title = 'OTP Verification',
  subtitle = 'Please enter the verification code sent to:',
  testID = 'onboarding-otp',
}: PhoneOtpScreenProps) {
  const styles = useThemedStyles(createStyles);
  const inputRef = useRef<TextInput>(null);
  const [challenge, setChallenge] = useState<OtpChallenge>(() => issueOtp(phone, Date.now()));
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(true);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((current) => current - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const verify = () => {
    const result = checkOtp(challenge, code, Date.now());
    if (result.ok) return onVerified(result.verified);
    setChallenge(result.challenge);
    setError(OTP_ERROR_MESSAGES[result.reason]);
    if (result.reason === 'incorrect') setCode('');
    inputRef.current?.focus();
  };

  const resend = () => {
    setChallenge(issueOtp(phone, Date.now()));
    setCode('');
    setError(null);
    setSeconds(RESEND_SECONDS);
    inputRef.current?.focus();
  };

  const active = Math.min(code.length, OTP_LENGTH - 1);

  return (
    <OnboardingScreen testID={testID}>
      <TitleBar onBack={onBack} icon={assets.arrowLeft} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Header title={title} subtitle={`${subtitle}\n${formatPhone(phone, COUNTRY_CODE.dial)}`} />
        <View style={styles.group12}>
          <Pressable onPress={() => inputRef.current?.focus()} style={styles.otpRow} accessibilityLabel="Verification code">
            {Array.from({ length: OTP_LENGTH }, (_, i) => {
              const isFocused = focused && i === active && code.length < OTP_LENGTH;
              return (
                <View key={i} style={[styles.otpBox, isFocused && styles.otpBoxFocused, error !== null && !isFocused && styles.otpBoxError]}>
                  <ChatText style={styles.otpDigit} color={isFocused ? 'accentPrimary' : 'textPrimary'}>
                    {code[i] ?? (isFocused ? '|' : '')}
                  </ChatText>
                </View>
              );
            })}
            {/* One hidden input drives all six boxes, so paste and SMS autofill work. */}
            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={(text) => {
                setCode(text.replace(/\D/g, '').slice(0, OTP_LENGTH));
                setError(null);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              autoFocus
              keyboardType="number-pad"
              inputMode="numeric"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              maxLength={OTP_LENGTH}
              caretHidden
              accessibilityLabel="Verification code"
              testID="otp-input"
              style={styles.hiddenInput}
            />
          </Pressable>
          {error ? (
            <ChatText variant="bodySmall" color="accentDanger" accessibilityRole="alert" testID="otp-error">
              {error}
            </ChatText>
          ) : null}
          {seconds > 0 ? (
            <ChatText variant="bodySmall" color="textSecondary">
              Resend Code in {seconds}s
            </ChatText>
          ) : (
            <ChatText variant="titleSmall" color="accentPrimary" accessibilityRole="button" onPress={resend} testID="otp-resend">
              Resend Code
            </ChatText>
          )}
        </View>
        <PrimaryButton label="Verify OTP" onPress={verify} testID="otp-verify" />
      </ScrollView>
    </OnboardingScreen>
  );
}

/* -------------------------------------------------------------------------- */
/* Contact Number field (6201:25074 "Contact Number")                          */
/* -------------------------------------------------------------------------- */

export type ContactEditRequest = { mode: 'add' } | { mode: 'change'; number: string };

/**
 * The store's customer-facing numbers, primary first. Every number here is verified; adding
 * or changing one goes through `ChangeContactNumberFlow` (see `useStoreContactEditor`).
 */
export function StoreContactNumbers({
  contacts,
  max,
  onEdit,
  onRemove,
  onMakePrimary,
  note = 'Shown to customers on your store.',
}: {
  contacts: readonly VerifiedPhone[];
  max: number;
  onEdit: (request: ContactEditRequest) => void;
  onRemove: (number: string) => void;
  onMakePrimary: (number: string) => void;
  note?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ kind: 'change' | 'remove'; number: string } | null>(null);
  const multiple = contacts.length > 1;
  const primary = contacts[0]?.number;

  if (contacts.length === 0) {
    return (
      <View style={styles.group8}>
        <View style={styles.phoneRow}>
          <CountryCode />
          <View style={styles.flex}>
            <SelectField label="Add contact number" trailing={assets.chevronRightMicro} onPress={() => onEdit({ mode: 'add' })} testID="contact-number-add" />
          </View>
        </View>
        <ChatText variant="bodySmall" color="textSecondary">
          Add a number customers can reach you on. We’ll verify it with a code.
        </ChatText>
      </View>
    );
  }

  return (
    <View style={styles.group8}>
      {contacts.map((contact, index) => (
        <View key={contact.number} style={styles.phoneRow}>
          <CountryCode />
          <View
            style={[styles.flex, styles.numberField]}
            accessibilityLabel={`Contact number ${formatPhone(contact.number)}, verified${multiple && index === 0 ? ', primary' : ''}`}
            testID={index === 0 ? 'contact-number' : `contact-number-${contact.number}`}
          >
            {/* With several numbers, a small label above each says which one customers see first. */}
            <View style={styles.flex}>
              {multiple ? (
                <ChatText variant="bodyXSmall" color={index === 0 ? 'accentPrimary' : 'textSecondary'}>
                  {index === 0 ? 'Primary' : 'Additional'}
                </ChatText>
              ) : null}
              <ChatText style={styles.bodyMedium} numberOfLines={1}>
                {contact.number}
              </ChatText>
            </View>
            <VerifiedBadge />
            <Pressable
              onPress={() => setMenuFor(contact.number)}
              accessibilityRole="button"
              accessibilityLabel={`Options for ${formatPhone(contact.number)}`}
              hitSlop={8}
              testID={`contact-actions-${contact.number}`}
              style={({ pressed }) => [styles.more, pressed && styles.pressed]}
            >
              <EllipsisVertical size={20} color={colors.textSecondary} strokeWidth={2} />
            </Pressable>
          </View>
        </View>
      ))}
      <View style={styles.noteRow}>
        <ChatText variant="bodySmall" color="textSecondary" style={styles.flex}>
          {contacts.length >= max
            ? `You can show up to ${max} numbers.`
            : multiple
              ? 'All numbers are shown to customers. The primary number is listed first.'
              : note}
        </ChatText>
        {contacts.length < max ? (
          <ChatText variant="titleSmall" color="accentPrimary" accessibilityRole="button" onPress={() => onEdit({ mode: 'add' })} testID="contact-add">
            Add Number
          </ChatText>
        ) : null}
      </View>

      <ActionSheet
        visible={menuFor !== null}
        title={menuFor ? formatPhone(menuFor) : ''}
        onClose={() => setMenuFor(null)}
        actions={
          menuFor === null
            ? []
            : [
                { label: 'Change number', testID: 'contact-action-change', onPress: () => setConfirm({ kind: 'change', number: menuFor }) },
                ...(menuFor !== primary
                  ? [
                      { label: 'Make primary', testID: 'contact-action-primary', onPress: () => onMakePrimary(menuFor) },
                      { label: 'Remove', testID: 'contact-action-remove', destructive: true, onPress: () => setConfirm({ kind: 'remove', number: menuFor }) },
                    ]
                  : []),
              ]
        }
        footnote={multiple && menuFor === primary ? 'To remove the primary number, make another number primary first.' : undefined}
      />
      <ConfirmDialog
        visible={confirm?.kind === 'change'}
        title="Change contact number?"
        message={confirm ? `You’ll need to verify the new number with a code. Until then, customers keep seeing ${formatPhone(confirm.number)}.` : undefined}
        confirmLabel="Change Number"
        onConfirm={() => {
          if (confirm) onEdit({ mode: 'change', number: confirm.number });
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        visible={confirm?.kind === 'remove'}
        title="Remove this number?"
        message={confirm ? `Customers will no longer see ${formatPhone(confirm.number)} on your store.` : undefined}
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (confirm) onRemove(confirm.number);
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
    </View>
  );
}

function CountryCode() {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.countryCode}>
      <SelectField label="Country code" value={`${COUNTRY_CODE.flag}${COUNTRY_CODE.dial}`} trailing={assets.dropDownDisabled} compact />
    </View>
  );
}

interface SheetAction {
  label: string;
  onPress: () => void;
  destructive?: boolean;
  testID?: string;
}

/** Bottom sheet listing the actions for one number. */
function ActionSheet({
  visible,
  title,
  actions,
  footnote,
  onClose,
}: {
  visible: boolean;
  title: string;
  actions: readonly SheetAction[];
  footnote?: string;
  onClose: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]} testID="contact-action-sheet">
        <View style={styles.sheetHandle} />
        <ChatText variant="titleLarge" style={styles.sheetTitle} accessibilityRole="header">
          {title}
        </ChatText>
        {actions.map((action) => (
          <Pressable
            key={action.label}
            onPress={() => {
              onClose();
              action.onPress();
            }}
            accessibilityRole="button"
            testID={action.testID}
            style={({ pressed }) => [styles.sheetRow, pressed && styles.pressed]}
          >
            <ChatText variant="bodyLarge" color={action.destructive ? 'accentDanger' : 'textPrimary'}>
              {action.label}
            </ChatText>
          </Pressable>
        ))}
        {footnote ? (
          <ChatText variant="bodySmall" color="textSecondary" style={styles.sheetFootnote}>
            {footnote}
          </ChatText>
        ) : null}
      </View>
    </Modal>
  );
}

/**
 * Runs the add / change flow for store numbers and saves the result once the new number is
 * verified. Render `flow` in place of the screen while it is non-null.
 */
export function useStoreContactEditor(source: 'onboarding' | 'settings', onSaved?: (message: string) => void) {
  const { storeContacts, addStoreContact, replaceStoreContact, removeStoreContact, makePrimaryContact } = useSellerAccount();
  const [request, setRequest] = useState<ContactEditRequest | null>(null);
  const current = request?.mode === 'change' ? (storeContacts.find((c) => c.number === request.number) ?? null) : null;

  const flow = request ? (
    <ChangeContactNumberFlow
      current={current}
      existing={storeContacts.map((c) => c.number)}
      onCancel={() => setRequest(null)}
      onVerified={(verified) => {
        if (request.mode === 'change') replaceStoreContact(request.number, verified, source);
        else addStoreContact(verified, source);
        setRequest(null);
        onSaved?.(request.mode === 'change' ? 'Contact number verified and updated' : 'Contact number verified and added');
      }}
    />
  ) : null;

  return {
    flow,
    field: (note?: string) => (
      <StoreContactNumbers
        contacts={storeContacts}
        max={MAX_STORE_CONTACTS}
        note={note}
        onEdit={setRequest}
        onRemove={(number) => {
          removeStoreContact(number, source);
          onSaved?.('Contact number removed');
        }}
        onMakePrimary={(number) => {
          makePrimaryContact(number, source);
          onSaved?.('Primary number updated');
        }}
      />
    ),
  };
}

export function VerifiedBadge() {
  // StatusBadge aligns itself to the top of its row; the wrapper lets the row centre it.
  return (
    <View>
      <StatusBadge label="Verified" tone="success" icon={BadgeCheck} size="sm" />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Change contact number: enter a number, then verify it by OTP                */
/* -------------------------------------------------------------------------- */

export interface ChangeContactNumberFlowProps {
  /** The verified number in use now; it stays in use unless verification succeeds. */
  current: VerifiedPhone | null;
  /** Numbers already on the store; a new number must differ from all of them. */
  existing?: readonly string[];
  onCancel: () => void;
  onVerified: (phone: VerifiedPhone) => void;
}

export function ChangeContactNumberFlow({ current, existing = [], onCancel, onVerified }: ChangeContactNumberFlowProps) {
  const styles = useThemedStyles(createStyles);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const adding = current === null;

  if (verifying) {
    return (
      <PhoneOtpScreen
        phone={phone}
        title="Verify Contact Number"
        subtitle="Enter the verification code sent to:"
        testID="contact-otp"
        // Back returns to the number entry; the current number is still the one in use.
        onBack={() => setVerifying(false)}
        onVerified={onVerified}
      />
    );
  }

  const sendCode = () => {
    if (!isValidMobile(phone)) return setError('Enter a valid 10-digit mobile number.');
    if (phone === current?.number) return setError('This is already your store contact number.');
    if (existing.includes(phone)) return setError('This number is already on your store.');
    setError(null);
    setVerifying(true);
  };

  return (
    <OnboardingScreen testID="contact-change-screen">
      <TitleBar onBack={onCancel} icon={assets.arrowLeft} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Header
          title={adding ? 'Add Contact Number' : 'Change Contact Number'}
          subtitle="Customers will see this number on your store. We’ll send a code to verify it."
        />
        <View style={styles.group8}>
          <View style={styles.phoneRow}>
            <View style={styles.countryCode}>
              <SelectField label="Country code" value={`${COUNTRY_CODE.flag}${COUNTRY_CODE.dial}`} trailing={assets.dropDown} compact />
            </View>
            <View style={styles.flex}>
              <TextField
                value={phone}
                onChangeText={(text) => {
                  setPhone(sanitizePhone(text));
                  setError(null);
                }}
                placeholder="New contact number"
                focused={focused}
                autoFocus
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                keyboardType="phone-pad"
                inputMode="tel"
                accessibilityLabel="New contact number"
                testID="contact-new-number"
              />
            </View>
          </View>
          {error ? (
            <ChatText variant="bodySmall" color="accentDanger" accessibilityRole="alert" testID="contact-error">
              {error}
            </ChatText>
          ) : current ? (
            <ChatText variant="bodySmall" color="textSecondary">
              {formatPhone(current.number)} stays your contact number until the new one is verified.
            </ChatText>
          ) : null}
        </View>
        <PrimaryButton label="Send Code" onPress={sendCode} disabled={phone.length < 10} testID="contact-send-code" />
      </ScrollView>
    </OnboardingScreen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    bodyMedium: { fontFamily: theme.typography.bodySmall.fontFamily, fontSize: 16, lineHeight: 24, color: theme.colors.textPrimary },
    body: { flexGrow: 1, gap: 20, paddingTop: theme.spacing.xl, paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.xxl },
    group8: { gap: theme.spacing.md },
    group12: { gap: theme.spacing.lg },

    phoneRow: { flexDirection: 'row', gap: theme.spacing.md },
    countryCode: { width: 110 },
    numberField: {
      height: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingStart: theme.spacing.xl,
      paddingEnd: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.lg },
    pressed: { opacity: 0.7 },
    more: { width: 24, height: 32, alignItems: 'center', justifyContent: 'center', marginStart: -theme.spacing.xs },
    scrim: { flex: 1, backgroundColor: theme.colors.scrim },
    sheet: {
      position: 'absolute',
      start: 0,
      end: 0,
      bottom: 0,
      paddingTop: theme.spacing.md,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      backgroundColor: theme.colors.surface,
    },
    sheetHandle: { alignSelf: 'center', width: 32, height: 4, borderRadius: 2, backgroundColor: theme.colors.outline },
    sheetTitle: { paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.lg },
    sheetRow: { minHeight: 48, justifyContent: 'center', paddingHorizontal: theme.spacing.xl },
    sheetFootnote: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.md },

    otpRow: { flexDirection: 'row', gap: theme.spacing.md },
    otpBox: {
      flex: 1,
      maxWidth: 56,
      height: 56,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderColor: 'transparent',
      backgroundColor: theme.colors.surfaceContainer,
    },
    otpBoxFocused: { borderColor: theme.colors.accentPrimary, backgroundColor: theme.colors.accentPrimaryContainer },
    otpBoxError: { borderColor: theme.colors.accentDanger, backgroundColor: theme.colors.accentDangerContainer },
    // Figma `body/Large`.
    otpDigit: { fontFamily: theme.typography.bodySmall.fontFamily, fontSize: 18, lineHeight: 28 },
    hiddenInput: { ...StyleSheet.absoluteFill, opacity: 0, color: 'transparent' },
  });
