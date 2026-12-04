import {
  Check,
  CircleCheck,
  Download,
  FileText,
  Gift,
  MapPin,
  Smartphone,
  Store,
  Ticket,
  Upload,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { ProgressBar } from '../../components/chat/primitives/ProgressBar';
import { ShopIllustration, buildInviteMessage } from '../../components/referral/cards';
import { Button, Card, Field, Notice, ScreenBody, ScreenHeader, StateBlock } from '../../components/referral/primitives';
import { getKnownCodes } from '../../mocks/referral';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { referralLink } from '../../utils/referralModel';
import { checkReferralCode, maskPhone } from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { DemoAction, PrototypeControls } from './PrototypeControls';
import { useReferralStore } from './ReferralStore';

type Step = 'message' | 'landing' | 'store' | 'register' | 'basic' | 'products' | 'details' | 'documents' | 'submitted';

const ONBOARDING: Step[] = ['basic', 'products', 'details', 'documents'];
const ONBOARDING_TITLES: Record<string, string> = {
  basic: 'Basic details',
  products: 'Products you sell',
  details: 'Store details',
  documents: 'Business documents',
};
const STORE_CATEGORIES = ['Grocery', 'Clothing & Apparel', 'Electronics', 'Bakery & Sweets', 'Hardware', 'Beauty & Cosmetics'];
const PRODUCT_CATEGORIES = ['Rice & grains', 'Snacks', 'Dairy', 'Household', 'Beverages', 'Personal care', 'Fresh vegetables', 'Spices'];
const DOCUMENTS = [
  { id: 'pan', label: 'PAN / VAT certificate' },
  { id: 'registration', label: 'Business registration certificate' },
  { id: 'id', label: "Owner's citizenship or national ID" },
];

function ChoiceChips({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (value: string) => void }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const on = selected.includes(option);
        return (
          <Pressable
            key={option}
            onPress={() => onToggle(option)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={[styles.chip, on && { borderColor: colors.accentPrimary, backgroundColor: colors.accentPrimaryContainer }]}
          >
            {on ? <Check size={14} color={colors.accentPrimary} strokeWidth={2.5} /> : null}
            <ChatText variant="bodyXSmall" color={on ? 'accentPrimary' : 'textPrimary'}>
              {option}
            </ChatText>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * The referred seller's side (spec §19–20): the invitation they receive, the
 * landing page, registration with the referral banner or the code fallback,
 * and store onboarding. Each step moves the referrer's referral forward.
 */
export function SellerExperienceScreen({ referralId }: { referralId?: string }) {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, me, myReferrals, dispatch, device, setDevice, now } = useReferralStore();

  const referral = myReferrals.find((item) => item.id === referralId) ?? myReferrals.find((item) => item.state === 'invited');
  const link = referral ? referralLink(referral.linkToken) : referralLink(me.code);
  const channel = referral?.channel ?? 'whatsapp';
  const [step, setStep] = useState<Step>('message');
  const [installed, setInstalled] = useState(false);

  const [name, setName] = useState(referral?.sellerName ?? '');
  const [phone, setPhone] = useState(referral?.phone ?? '');
  const [code, setCode] = useState('');
  const [codeState, setCodeState] = useState<'idle' | 'applied' | 'error'>('idle');
  const [storeName, setStoreName] = useState(referral?.shopName ?? '');
  const [storeCategory, setStoreCategory] = useState<string[]>([]);
  const [products, setProducts] = useState<string[]>([]);
  const [location, setLocation] = useState('');
  const [fulfilment, setFulfilment] = useState<string[]>([]);
  const [docs, setDocs] = useState<string[]>([]);

  const tracked = device.linkTracking || codeState === 'applied';
  const advance = (type: 'INSTALL' | 'REGISTER' | 'SUBMIT_DOCUMENTS') => {
    if (referral && tracked) dispatch({ type: 'REFERRAL_EVENT', referralId: referral.id, event: { type } });
  };
  const toggle = (list: string[], set: (next: string[]) => void, single = false) => (value: string) =>
    set(list.includes(value) ? list.filter((item) => item !== value) : single ? [value] : [...list, value]);

  const invitedBy = tracked ? (
    <View style={styles.invitedBy} testID="invited-by-banner">
      <Gift size={16} color={colors.accentPrimary} strokeWidth={2} />
      <ChatText variant="bodyXSmall" color="accentPrimary">
        Invited by {me.name}
      </ChatText>
    </View>
  ) : null;

  const deviceStrip = (
    <View style={styles.strip}>
      <Smartphone size={14} color={colors.textSecondary} strokeWidth={2} />
      <ChatText variant="bodyXSmall" color="textSecondary">
        Seller&apos;s phone{referral ? ` · ${referral.shopName ?? maskPhone(referral.phone)}` : ''}
      </ChatText>
    </View>
  );

  const controls = (
    <PrototypeControls hint="Seller-side conditions.">
      <DemoAction
        label={device.linkTracking ? 'Link tracking: works' : 'Link tracking: failed'}
        onPress={() => {
          setDevice({ linkTracking: !device.linkTracking });
          setCodeState('idle');
        }}
        testID="demo-toggle-tracking"
      />
      <DemoAction label="Restart seller journey" onPress={() => setStep('message')} />
      <DemoAction label="Back to referrer's app" onPress={nav.pop} testID="seller-exit" />
    </PrototypeControls>
  );

  if (step === 'message') {
    return (
      <>
        <ScreenHeader title={me.name} subtitle={channel === 'whatsapp' ? 'WhatsApp' : 'Messages'} onBack={nav.pop} />
        {deviceStrip}
        <ScreenBody testID="seller-message">
          <View style={styles.waBubble}>
            <ChatText variant="body">
              {buildInviteMessage(channel, me.name, '').trimEnd()}
              {channel === 'whatsapp' ? '\n' : ' '}
              <ChatText variant="body" color="accentPrimary" onPress={() => setStep('landing')} accessibilityRole="link" testID="seller-open-link">
                {link}
              </ChatText>
            </ChatText>
          </View>
          <ChatText variant="bodyXSmall" color="textSecondary" style={styles.center}>
            Tap the link to open the invitation.
          </ChatText>
          {controls}
        </ScreenBody>
      </>
    );
  }

  if (step === 'landing') {
    return (
      <>
        <ScreenHeader title="briz.app" subtitle="Invitation" onBack={() => setStep('message')} />
        {deviceStrip}
        <ScreenBody
          testID="seller-landing"
          footer={
            <>
              <Button label="Install Briz" icon={Download} onPress={() => setStep('store')} testID="install-briz" />
              <Button
                label="Already have Briz? Open the app"
                variant="ghost"
                onPress={() => {
                  setInstalled(true);
                  advance('INSTALL');
                  setStep('register');
                }}
                testID="open-briz"
              />
            </>
          }
        >
          <View style={styles.landingHero}>
            <ShopIllustration size={128} />
            <ChatText variant="display" style={styles.center} accessibilityRole="header">
              You&apos;re invited to Briz
            </ChatText>
            {invitedBy}
            <ChatText variant="bodyLarge" color="textSecondary" style={styles.center}>
              Discover a better way to bring your shop online and connect with nearby customers.
            </ChatText>
          </View>
          <Card>
            {[
              [Store, 'Showcase your shop and list products'],
              [MapPin, 'Get discovered by customers nearby'],
              [Ticket, 'Receive product requests and chat with buyers'],
            ].map(([Icon, text]) => {
              const I = Icon as typeof Store;
              return (
                <View key={text as string} style={styles.benefit}>
                  <I size={20} color={colors.accentPrimary} strokeWidth={1.75} />
                  <ChatText variant="bodySmall" style={styles.flex}>
                    {text as string}
                  </ChatText>
                </View>
              );
            })}
          </Card>
          {controls}
        </ScreenBody>
      </>
    );
  }

  if (step === 'store') {
    return (
      <>
        <ScreenHeader title="App store" onBack={() => setStep('landing')} />
        {deviceStrip}
        <ScreenBody testID="seller-store">
          <Card>
            <View style={styles.storeRow}>
              <View style={styles.appIcon}>
                <ChatText variant="titleLarge" color="textOnAccent">
                  b
                </ChatText>
              </View>
              <View style={styles.flex}>
                <ChatText variant="title">Briz — Local Marketplace</ChatText>
                <ChatText variant="bodyXSmall" color="textSecondary">
                  Shopping · Nepal
                </ChatText>
              </View>
            </View>
            {installed ? (
              <Button
                label="Open"
                onPress={() => setStep('register')}
                testID="store-open"
              />
            ) : (
              <Button
                label="Get"
                onPress={() => {
                  setInstalled(true);
                  advance('INSTALL');
                }}
                testID="store-get"
              />
            )}
          </Card>
          <ChatText variant="bodyXSmall" color="textSecondary" style={styles.center}>
            Simulated app store. The invitation link is remembered through the install.
          </ChatText>
          {controls}
        </ScreenBody>
      </>
    );
  }

  if (step === 'register') {
    const knownCodes = getKnownCodes(data);
    const applyCode = () => {
      const result = checkReferralCode(code, knownCodes, now());
      setCodeState(result.ok ? 'applied' : 'error');
      if (result.ok && referral && !device.linkTracking) {
        // The code links this registration to the referral the link couldn't.
        dispatch({ type: 'REFERRAL_EVENT', referralId: referral.id, event: { type: 'INSTALL' } });
      }
    };
    return (
      <>
        <ScreenHeader title="Create your account" onBack={() => setStep('landing')} />
        {deviceStrip}
        <ScreenBody
          testID="seller-register"
          footer={
            <Button
              label="Create account"
              disabled={!name.trim() || phone.replace(/\D/g, '').length < 10}
              onPress={() => {
                advance('REGISTER');
                setStep('basic');
              }}
              testID="create-account"
            />
          }
        >
          {invitedBy}
          <ChatText variant="body" color="textSecondary">
            Sell to customers near you. It takes a few minutes.
          </ChatText>
          <Field label="Full name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" testID="seller-name" />
          <Field label="Mobile number" value={phone} onChangeText={setPhone} prefix="+977" keyboardType="phone-pad" placeholder="98XXXXXXXX" testID="seller-phone" />

          {device.linkTracking ? (
            <ChatText variant="caption" color="textSecondary" testID="code-prefilled">
              Referral code {referral?.linkToken ?? me.code} applied from your invitation link.
            </ChatText>
          ) : (
            <Card testID="referral-code-fallback">
              <ChatText variant="titleSmall">Have a referral code?</ChatText>
              <ChatText variant="bodyXSmall" color="textSecondary">
                If someone invited you, enter their code so they get credit.
              </ChatText>
              <Field
                label="Referral code"
                value={code}
                onChangeText={(text) => {
                  setCode(text.toUpperCase());
                  setCodeState('idle');
                }}
                placeholder="e.g. RAMT24"
                autoCapitalize="characters"
                error={codeState === 'error' ? 'This referral code is invalid or expired.' : undefined}
                testID="referral-code-input"
              />
              {codeState === 'applied' ? (
                <Notice tone="success" message="Referral code applied." testID="code-applied" />
              ) : (
                <Button label="Apply code" variant="secondary" size="md" onPress={applyCode} disabled={!code.trim()} testID="apply-code" />
              )}
            </Card>
          )}
          {controls}
        </ScreenBody>
      </>
    );
  }

  if (step === 'submitted') {
    return (
      <>
        <ScreenHeader title="Store submitted" onBack={nav.pop} />
        {deviceStrip}
        <ScreenBody testID="seller-submitted">
          <StateBlock icon={CircleCheck} tone="success" title="Your store details have been submitted." message="Briz will review your information and verify your store.">
            {invitedBy}
            {referral ? (
              <Button label="See it from the referrer's side" onPress={() => nav.replace({ name: 'detail', id: referral.id })} testID="seller-to-referrer" />
            ) : null}
            <Button label="Back to Refer & Earn" variant="outline" onPress={() => nav.resetTo({ name: 'dashboard' })} />
          </StateBlock>
        </ScreenBody>
      </>
    );
  }

  // Onboarding steps
  const index = ONBOARDING.indexOf(step);
  const canContinue =
    step === 'basic'
      ? !!storeName.trim() && storeCategory.length > 0
      : step === 'products'
        ? products.length > 0
        : step === 'details'
          ? !!location.trim() && fulfilment.length > 0
          : docs.length === DOCUMENTS.length;
  const goNext = () => {
    if (step === 'documents') {
      advance('SUBMIT_DOCUMENTS');
      setStep('submitted');
    } else {
      setStep(ONBOARDING[index + 1] as Step);
    }
  };

  return (
    <>
      <ScreenHeader title="Set up your store" subtitle={`Step ${index + 1} of 4 · ${ONBOARDING_TITLES[step]}`} onBack={() => setStep(index === 0 ? 'register' : (ONBOARDING[index - 1] as Step))} />
      {deviceStrip}
      <ScreenBody
        testID={`seller-onboarding-${step}`}
        footer={<Button label={step === 'documents' ? 'Submit for review' : 'Continue'} disabled={!canContinue} onPress={goNext} testID="onboarding-next" />}
      >
        <ProgressBar progress={(index + 1) / 4} height={6} accessibilityLabel={`Step ${index + 1} of 4`} />
        {invitedBy}
        <ChatText variant="titleLarge" accessibilityRole="header">
          {ONBOARDING_TITLES[step]}
        </ChatText>
        {step === 'basic' ? (
          <>
            <Field label="Your name" value={name} onChangeText={setName} autoCapitalize="words" />
            <Field label="Store name" value={storeName} onChangeText={setStoreName} placeholder="e.g. Sita Grocery" autoCapitalize="words" testID="onboarding-store-name" />
            <ChatText variant="bodyXSmall" color="textSecondary">
              Store category
            </ChatText>
            <ChoiceChips options={STORE_CATEGORIES} selected={storeCategory} onToggle={toggle(storeCategory, setStoreCategory, true)} />
          </>
        ) : null}
        {step === 'products' ? (
          <>
            <ChatText variant="body" color="textSecondary">
              Pick the product categories customers can find you for.
            </ChatText>
            <ChoiceChips options={PRODUCT_CATEGORIES} selected={products} onToggle={toggle(products, setProducts)} />
          </>
        ) : null}
        {step === 'details' ? (
          <>
            <Field label="Store location" value={location} onChangeText={setLocation} placeholder="e.g. Kupondole, Lalitpur" testID="onboarding-location" />
            <Field label="Store contact number" value={phone} onChangeText={setPhone} prefix="+977" keyboardType="phone-pad" />
            <ChatText variant="bodyXSmall" color="textSecondary">
              Fulfilment
            </ChatText>
            <ChoiceChips options={['Store pickup', 'Home delivery', 'Both']} selected={fulfilment} onToggle={toggle(fulfilment, setFulfilment, true)} />
          </>
        ) : null}
        {step === 'documents' ? (
          <>
            <ChatText variant="body" color="textSecondary">
              Briz checks these to verify your store. Clear photos or PDFs work.
            </ChatText>
            {DOCUMENTS.map((doc) => {
              const done = docs.includes(doc.id);
              return (
                <Pressable
                  key={doc.id}
                  onPress={() => setDocs((current) => (done ? current.filter((id) => id !== doc.id) : [...current, doc.id]))}
                  accessibilityRole="button"
                  accessibilityLabel={`${doc.label}, ${done ? 'uploaded' : 'required, tap to upload'}`}
                  testID={`doc-${doc.id}`}
                  style={[styles.doc, done && { borderColor: colors.accentSuccess }]}
                >
                  <FileText size={20} color={done ? colors.accentSuccess : colors.textSecondary} strokeWidth={1.75} />
                  <View style={styles.flex}>
                    <ChatText variant="bodySmall">{doc.label}</ChatText>
                    <ChatText variant="bodyXSmall" color={done ? 'accentSuccess' : 'textSecondary'}>
                      {done ? 'Uploaded' : 'Required'}
                    </ChatText>
                  </View>
                  {done ? <CircleCheck size={20} color={colors.accentSuccess} /> : <Upload size={20} color={colors.accentPrimary} />}
                </Pressable>
              );
            })}
          </>
        ) : null}
        {controls}
      </ScreenBody>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { textAlign: 'center' },
    strip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
      backgroundColor: theme.colors.surfaceContainer,
    },
    waBubble: {
      alignSelf: 'flex-start',
      maxWidth: '88%',
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderTopLeftRadius: theme.radius.xs,
      backgroundColor: theme.colors.surfaceContainer,
    },
    invitedBy: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    landingHero: { alignItems: 'center', gap: theme.spacing.lg, paddingTop: theme.spacing.lg },
    benefit: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
    storeRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
    appIcon: {
      width: 56,
      height: 56,
      borderRadius: 14,
      backgroundColor: theme.colors.accentPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      minHeight: 40,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: theme.colors.outline,
    },
    doc: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      minHeight: 64,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: theme.colors.outline,
    },
  });
