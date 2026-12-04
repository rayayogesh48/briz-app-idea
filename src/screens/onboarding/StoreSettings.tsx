import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { StatusBadge } from '../../components/chat/primitives/StatusBadge';
import { OnboardingScreen, PrimaryButton, TitleBar } from '../../components/onboarding/primitives';
import { STORE_TYPES } from '../../mocks/onboarding';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { formatPhone, type VerifiedPhone } from '../../utils/phoneVerification';
import { CallbackToast, useCallbackToast } from '../shared/CallbackToast';
import * as assets from './onboardingAssets';
import { ItemsStep, OptionSheet } from './OnboardingFlow';
import { VerifiedBadge, useStoreContactEditor } from './phone';
import { useSellerAccount, type StoreContactChange, type StoreProfile } from './SellerAccountStore';

/* -------------------------------------------------------------------------- */
/* Edit Store Details (6308:111022)                                            */
/* -------------------------------------------------------------------------- */

type Draft = Pick<StoreProfile, 'storeName' | 'storeType' | 'items' | 'description' | 'photos'>;

const draftOf = (profile: StoreProfile): Draft => ({
  storeName: profile.storeName,
  storeType: profile.storeType,
  items: profile.items,
  description: profile.description,
  photos: profile.photos,
});

const sameDraft = (a: Draft, b: Draft) =>
  a.storeName === b.storeName &&
  a.storeType === b.storeType &&
  a.description === b.description &&
  a.photos === b.photos &&
  a.items.join('|') === b.items.join('|');

/** "Mobile, Computers, +23 others", as the design summarises the catalogue. */
export function summariseItems(items: readonly string[]): string {
  if (items.length === 0) return 'Select items';
  if (items.length <= 2) return items.join(', ');
  return `${items[0]}, ${items[1]}, +${items.length - 2} others`;
}

const handleOf = (name: string) => `@${name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'store'}`;

/**
 * Edit Store Details. Profile fields are saved with Continue. The contact number is different:
 * it is never typed in here, only replaced through OTP, and the change applies as soon as the
 * new number is verified. The seller's login number is never touched by it.
 */
export function StoreSettingsScreen({ onBack }: { onBack: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { profile, updateProfile } = useSellerAccount();
  const [draft, setDraft] = useState<Draft>(() => draftOf(profile));
  const [mode, setMode] = useState<'edit' | 'items'>('edit');
  const [picking, setPicking] = useState(false);
  const { message, notify } = useCallbackToast();
  const contacts = useStoreContactEditor('settings', notify);
  const dirty = !sameDraft(draft, draftOf(profile)) && draft.storeName.trim().length > 0;
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  if (contacts.flow) return contacts.flow;

  if (mode === 'items') {
    return (
      <ItemsStep
        initial={draft.items}
        actionLabel="Done"
        onBack={() => setMode('edit')}
        onNext={(items) => {
          set({ items });
          setMode('edit');
        }}
      />
    );
  }

  return (
    <OnboardingScreen testID="store-settings">
      <TitleBar onBack={onBack} icon={assets.back} title="Edit Store Details" compact surface bordered />
      <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={() => notify('Cover photo picker is not part of this prototype')}
          accessibilityRole="button"
          accessibilityLabel="Add cover photo"
          style={({ pressed }) => [styles.cover, pressed && styles.pressed]}
        >
          <Image source={assets.addPhoto} style={styles.icon24} />
          <ChatText variant="bodyXSmall" color="textSecondary">
            Tap to add cover photo
          </ChatText>
        </Pressable>
        <View style={styles.identity}>
          <View style={styles.avatarSpacer} />
          <View style={styles.identityText}>
            <ChatText variant="titleLarge" numberOfLines={1}>
              {draft.storeName || profile.storeName}
            </ChatText>
            <Pressable
              onPress={() => notify('Store handle editing is not part of this prototype')}
              accessibilityRole="button"
              accessibilityLabel="Edit store handle"
              style={styles.handleRow}
            >
              <ChatText variant="bodySmall" color="textSecondary">
                {handleOf(draft.storeName || profile.storeName)}
              </ChatText>
              <Image source={assets.editPencil} style={styles.icon16} />
            </Pressable>
          </View>
          <Pressable
            onPress={() => notify('Store logo picker is not part of this prototype')}
            accessibilityRole="button"
            accessibilityLabel="Change store logo"
            style={styles.avatar}
          >
            <Image source={assets.storefront} style={styles.icon32} />
            <Image source={assets.cameraBadge} style={styles.cameraBadge} />
            <Image source={assets.cameraBadgeTop} style={styles.cameraBadge} />
          </Pressable>
        </View>

        <View style={[styles.section, styles.firstSection]}>
          <LabeledInput
            label="Your Store Name"
            value={draft.storeName}
            onChangeText={(storeName) => set({ storeName })}
            testID="settings-store-name"
          />
          <LabeledValue
            label="Store Category"
            value={profile.category}
            trailing={assets.chevronRight}
            onPress={() => notify('Store category can’t be changed once selected')}
          />
          <LabeledValue
            label="Store type"
            value={draft.storeType ?? 'Select Store Type'}
            trailing={assets.chevronRight}
            onPress={() => setPicking(true)}
            testID="settings-store-type"
          />
        </View>

        <Section label="What items do you sell?">
          <Row value={summariseItems(draft.items)} onPress={() => setMode('items')} testID="settings-items" />
        </Section>
        <Section label="Store Location">
          <Row value={profile.location} onPress={() => notify('Location picker is not part of this prototype')} />
        </Section>
        <Section label="Contact Number">
          {contacts.field('Shown to customers. Your login number stays the same.')}
        </Section>
        <Section label="Store Description">
          <DescriptionInput value={draft.description} onChangeText={(description) => set({ description })} />
        </Section>
        <Section label="Store Photos" last>
          {draft.photos > 0 ? (
            <View style={styles.photos}>
              {Array.from({ length: draft.photos }, (_, i) => (
                <View key={i} style={styles.photo}>
                  <Image source={assets.addPhoto} style={styles.icon24} />
                </View>
              ))}
            </View>
          ) : null}
          <Pressable
            onPress={() => set({ photos: draft.photos + 1 })}
            accessibilityRole="button"
            testID="settings-upload-photo"
            style={({ pressed }) => [styles.upload, pressed && styles.pressed]}
          >
            <Image source={assets.uploadImage} style={styles.icon24} />
            <ChatText variant="titleSmall" color="accentPrimary">
              Upload Image
            </ChatText>
          </Pressable>
          <ChatText variant="bodyXSmall" color="textSecondary">
            Add your store photos to build customer trust.
          </ChatText>
        </Section>
      </ScrollView>
      <View style={styles.stickyBar}>
        <PrimaryButton
          label="Continue"
          disabled={!dirty}
          onPress={() => {
            updateProfile({ ...draft, storeName: draft.storeName.trim() });
            notify('Store details saved');
          }}
          testID="settings-save"
        />
      </View>
      <CallbackToast message={message} bottom={96} />
      <OptionSheet
        visible={picking}
        title="Store type"
        options={STORE_TYPES}
        selected={draft.storeType}
        onSelect={(storeType) => {
          set({ storeType });
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </OnboardingScreen>
  );
}

function Section({ label, children, last = false }: { label: string; children: ReactNode; last?: boolean }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.section, last && styles.lastSection]}>
      <ChatText variant="titleSmall" color="textSecondary">
        {label}
      </ChatText>
      {children}
    </View>
  );
}

/** Filled field with the label inside, above the value (Figma `Input / Text Field`, filled). */
function LabeledInput({ label, ...rest }: TextInputProps & { label: string }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.field}>
      <ChatText variant="bodyXSmall" color="textSecondary">
        {label}
      </ChatText>
      <TextInput
        accessibilityLabel={label}
        selectionColor={theme.colors.accentPrimary}
        style={styles.fieldInput}
        {...rest}
      />
    </View>
  );
}

function LabeledValue({
  label,
  value,
  trailing,
  onPress,
  testID,
}: {
  label: string;
  value: string;
  trailing: number;
  onPress: () => void;
  testID?: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      testID={testID}
      style={({ pressed }) => [styles.field, styles.fieldRow, pressed && styles.pressed]}
    >
      <View style={styles.flex}>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {label}
        </ChatText>
        <ChatText style={styles.bodyMedium} numberOfLines={1}>
          {value}
        </ChatText>
      </View>
      <View style={styles.trailing}>
        <Image source={trailing} style={styles.icon24} />
      </View>
    </Pressable>
  );
}

function Row({ value, onPress, testID }: { value: string; onPress: () => void; testID?: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      testID={testID}
      style={({ pressed }) => [styles.field, styles.fieldRow, pressed && styles.pressed]}
    >
      <ChatText style={[styles.bodyMedium, styles.flex]} numberOfLines={1}>
        {value}
      </ChatText>
      <View style={styles.trailing}>
        <Image source={assets.chevronRightMicro} style={styles.icon24} />
      </View>
    </Pressable>
  );
}

function DescriptionInput(props: TextInputProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <TextInput
      multiline
      textAlignVertical="top"
      placeholder="Tell customers about your store"
      placeholderTextColor={theme.colors.textSecondary}
      selectionColor={theme.colors.accentPrimary}
      accessibilityLabel="Store Description"
      testID="settings-description"
      style={styles.description}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Internal seller management (sales & support)                                */
/* -------------------------------------------------------------------------- */

const SOURCE_LABELS: Record<StoreContactChange['source'], string> = {
  registration: 'at registration',
  onboarding: 'during onboarding',
  settings: 'in Store Settings',
};

const ACTION_LABELS: Record<NonNullable<StoreContactChange['action']>, string> = {
  added: 'Added',
  changed: 'Changed',
  removed: 'Removed',
  primary: 'Made primary',
};

/** One line per history entry, e.g. "Added in Store Settings · OTP verified 1 Dec 2026, 10:42". */
function describe(entry: StoreContactChange): string {
  const what = entry.source === 'registration' ? 'Account phone' : ACTION_LABELS[entry.action ?? 'changed'];
  const when = formatWhen(entry.verifiedAt);
  const verified = entry.action === 'removed' || entry.action === 'primary' ? when : `OTP verified ${when}`;
  return `${what} ${SOURCE_LABELS[entry.source]} · ${verified}`;
}

function formatWhen(time: number): string {
  return new Date(time).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Internal view for sales and support: which number signs in, and which number customers call. */
export function SellerManagementScreen({ onBack }: { onBack: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { profile, storeContacts, accountPhone, contactHistory } = useSellerAccount();

  return (
    <OnboardingScreen testID="seller-management">
      <TitleBar onBack={onBack} icon={assets.arrowLeft} title="Seller Management" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.flex}>
              <ChatText variant="title">{profile.storeName}</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                {profile.ownerName} · {profile.category}
              </ChatText>
            </View>
            <StatusBadge label="Under review" tone="warning" size="sm" />
          </View>
        </View>

        <View style={styles.card}>
          <ChatText variant="titleSmall" color="textSecondary">
            CONTACT NUMBERS
          </ChatText>
          <NumberRow
            label="Account Phone Number"
            purpose="Login and account security. Not shown to customers."
            phone={accountPhone}
            empty="None (signed in with Google or Apple)"
            testID="admin-account-phone"
          />
          {storeContacts.length === 0 ? (
            <>
              <View style={styles.rule} />
              <NumberRow label="Store Contact Number" purpose="Customer-facing." phone={null} empty="Not set" testID="admin-store-contact" />
            </>
          ) : (
            storeContacts.map((contact, index) => (
              <View key={contact.number} style={styles.numberBlock}>
                <View style={styles.rule} />
                <NumberRow
                  label={storeContacts.length > 1 ? `Store Contact Number ${index + 1}${index === 0 ? ' · Primary' : ''}` : 'Store Contact Number'}
                  purpose={index === 0 ? 'Customer-facing. Use this first to reach the store.' : 'Customer-facing.'}
                  phone={contact}
                  empty="Not set"
                  testID={index === 0 ? 'admin-store-contact' : `admin-store-contact-${index + 1}`}
                />
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <ChatText variant="titleSmall" color="textSecondary">
            STORE CONTACT HISTORY
          </ChatText>
          {contactHistory.length === 0 ? (
            <ChatText variant="bodySmall" color="textSecondary">
              No contact number yet.
            </ChatText>
          ) : (
            [...contactHistory].reverse().map((entry, index) => (
              <View key={`${entry.number}-${entry.verifiedAt}-${index}`} style={styles.historyRow}>
                <View style={styles.flex}>
                  <ChatText variant="bodySmall">{formatPhone(entry.number)}</ChatText>
                  <ChatText variant="bodyXSmall" color="textSecondary">
                    {describe(entry)}
                  </ChatText>
                </View>
                {index === 0 ? <StatusBadge label="Latest" tone="primary" size="sm" /> : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </OnboardingScreen>
  );
}

function NumberRow({
  label,
  purpose,
  phone,
  empty,
  testID,
}: {
  label: string;
  purpose: string;
  phone: VerifiedPhone | null;
  empty: string;
  testID: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.numberRow} testID={testID}>
      <View style={styles.flex}>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {label}
        </ChatText>
        <ChatText variant="title" color={phone ? 'textPrimary' : 'textSecondary'}>
          {phone ? formatPhone(phone.number) : empty}
        </ChatText>
        <ChatText variant="bodyXSmall" color="textSecondary">
          {purpose}
        </ChatText>
      </View>
      {phone ? <VerifiedBadge /> : <StatusBadge label="Missing" tone="danger" size="sm" />}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.7 },
    icon16: { width: 16, height: 16 },
    icon24: { width: 24, height: 24 },
    icon32: { width: 32, height: 32 },
    bodyMedium: { fontFamily: theme.typography.bodySmall.fontFamily, fontSize: 16, lineHeight: 24, color: theme.colors.textPrimary },
    // Seller Management.
    body: { gap: 20, paddingTop: theme.spacing.xl, paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.xxl },

    cover: { height: 184, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.md, backgroundColor: theme.colors.surfaceOverlay },
    identity: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.lg, paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.lg },
    avatarSpacer: { width: 86, height: 46 },
    identityText: { flex: 1, gap: theme.spacing.xxs, paddingTop: theme.spacing.md },
    handleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, alignSelf: 'flex-start' },
    avatar: {
      position: 'absolute',
      top: -26,
      start: theme.spacing.xl,
      width: 80,
      height: 80,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.lg,
      borderWidth: 4,
      borderColor: theme.colors.surfaceDim,
      backgroundColor: theme.colors.outline,
    },
    cameraBadge: { position: 'absolute', bottom: -8, end: -11, width: 28, height: 28 },

    section: { gap: theme.spacing.md, paddingHorizontal: theme.spacing.xl, paddingBottom: 20 },
    firstSection: { gap: theme.spacing.xl, paddingTop: theme.spacing.lg },
    lastSection: { paddingBottom: theme.spacing.xl },
    field: {
      minHeight: 56,
      justifyContent: 'center',
      paddingStart: theme.spacing.xl,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    fieldRow: { flexDirection: 'row', alignItems: 'center' },
    fieldInput: {
      height: 24,
      padding: 0,
      paddingEnd: theme.spacing.xl,
      fontFamily: theme.typography.bodySmall.fontFamily,
      fontSize: 16,
      color: theme.colors.textPrimary,
      outlineStyle: 'none',
    } as never,
    trailing: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    description: {
      height: 160,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
      fontFamily: theme.typography.bodySmall.fontFamily,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.textPrimary,
      outlineStyle: 'none',
    } as never,
    photos: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
    photo: {
      width: 64,
      height: 64,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceOverlay,
    },
    upload: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.lg,
      padding: theme.spacing.xl,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    stickyBar: {
      paddingTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.xxl,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },

    card: {
      gap: theme.spacing.lg,
      padding: theme.spacing.xl,
      borderRadius: theme.radius.lg,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.lg },
    numberRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.lg },
    numberBlock: { gap: theme.spacing.lg },
    rule: { height: theme.layout.borderWidth, backgroundColor: theme.colors.outline },
    historyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.lg },
  });
