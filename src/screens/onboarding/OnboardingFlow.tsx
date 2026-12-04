import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatText } from '../../components/chat/primitives/ChatText';
import {
  BottomBar,
  Checkbox,
  Header,
  OnboardingScreen,
  OutlineButton,
  PrimaryButton,
  SelectField,
  TextField,
  TitleBar,
} from '../../components/onboarding/primitives';
import {
  COUNTRY_CODE,
  DEMO_PHONE,
  ITEM_SUGGESTIONS,
  PRIVACY_POLICY,
  STORE_CATEGORIES,
  STORE_LOCATION,
  TERMS_OF_USE,
  type DeliveryOption,
  type DocumentId,
  type LegalDocument,
} from '../../mocks/onboarding';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { sanitizePhone } from '../../utils/phoneVerification';
import * as assets from './onboardingAssets';
import { PhoneOtpScreen, useStoreContactEditor } from './phone';
import { useSellerAccount } from './SellerAccountStore';

/**
 * Seller login & onboarding, from Figma Batch Update 1.1. The two "Review Agreement" frames
 * are the unchecked and checked states of one screen, so nine frames make eight steps.
 */
export const ONBOARDING_STEPS = ['login', 'otp', 'welcome', 'items', 'details', 'verify', 'terms', 'review'] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export interface OnboardingFlowProps {
  /** Leaves the prototype: back from the first screen, or "Go to Dashboard" at the end. */
  onExit: () => void;
  initialStep?: OnboardingStep;
}

export function OnboardingFlow({ onExit, initialStep = 'login' }: OnboardingFlowProps) {
  // A stack, so back returns to wherever a screen was opened from (the legal links on login jump ahead).
  const [history, setHistory] = useState<OnboardingStep[]>([initialStep]);
  const [phone, setPhone] = useState('');
  const { registerAccount, updateProfile } = useSellerAccount();
  const step = history[history.length - 1] ?? initialStep;

  const go = (target: OnboardingStep) => setHistory((current) => [...current, target]);
  const next = () => go(ONBOARDING_STEPS[ONBOARDING_STEPS.indexOf(step) + 1] ?? step);
  const back = () => (history.length === 1 ? onExit() : setHistory((current) => current.slice(0, -1)));
  // Reached from the login links, the agreement only previews the documents.
  const legalPreview = step === 'terms' && history[history.length - 2] === 'login';

  switch (step) {
    case 'login':
      return (
        <LoginStep
          phone={phone}
          onChangePhone={(value) => setPhone(sanitizePhone(value))}
          onBack={back}
          onContinue={next}
          // Social sign-in skips the phone code, so there is no verified number yet.
          onSocial={() => {
            registerAccount(null);
            go('welcome');
          }}
          onOpenLegal={() => go('terms')}
        />
      );
    case 'otp':
      return <OtpStep phone={phone || DEMO_PHONE} onBack={back} onVerify={next} />;
    case 'welcome':
      return <WelcomeStep onBack={back} onNext={next} />;
    case 'items':
      return (
        <ItemsStep
          onBack={back}
          onNext={(items) => {
            if (items.length > 0) updateProfile({ items });
            next();
          }}
        />
      );
    case 'details':
      return <StoreDetailsStep onBack={back} onNext={next} />;
    case 'verify':
      return <VerifyStep onBack={back} onNext={next} />;
    case 'terms':
      return <TermsStep onBack={back} onSubmit={legalPreview ? back : next} />;
    case 'review':
      return <UnderReviewStep onDone={onExit} />;
  }
}

/* -------------------------------------------------------------------------- */
/* Login (6201:24012)                                                          */
/* -------------------------------------------------------------------------- */

function LoginStep({
  phone,
  onChangePhone,
  onBack,
  onContinue,
  onSocial,
  onOpenLegal,
}: {
  phone: string;
  onChangePhone: (value: string) => void;
  onBack: () => void;
  onContinue: () => void;
  onSocial: () => void;
  onOpenLegal: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(true);
  return (
    <OnboardingScreen testID="onboarding-login">
      <TitleBar onBack={onBack} icon={assets.back} compact />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Header size="medium" title="Let's Get Started" subtitle="Please enter phone number to continue" />
        <View style={styles.group16}>
          <View style={styles.phoneRow}>
            <View style={styles.countryCode}>
              <SelectField
                label="Country code"
                value={`${COUNTRY_CODE.flag}${COUNTRY_CODE.dial}`}
                trailing={assets.dropDown}
                compact
              />
            </View>
            <View style={styles.flex}>
              <TextField
                value={phone}
                onChangeText={onChangePhone}
                focused={focused}
                autoFocus
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                keyboardType="phone-pad"
                inputMode="tel"
                autoComplete="tel"
                accessibilityLabel="Phone number"
                testID="login-phone"
              />
            </View>
          </View>
          <ChatText variant="bodySmall" color="textSecondary">
            By continuing, you agree to our{' '}
            <ChatText variant="bodySmall" color="accentPrimary" onPress={onOpenLegal} accessibilityRole="link">
              Terms of Use
            </ChatText>{' '}
            and{' '}
            <ChatText variant="bodySmall" color="accentPrimary" onPress={onOpenLegal} accessibilityRole="link">
              Privacy Policy
            </ChatText>
          </ChatText>
          <PrimaryButton label="Continue" onPress={onContinue} testID="login-continue" />
        </View>
        <View style={styles.divider}>
          <Image source={assets.dashedLine} contentFit="fill" style={styles.dividerLine} />
          <ChatText variant="labelMedium">or</ChatText>
          <Image source={assets.dashedLine} contentFit="fill" style={styles.dividerLine} />
        </View>
        <View style={styles.group12}>
          <OutlineButton
            label="Continue with Google"
            icon={
              <View style={styles.icon24}>
                <Image source={assets.googleLogo} style={styles.googleLogo} />
              </View>
            }
            onPress={onSocial}
            testID="login-google"
          />
          <OutlineButton label="Continue with Apple" icon={<Image source={assets.appleLogo} style={styles.icon24} />} onPress={onSocial} testID="login-apple" />
        </View>
      </ScrollView>
    </OnboardingScreen>
  );
}

/* -------------------------------------------------------------------------- */
/* OTP Verification (6201:24503)                                               */
/* -------------------------------------------------------------------------- */

function OtpStep({ phone, onBack, onVerify }: { phone: string; onBack: () => void; onVerify: () => void }) {
  const { registerAccount } = useSellerAccount();
  return (
    <PhoneOtpScreen
      phone={phone}
      onBack={onBack}
      onVerified={(verified) => {
        // The verified login number also becomes the default store contact number.
        registerAccount(verified);
        onVerify();
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Welcome to Briz (6201:24797)                                                */
/* -------------------------------------------------------------------------- */

function WelcomeStep({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { updateProfile } = useSellerAccount();
  const [name, setName] = useState('');
  const [store, setStore] = useState('');
  const [focus, setFocus] = useState<'name' | 'store' | null>(null);
  const [category, setCategory] = useState<string>();
  const [picking, setPicking] = useState(false);

  return (
    <OnboardingScreen testID="onboarding-welcome">
      <TitleBar onBack={onBack} icon={assets.arrowLeft} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Header title="Welcome to Briz" subtitle="Let’s setup your store and start selling." />
        <TextField
          placeholder="Your Name"
          value={name}
          onChangeText={setName}
          focused={focus === 'name'}
          onFocus={() => setFocus('name')}
          onBlur={() => setFocus(null)}
          autoComplete="name"
          testID="welcome-name"
        />
        <TextField
          placeholder="Store Name"
          value={store}
          onChangeText={setStore}
          focused={focus === 'store'}
          onFocus={() => setFocus('store')}
          onBlur={() => setFocus(null)}
          testID="welcome-store"
        />
        <SelectField
          label="Store Category"
          value={category}
          trailing={assets.chevronRight}
          supportingText="Once selected, your store category cannot be changed."
          onPress={() => setPicking(true)}
          testID="welcome-category"
        />
        <PrimaryButton
          label="Next"
          onPress={() => {
            updateProfile({
              ...(name.trim() ? { ownerName: name.trim() } : null),
              ...(store.trim() ? { storeName: store.trim() } : null),
              ...(category ? { category } : null),
            });
            onNext();
          }}
          testID="welcome-next"
        />
      </ScrollView>
      <OptionSheet
        visible={picking}
        title="Store Category"
        options={STORE_CATEGORIES}
        selected={category}
        onSelect={(value) => {
          setCategory(value);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </OnboardingScreen>
  );
}

/** A simple bottom sheet listing options; the design does not include the picker itself. */
export function OptionSheet({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: readonly string[];
  selected?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]} testID="option-sheet">
        <View style={styles.sheetHandle} />
        <ChatText variant="titleLarge" style={styles.sheetTitle} accessibilityRole="header">
          {title}
        </ChatText>
        {options.map((option) => (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            accessibilityRole="button"
            accessibilityState={{ selected: option === selected }}
            style={({ pressed }) => [styles.sheetRow, pressed && styles.pressed]}
          >
            <ChatText variant="bodyLarge" color={option === selected ? 'accentPrimary' : 'textPrimary'}>
              {option}
            </ChatText>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* What items do you sell? (6201:24931)                                        */
/* -------------------------------------------------------------------------- */

export function ItemsStep({
  onBack,
  onNext,
  initial = [],
  actionLabel = 'Next',
}: {
  onBack: () => void;
  onNext: (selected: string[]) => void;
  initial?: readonly string[];
  actionLabel?: string;
}) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([...initial]);

  const toggle = (item: string) =>
    setSelected((current) => (current.includes(item) ? current.filter((value) => value !== item) : [...current, item]));

  const all = [...ITEM_SUGGESTIONS, ...selected.filter((item) => !ITEM_SUGGESTIONS.includes(item))];
  const needle = query.trim().toLowerCase();
  const shown = needle ? all.filter((item) => item.toLowerCase().includes(needle)) : all;
  const canAdd = needle.length > 0 && !all.some((item) => item.toLowerCase() === needle);

  return (
    <OnboardingScreen testID="onboarding-items">
      <TitleBar onBack={onBack} icon={assets.arrowLeft} />
      <ScrollView contentContainerStyle={[styles.body, styles.gap32]} keyboardShouldPersistTaps="handled">
        <View style={styles.group20}>
          <Header title="What items do you sell?" subtitle="This will help us match you with the customer requests & improve your product visibility." />
          <View style={styles.search}>
            <Image source={assets.search} style={styles.icon20} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search & Select..."
              placeholderTextColor={theme.colors.textSecondary}
              selectionColor={theme.colors.accentPrimary}
              onSubmitEditing={() => {
                if (canAdd) toggle(query.trim());
                setQuery('');
              }}
              returnKeyType="done"
              accessibilityLabel="Search items"
              testID="items-search"
              style={styles.searchInput}
            />
          </View>
          <View style={styles.group8}>
            <ChatText variant="titleSmall" color="textSecondary">
              {needle ? 'RESULTS' : 'SUGGESTIONS'}
            </ChatText>
            <View style={styles.chips}>
              {shown.map((item) => (
                <Chip key={item} label={item} selected={selected.includes(item)} onPress={() => toggle(item)} />
              ))}
              {canAdd ? (
                <Chip
                  label={`+ Add “${query.trim()}”`}
                  selected={false}
                  onPress={() => {
                    toggle(query.trim());
                    setQuery('');
                  }}
                />
              ) : null}
            </View>
          </View>
        </View>
        <View style={styles.pushDown}>
          <PrimaryButton label={actionLabel} onPress={() => onNext(selected)} testID="items-next" />
        </View>
      </ScrollView>
    </OnboardingScreen>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={`chip-${label}`}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
    >
      <ChatText variant="bodySmall" color={selected ? 'accentPrimary' : 'textPrimary'}>
        {label}
      </ChatText>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Add Your Store Details (6201:25074)                                         */
/* -------------------------------------------------------------------------- */

const DELIVERY_OPTIONS: readonly { id: DeliveryOption; label: string; icon: number }[] = [
  { id: 'pickup', label: 'Store Pick up', icon: assets.storePickup },
  { id: 'online', label: 'Online Delivery', icon: assets.onlineDelivery },
  { id: 'both', label: 'Both', icon: assets.bothOptions },
];

function StoreDetailsStep({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const { storeContact, updateProfile } = useSellerAccount();
  const [delivery, setDelivery] = useState<DeliveryOption>('online');
  const contacts = useStoreContactEditor('onboarding');

  if (contacts.flow) return contacts.flow;

  return (
    <OnboardingScreen testID="onboarding-details">
      <TitleBar onBack={onBack} icon={assets.arrowLeft} />
      <ScrollView contentContainerStyle={styles.body}>
        <Header title="Add Your Store Details" subtitle="Tell us where customers can find you and your delivery options." />
        <View style={styles.group8}>
          <ChatText variant="titleSmall">Store Location</ChatText>
          <SelectField label="Store Location" value={STORE_LOCATION} trailing={assets.chevronRightMicro} />
        </View>
        <View style={styles.group8}>
          <ChatText variant="titleSmall">Contact Number</ChatText>
          {contacts.field()}
        </View>
        <View style={styles.group8}>
          <ChatText variant="titleSmall">Select Delivery Option</ChatText>
          <View style={styles.deliveryRow} accessibilityRole="radiogroup">
            {DELIVERY_OPTIONS.map((option) => {
              const selected = option.id === delivery;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setDelivery(option.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.label}
                  testID={`delivery-${option.id}`}
                  style={({ pressed }) => [styles.deliveryOption, selected && styles.deliveryOptionSelected, pressed && styles.pressed]}
                >
                  <Image
                    source={option.icon}
                    tintColor={selected ? theme.colors.accentPrimary : theme.colors.textSecondary}
                    style={styles.icon20}
                  />
                  <ChatText variant="bodyXSmall" color={selected ? 'accentPrimary' : 'textSecondary'} numberOfLines={1}>
                    {option.label}
                  </ChatText>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={styles.pushDown}>
          <PrimaryButton
            label="Next"
            // A store cannot go live without a verified contact number.
            disabled={!storeContact}
            onPress={() => {
              updateProfile({ delivery, location: STORE_LOCATION });
              onNext();
            }}
            testID="details-next"
          />
        </View>
      </ScrollView>
    </OnboardingScreen>
  );
}

/* -------------------------------------------------------------------------- */
/* Verify your Business (6201:25238)                                           */
/* -------------------------------------------------------------------------- */

const DOCUMENTS: readonly { id: DocumentId; label: string; hint?: string; file: string }[] = [
  {
    id: 'registration',
    label: 'Business Registration Certificate',
    hint: 'Please upload the company registration or ward-level business registration document.',
    file: 'business-registration.pdf',
  },
  { id: 'panVat', label: 'PAN/VAT Certificate', file: 'pan-vat-certificate.jpg' },
];

function VerifyStep({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const styles = useThemedStyles(createStyles);
  const [uploaded, setUploaded] = useState<Partial<Record<DocumentId, string>>>({});
  const complete = DOCUMENTS.every((doc) => uploaded[doc.id]);

  return (
    <OnboardingScreen testID="onboarding-verify">
      <TitleBar onBack={onBack} icon={assets.arrowLeft} />
      <ScrollView contentContainerStyle={styles.body}>
        <Header title="Verify your Business" subtitle="Upload your business documents to help us review and verify your store." />
        {DOCUMENTS.map((doc) => (
          <View key={doc.id} style={styles.group6}>
            <ChatText variant="titleSmall">{doc.label}</ChatText>
            <UploadBox
              file={uploaded[doc.id]}
              // Prototype: tapping attaches a sample file; tapping again removes it.
              onPress={() => setUploaded((current) => ({ ...current, [doc.id]: current[doc.id] ? undefined : doc.file }))}
              testID={`upload-${doc.id}`}
            />
            {doc.hint ? (
              <ChatText variant="bodySmall" color="textSecondary">
                {doc.hint}
              </ChatText>
            ) : null}
          </View>
        ))}
        <View style={styles.callout}>
          <Image source={assets.shieldCheck} style={styles.icon20} />
          <ChatText variant="bodySmall" color="accentSuccess" style={styles.flex}>
            Your documents are securely stored and only used for verification.
          </ChatText>
        </View>
        <View style={styles.pushDown}>
          <PrimaryButton label="Continue" onPress={onNext} disabled={!complete} testID="verify-continue" />
        </View>
      </ScrollView>
    </OnboardingScreen>
  );
}

function UploadBox({ file, onPress, testID }: { file?: string; onPress: () => void; testID?: string }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={file ? `Uploaded ${file}. Tap to remove` : 'Upload Document'}
      testID={testID}
      style={({ pressed }) => [styles.upload, file && styles.uploadDone, pressed && styles.pressed]}
    >
      <View style={[styles.uploadIcon, file && styles.uploadIconDone]}>
        <Image
          source={file ? assets.check : assets.cloudUpload}
          tintColor={file ? theme.colors.accentSuccess : undefined}
          style={styles.icon20}
        />
      </View>
      <View style={styles.uploadText}>
        <ChatText variant="titleSmall" numberOfLines={1}>
          {file ?? 'Upload Document'}
        </ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {file ? 'Uploaded · Tap to remove' : 'JPG, PNG or PDF · Max 10 MB'}
        </ChatText>
      </View>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Review Terms of Use & Privacy Policy (6240:83197 unchecked, 6240:83516)     */
/* -------------------------------------------------------------------------- */

function TermsStep({ onBack, onSubmit }: { onBack: () => void; onSubmit: () => void }) {
  const styles = useThemedStyles(createStyles);
  const [tab, setTab] = useState<'terms' | 'privacy'>('terms');
  const [agreed, setAgreed] = useState(false);
  const doc = tab === 'terms' ? TERMS_OF_USE : PRIVACY_POLICY;

  return (
    <OnboardingScreen testID="onboarding-terms">
      <View style={styles.surface}>
        <TitleBar onBack={onBack} icon={assets.arrowLeft} title="Review Terms of Use & Privacy Policy" surface />
        <View style={styles.tabs} accessibilityRole="tablist">
          {(['terms', 'privacy'] as const).map((id) => {
            const selected = id === tab;
            return (
              <Pressable
                key={id}
                onPress={() => setTab(id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                testID={`terms-tab-${id}`}
                style={[styles.tab, selected && styles.tabSelected]}
              >
                <ChatText variant={selected ? 'titleSmall' : 'bodySmall'} color={selected ? 'accentPrimary' : 'textSecondary'}>
                  {id === 'terms' ? 'Terms of Use' : 'Privacy Policy'}
                </ChatText>
              </Pressable>
            );
          })}
        </View>
      </View>
      <ScrollView style={styles.flex} contentContainerStyle={styles.legal}>
        <LegalText doc={doc} />
      </ScrollView>
      <BottomBar bordered>
        <Pressable
          onPress={() => setAgreed((current) => !current)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          testID="terms-agree"
          style={styles.checkRow}
        >
          <Checkbox checked={agreed} icon={assets.check} />
          <ChatText style={[styles.bodyMedium, styles.flex]} color={agreed ? 'textPrimary' : 'textSecondary'}>
            I have read and agree to both the Terms of Use and the Privacy Policy of Briz.
          </ChatText>
        </Pressable>
        <PrimaryButton label="Agree and Submit" onPress={onSubmit} disabled={!agreed} testID="terms-submit" />
      </BottomBar>
    </OnboardingScreen>
  );
}

function LegalText({ doc }: { doc: LegalDocument }) {
  const styles = useThemedStyles(createStyles);
  return (
    <>
      <View style={styles.group8}>
        <Header size="medium" title={doc.title} />
        <ChatText variant="labelMedium" color="textSecondary">
          {doc.updated}
        </ChatText>
      </View>
      <View style={styles.group20}>
        {doc.sections.map((section, i) => (
          <View key={i}>
            {section.heading ? <ChatText variant="labelLarge">{section.heading}</ChatText> : null}
            <ChatText variant="bodySmall" color="textSecondary">
              {section.body}
            </ChatText>
          </View>
        ))}
      </View>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Verification Status (6227:29038)                                            */
/* -------------------------------------------------------------------------- */

function UnderReviewStep({ onDone }: { onDone: () => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <OnboardingScreen testID="onboarding-review">
      <View style={styles.result}>
        <View style={styles.resultBadge}>
          <Image source={assets.verifiedUser} style={styles.icon64} />
        </View>
        <View style={styles.resultText}>
          <Header
            size="medium"
            centered
            title="Your store is under review"
            subtitle="We'll review your details and notify you when your store is verified. Verification usually takes 1–2 business days."
          />
        </View>
      </View>
      <BottomBar>
        <PrimaryButton label="Go to Dashboard" onPress={onDone} testID="review-dashboard" />
      </BottomBar>
    </OnboardingScreen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.7 },
    surface: { backgroundColor: theme.colors.surface },
    icon20: { width: 20, height: 20 },
    icon24: { width: 24, height: 24 },
    icon64: { width: 64, height: 64 },
    googleLogo: { position: 'absolute', top: 0.5, left: 0.5, width: 23, height: 23 },
    // Figma `body/Medium`.
    bodyMedium: { fontFamily: theme.typography.bodySmall.fontFamily, fontSize: 16, lineHeight: 24 },

    body: { flexGrow: 1, gap: 20, paddingTop: theme.spacing.xl, paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.xxl },
    gap32: { gap: theme.spacing.xxxl },
    group6: { gap: theme.spacing.sm },
    group8: { gap: theme.spacing.md },
    group12: { gap: theme.spacing.lg },
    group16: { gap: theme.spacing.xl },
    group20: { gap: 20 },
    // Pins the primary action to the bottom of the page when the content is short.
    pushDown: { flexGrow: 1, justifyContent: 'flex-end' },

    phoneRow: { flexDirection: 'row', gap: theme.spacing.md },
    countryCode: { width: 110 },
    divider: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
    dividerLine: { flex: 1, height: 1 },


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

    search: {
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    searchInput: {
      flex: 1,
      height: 44,
      ...theme.typography.bodySmall,
      color: theme.colors.textPrimary,
      outlineStyle: 'none',
    } as never,
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
    chip: {
      padding: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
    },
    chipSelected: { borderColor: theme.colors.accentPrimary, backgroundColor: theme.colors.accentPrimaryContainer },

    deliveryRow: { flexDirection: 'row', gap: theme.spacing.md },
    deliveryOption: {
      flex: 1,
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: 13,
      paddingHorizontal: 1,
      borderRadius: theme.radius.lg,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    deliveryOptionSelected: { borderColor: theme.colors.accentPrimary, backgroundColor: theme.colors.accentPrimaryContainer },

    upload: {
      height: 132,
      alignItems: 'center',
      gap: theme.spacing.lg,
      padding: 20,
      borderRadius: theme.radius.xl,
      borderWidth: theme.layout.borderWidth,
      borderStyle: 'dashed',
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    uploadDone: { borderStyle: 'solid', borderColor: theme.colors.accentSuccess },
    uploadIcon: { padding: 10, borderRadius: theme.radius.pill, backgroundColor: theme.colors.accentPrimaryContainer },
    uploadIconDone: { backgroundColor: theme.colors.accentSuccessContainer },
    uploadText: { alignItems: 'center', gap: theme.spacing.xs, alignSelf: 'stretch' },
    callout: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.accentSuccessContainer,
    },

    tabs: {
      flexDirection: 'row',
      gap: theme.spacing.xl,
      paddingTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    tab: { paddingBottom: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
    tabSelected: { borderBottomColor: theme.colors.accentPrimary },
    legal: { gap: 20, padding: theme.spacing.xl },
    checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },

    result: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xxl, padding: theme.spacing.xl },
    resultBadge: { padding: theme.spacing.xxxl, borderRadius: theme.radius.pill, backgroundColor: theme.colors.accentSuccessContainer },
    resultText: { alignSelf: 'stretch', paddingHorizontal: theme.spacing.md },
  });
