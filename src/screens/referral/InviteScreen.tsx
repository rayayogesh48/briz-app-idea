import { BookUser, ChevronRight, CircleAlert, CircleCheck, Info, MessageCircle, Send, TimerOff } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { buildInviteMessage } from '../../components/referral/cards';
import { Appear, DURATION, PressableScale } from '../../components/referral/motion';
import { Button, Field, Notice, ScreenBody, ScreenHeader, Sheet } from '../../components/referral/primitives';
import { DEMO_CONTACTS } from '../../mocks/referral';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import { formatShortDate } from '../../utils/referralFormat';
import { makeLinkToken, referralLink, type InviteChannel, type Referral } from '../../utils/referralModel';
import {
  DAILY_INVITE_LIMIT,
  REWARD_AMOUNT,
  TRACKING_DAYS,
  checkInvite,
  formatNpr,
  getReferralStateLabel,
  normalizeNepalMobile,
  type InviteCheck,
} from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';

type Phase = 'form' | 'success';
type Blocked = Exclude<InviteCheck, { ok: true }>;
interface Picked {
  name: string;
  phone: string;
}

const NUMBER_HINT = 'Enter a 10-digit mobile number, like 98XXXXXXXX';

/** `981 234 5670` — grouped so a number can be checked at a glance. */
function groupPhone(local: string): string {
  return local.length === 10 ? `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}` : local;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

function firstName(name?: string): string | undefined {
  return name?.trim().split(/\s+/)[0] || undefined;
}

/** What to tell the user when a number can't be invited, said once and specifically. */
function blockedCopy(blocked: Blocked, existing?: Referral): { tone: 'info' | 'danger'; title: string; body?: string } | null {
  switch (blocked.reason) {
    case 'invalid_phone':
    case 'daily_limit':
      return null;
    case 'already_invited':
      return {
        tone: 'info',
        title: `You've already invited ${existing?.shopName ?? existing?.sellerName ?? 'this seller'}`,
        body: existing ? `${getReferralStateLabel(existing.state)} · invited ${formatShortDate(existing.invitedAt)}` : undefined,
      };
    case 'already_registered':
      return { tone: 'danger', title: 'Already a Briz seller', body: "This number is already on Briz, so it can't earn a referral reward." };
    case 'referred_by_other':
      return { tone: 'danger', title: 'Someone else invited this seller', body: 'Only the first invite counts for a reward.' };
    case 'self_referral':
      return { tone: 'danger', title: "That's your own number", body: 'Invite a seller you know instead.' };
    case 'duplicate_account':
      return { tone: 'danger', title: "This number can't be referred", body: "It's linked to an account that belongs to you." };
  }
}

/**
 * Invite a seller — one question per screen.
 * Pick a contact (or type a number), see what they'll receive, send on WhatsApp
 * (SMS right below), then confirm it was actually sent. Problems with a number
 * show as soon as it's complete, never after pressing Send.
 */
export function InviteScreen({
  initialPhone,
  initialSellerName,
  initialShopName,
}: {
  initialPhone?: string;
  initialSellerName?: string;
  initialShopName?: string;
}) {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data, me, myReferrals, dailyLimit, referredByOthersPhones, device, dispatch, now } = useReferralStore();

  const [phase, setPhase] = useState<Phase>('form');
  const [picked, setPicked] = useState<Picked | null>(
    initialPhone && initialSellerName ? { name: initialSellerName, phone: initialPhone } : null,
  );
  const [phone, setPhone] = useState(initialPhone ?? '');
  const [shopName, setShopName] = useState(initialShopName ?? '');
  const [touched, setTouched] = useState(false);
  const [contactsOpen, setContactsOpen] = useState(false);
  const [contactsDenied, setContactsDenied] = useState(false);
  const [query, setQuery] = useState('');
  const [sentWith, setSentWith] = useState<InviteChannel | null>(null);
  const [lastSent, setLastSent] = useState<{ name?: string; invitedAt: string } | null>(null);

  const rawPhone = picked?.phone ?? phone;
  const digits = rawPhone.replace(/\D/g, '');
  const local = normalizeNepalMobile(rawPhone);
  const sellerName = picked?.name ?? initialSellerName ?? '';

  // Checked as soon as the number is complete — no surprises after pressing Send.
  const check = useMemo<InviteCheck | null>(() => {
    if (!local) return null;
    return checkInvite({
      rawPhone: local,
      selfPhone: me.phone,
      ownReferrals: myReferrals,
      registeredSellerPhones: new Set(data.registeredSellerPhones),
      referredByOthersPhones,
      linkedAccountPhones: new Set(data.linkedAccountPhones),
      invitesSentToday: dailyLimit.used,
    });
  }, [local, me.phone, myReferrals, data.registeredSellerPhones, data.linkedAccountPhones, referredByOthersPhones, dailyLimit.used]);

  const blocked = check && !check.ok ? check : null;
  const ready = check?.ok === true;
  const existing = blocked?.reason === 'already_invited' ? myReferrals.find((referral) => referral.id === blocked.referralId) : undefined;
  const status = blocked ? blockedCopy(blocked, existing) : null;
  // Only complain about the format once the user is done typing.
  const phoneError = !picked && !local && (touched || digits.length >= 10) && digits.length > 0 ? NUMBER_HINT : undefined;

  const invitedPhones = useMemo(() => new Set(myReferrals.filter((r) => r.state !== 'expired').map((r) => r.phone)), [myReferrals]);
  const contacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return DEMO_CONTACTS.filter((c) => !q || c.name.toLowerCase().includes(q) || (qDigits.length > 0 && c.phone.includes(qDigits)));
  }, [query]);

  const pendingId = `ref-new-${data.referrals.length + 1}`;
  const link = referralLink(makeLinkToken(me.code, pendingId));
  const whatsapp = device.whatsappInstalled;
  const recipient = firstName(sellerName);
  // Preview the message for the channel the main button will use.
  const previewParts = buildInviteMessage(whatsapp ? 'whatsapp' : 'sms', me.name, link).split(link);

  const openContacts = () => {
    if (device.contactsPermission === 'denied') {
      setContactsDenied(true);
      return;
    }
    setQuery('');
    setContactsOpen(true);
  };

  const pick = (contact: { name: string; phone: string; note?: string }) => {
    triggerHaptic('selection');
    setPicked({ name: contact.name, phone: contact.phone });
    setPhone('');
    setTouched(false);
    // The shop name is what shows in your referrals list; prefill it from the contact.
    setShopName(contact.note ?? contact.name);
    setContactsOpen(false);
  };

  const typeInstead = () => {
    setPicked(null);
    setShopName('');
    setContactsOpen(false);
  };

  const openExternal = async (target: InviteChannel) => {
    if (Platform.OS === 'web' || !local) return;
    const text = encodeURIComponent(buildInviteMessage(target, me.name, link));
    const url = target === 'whatsapp' ? `whatsapp://send?phone=977${local}&text=${text}` : `sms:+977${local}${Platform.OS === 'ios' ? '&' : '?'}body=${text}`;
    try {
      await Linking.openURL(url);
    } catch {
      // Prototype: carry on to the confirmation either way.
    }
  };

  const send = async (target: InviteChannel) => {
    if (!ready) return;
    await openExternal(target);
    setSentWith(target);
  };

  // The app can't see the message leave WhatsApp, so it asks. The referral only exists once confirmed.
  const confirmSent = () => {
    if (!local || !sentWith) return;
    dispatch({ type: 'INVITE', id: pendingId, phone: local, channel: sentWith, sellerName: sellerName || undefined, shopName: shopName.trim() || undefined });
    triggerHaptic('success');
    setLastSent({ name: recipient, invitedAt: now().toISOString() });
    setSentWith(null);
    setPhase('success');
  };

  const reset = () => {
    setPicked(null);
    setPhone('');
    setShopName('');
    setTouched(false);
    setLastSent(null);
    setPhase('form');
  };

  const header = <ScreenHeader title="Invite a seller" onBack={nav.pop} />;

  if (phase === 'success' && lastSent) {
    const deadline = new Date(new Date(lastSent.invitedAt).getTime() + TRACKING_DAYS * 86_400_000).toISOString();
    return (
      <>
        {header}
        <ScreenBody
          testID="invite-success"
          centered
          footer={
            <>
              <Button label="Done" onPress={nav.pop} testID="invite-done" />
              {dailyLimit.reached ? null : (
                <Button label="Invite another seller" variant="ghost" size="md" onPress={reset} testID="invite-another" />
              )}
            </>
          }
        >
          <Appear duration={260} distance={8} scaleFrom={0.96} style={styles.state}>
            <View style={[styles.stateIcon, { backgroundColor: colors.accentSuccessContainer }]}>
              <CircleCheck size={34} color={colors.accentSuccess} strokeWidth={1.75} />
            </View>
            <ChatText style={styles.heading} accessibilityRole="header">
              {lastSent.name ? `Invite sent to ${lastSent.name}` : 'Invite sent'}
            </ChatText>
            <ChatText variant="body" color="textSecondary" style={styles.center} testID="invite-sent-note">
              They have until {formatShortDate(deadline)} to join. You earn {formatNpr(REWARD_AMOUNT)} once their store is approved.
            </ChatText>
          </Appear>
        </ScreenBody>
      </>
    );
  }

  if (dailyLimit.reached) {
    return (
      <>
        {header}
        <ScreenBody
          testID="invite-limit"
          centered
          footer={
            <>
              <Button label="Track my referrals" onPress={() => nav.replace({ name: 'referrals' })} testID="limit-referrals" />
              <Button label="Back to Refer & Earn" variant="ghost" size="md" onPress={nav.pop} />
            </>
          }
        >
          <View style={styles.state}>
            <View style={[styles.stateIcon, { backgroundColor: colors.accentWarningContainer }]}>
              <TimerOff size={32} color={colors.accentWarning} strokeWidth={1.75} />
            </View>
            <ChatText style={styles.heading} accessibilityRole="header">
              You&apos;ve sent {DAILY_INVITE_LIMIT} invites today
            </ChatText>
            <ChatText variant="body" color="textSecondary" style={styles.center}>
              You can invite more sellers tomorrow. Invites reset at midnight.
            </ChatText>
          </View>
        </ScreenBody>
      </>
    );
  }

  const limitNote =
    dailyLimit.remaining <= 1 ? 'Last invite left today' : `${dailyLimit.remaining} of ${dailyLimit.limit} invites left today`;

  return (
    <>
      {header}
      <ScreenBody
        testID="invite-form"
        footer={
          <>
            {whatsapp ? (
              <Button label="Send on WhatsApp" icon={Send} onPress={() => send('whatsapp')} disabled={!ready} testID="send-invitation" />
            ) : null}
            <Button
              label="Send by SMS"
              icon={whatsapp ? undefined : MessageCircle}
              variant={whatsapp ? 'ghost' : 'primary'}
              size={whatsapp ? 'md' : 'lg'}
              onPress={() => send('sms')}
              disabled={!ready}
              testID={whatsapp ? 'send-sms' : 'send-invitation'}
            />
            <ChatText variant="caption" color={dailyLimit.remaining <= 1 ? 'accentWarning' : 'textSecondary'} style={styles.center}>
              {limitNote}
            </ChatText>
          </>
        }
      >
        <View style={styles.headingGroup}>
          <ChatText style={styles.heading} accessibilityRole="header">
            Who are you inviting?
          </ChatText>
          <ChatText variant="body" color="textSecondary">
            You earn {formatNpr(REWARD_AMOUNT)} once their store is approved on Briz.
          </ChatText>
        </View>

        {picked ? (
          // The chosen person, changeable in one tap.
          <Appear duration={200} distance={0} scaleFrom={0.97}>
            <PressableScale
              onPress={openContacts}
              accessibilityRole="button"
              accessibilityLabel={`${picked.name}, ${groupPhone(picked.phone)}. Change`}
              testID="invite-picked"
              style={styles.picked}
              pressedStyle={styles.pressedCard}
            >
              <View style={styles.avatar}>
                <ChatText variant="titleSmall" color="accentPrimary">
                  {initials(picked.name)}
                </ChatText>
              </View>
              <View style={styles.flex}>
                <ChatText variant="titleSmall" numberOfLines={1}>
                  {picked.name}
                </ChatText>
                <ChatText variant="bodyXSmall" color="textSecondary">
                  +977 {groupPhone(picked.phone)}
                </ChatText>
              </View>
              <ChatText variant="labelMedium" color="accentPrimary">
                Change
              </ChatText>
            </PressableScale>
          </Appear>
        ) : (
          <>
            {/* Contacts is how most people start, so it gets a full row. */}
            <PressableScale
              onPress={openContacts}
              accessibilityRole="button"
              accessibilityLabel="Choose from contacts"
              testID="choose-contacts"
              style={styles.contactsCard}
              pressedStyle={styles.pressedCard}
            >
              <View style={styles.tile}>
                <BookUser size={20} color={colors.accentPrimary} strokeWidth={1.75} />
              </View>
              <View style={styles.flex}>
                <ChatText variant="titleSmall">Choose from contacts</ChatText>
                <ChatText variant="bodyXSmall" color="textSecondary">
                  Briz only uses the number you pick
                </ChatText>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
            </PressableScale>

            {contactsDenied ? (
              <Notice tone="warning" title="Contacts access is off" message="Turn it on in Settings, or type the number below." testID="contacts-denied" />
            ) : null}

            <View style={styles.or} aria-hidden>
              <View style={styles.rule} />
              <ChatText variant="bodyXSmall" color="textSecondary">
                or enter a number
              </ChatText>
              <View style={styles.rule} />
            </View>

            <Field
              label="Mobile number"
              value={phone}
              onChangeText={(text) => setPhone(text.replace(/[^\d+\s-]/g, ''))}
              onBlur={() => setTouched(true)}
              placeholder="98XXXXXXXX"
              prefix="+977"
              keyboardType="phone-pad"
              maxLength={16}
              autoComplete="tel"
              error={phoneError}
              testID="invite-phone"
            />
          </>
        )}

        {/* Problems with the number, shown as soon as it's complete. */}
        {status ? (
          <Appear duration={DURATION.crossfade} distance={0} key={blocked?.reason}>
            <View
              style={[styles.status, { backgroundColor: status.tone === 'info' ? colors.accentPrimaryContainer : colors.accentDangerContainer }]}
              accessibilityLiveRegion="polite"
              testID={`invite-status-${blocked?.reason}`}
            >
              {status.tone === 'info' ? (
                <Info size={18} color={colors.accentPrimary} strokeWidth={2} />
              ) : (
                <CircleAlert size={18} color={colors.accentDanger} strokeWidth={2} />
              )}
              <View style={styles.flex}>
                <ChatText variant="titleSmall">{status.title}</ChatText>
                {status.body ? (
                  <ChatText variant="bodyXSmall" color="textSecondary">
                    {status.body}
                  </ChatText>
                ) : null}
              </View>
              {existing ? (
                <Pressable
                  onPress={() => nav.push({ name: 'detail', id: existing.id })}
                  accessibilityRole="button"
                  accessibilityLabel="View referral"
                  hitSlop={10}
                  testID="view-existing-referral"
                  style={({ pressed }) => [styles.viewLink, pressed && styles.dim]}
                >
                  <ChatText variant="labelMedium" color="accentPrimary">
                    View
                  </ChatText>
                  <ChevronRight size={14} color={colors.accentPrimary} strokeWidth={2.25} />
                </Pressable>
              ) : null}
            </View>
          </Appear>
        ) : null}

        {ready ? (
          <Appear duration={220} distance={6} style={styles.readyGroup}>
            <Field
              label="Shop name"
              optional
              value={shopName}
              onChangeText={setShopName}
              placeholder="e.g. Ram's Store"
              autoCapitalize="words"
              hint="Shown in your referrals list"
              testID="invite-shop-name"
            />
            <View style={styles.preview} testID="message-preview">
              <ChatText variant="bodyXSmall" color="textSecondary">
                What {recipient ?? 'they'} will receive
              </ChatText>
              <View style={styles.bubble}>
                <ChatText variant="bodySmall" selectable>
                  {previewParts[0]}
                  <ChatText variant="bodySmall" color="accentPrimary">
                    {link}
                  </ChatText>
                  {previewParts[1]}
                </ChatText>
              </View>
            </View>
          </Appear>
        ) : null}
      </ScreenBody>

      <Sheet visible={contactsOpen} title="Choose a contact" onClose={() => setContactsOpen(false)} testID="contacts-sheet">
        <Field label="Search contacts" value={query} onChangeText={setQuery} placeholder="Name or number" testID="contacts-search" />
        <View>
          {contacts.map((contact) => {
            const invited = invitedPhones.has(contact.phone);
            return (
              <Pressable
                key={contact.phone}
                onPress={invited ? undefined : () => pick(contact)}
                disabled={invited}
                accessibilityRole="button"
                accessibilityState={{ disabled: invited }}
                accessibilityLabel={`${contact.name}, ${groupPhone(contact.phone)}${invited ? ', already invited' : ''}`}
                testID={`contact-${contact.phone}`}
                style={({ pressed }) => [styles.contactRow, invited && styles.dim, pressed && styles.rowPressed]}
              >
                <View style={styles.avatar}>
                  <ChatText variant="titleSmall" color="accentPrimary">
                    {initials(contact.name)}
                  </ChatText>
                </View>
                <View style={styles.flex}>
                  <ChatText variant="titleSmall" numberOfLines={1}>
                    {contact.name}
                  </ChatText>
                  <ChatText variant="bodyXSmall" color="textSecondary">
                    +977 {groupPhone(contact.phone)}
                  </ChatText>
                </View>
                {invited ? (
                  <View style={styles.tag}>
                    <ChatText variant="labelSmall" color="textSecondary">
                      Already invited
                    </ChatText>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
          {contacts.length === 0 ? (
            <ChatText variant="bodySmall" color="textSecondary" style={styles.empty}>
              No contacts match &ldquo;{query}&rdquo;
            </ChatText>
          ) : null}
        </View>
        <ChatText variant="bodyXSmall" color="textSecondary">
          Briz only uses the number you pick. Your contacts are never uploaded.
        </ChatText>
        {picked ? <Button label="Enter a number instead" variant="ghost" size="md" onPress={typeInstead} testID="type-number-instead" /> : null}
      </Sheet>

      {/* After WhatsApp/SMS opens: ask, don't assume. */}
      <Sheet visible={sentWith !== null} title="Did you send the invite?" onClose={() => setSentWith(null)} testID="confirm-sent-sheet">
        <ChatText variant="body" color="textSecondary">
          We opened {sentWith === 'sms' ? 'Messages' : 'WhatsApp'} with your message{recipient ? ` to ${recipient}` : ''}. It counts once you send it.
        </ChatText>
        <View style={styles.sheetActions}>
          <Button label="Yes, I sent it" onPress={confirmSent} testID="confirm-sent" />
          <Button
            label={`Open ${sentWith === 'sms' ? 'Messages' : 'WhatsApp'} again`}
            variant="outline"
            onPress={() => (sentWith ? openExternal(sentWith) : undefined)}
            testID="reopen-app"
          />
          <Button label="Not now" variant="ghost" size="md" onPress={() => setSentWith(null)} testID="not-sent" />
        </View>
      </Sheet>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { textAlign: 'center' },
    dim: { opacity: 0.5 },
    headingGroup: { gap: theme.spacing.xs },
    heading: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 26,
      lineHeight: 32,
      letterSpacing: -0.5,
      color: theme.colors.textPrimary,
    },
    contactsCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.outline,
    },
    picked: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      padding: theme.spacing.md,
      paddingRight: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.accentPrimary,
    },
    pressedCard: { backgroundColor: theme.colors.surfaceContainer },
    tile: {
      width: 40,
      height: 40,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.accentPrimaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: theme.colors.accentPrimaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    or: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.outline },
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      padding: theme.spacing.md,
      borderRadius: theme.radius.lg,
    },
    viewLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    readyGroup: { gap: theme.spacing.xl },
    preview: { gap: theme.spacing.sm },
    bubble: {
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderBottomLeftRadius: theme.radius.xs,
      backgroundColor: theme.isDark ? '#1E3A2B' : '#DCF8C6',
    },
    contactRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outline,
    },
    rowPressed: { backgroundColor: theme.colors.surfaceContainer },
    tag: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: theme.colors.surfaceContainer,
    },
    empty: { paddingVertical: theme.spacing.lg, textAlign: 'center' },
    sheetActions: { gap: theme.spacing.sm, marginTop: theme.spacing.sm },
    state: { alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.lg },
    stateIcon: {
      width: 72,
      height: 72,
      borderRadius: 36,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: theme.spacing.sm,
    },
  });
