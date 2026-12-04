import * as Clipboard from 'expo-clipboard';
import { Bell, Check, ChevronRight, Copy, Link2, ScrollText, ShieldCheck, Store, UserPlus, Wallet, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { ShopIllustration } from '../../components/referral/cards';
import { FaqList, Group, Row, type FaqItem } from '../../components/referral/clean';
import { HeroBackdrop } from '../../components/referral/HeroBackdrop';
import { AnimatedProgress, Appear, DURATION, PressableScale } from '../../components/referral/motion';
import { Button, CONTENT_MAX_WIDTH, IconButton, ScreenHeader } from '../../components/referral/primitives';
import { HERO_GLASS, HERO_TEXT_SECONDARY } from '../../components/referral/theme';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import { referralLink } from '../../utils/referralModel';
import { DAILY_INVITE_LIMIT, PAYOUT_MINIMUM, REWARD_AMOUNT, TRACKING_DAYS, formatNpr } from '../../utils/referralRules';
import { useReferralNav } from './navigation';
import { useReferralStore } from './ReferralStore';

const HERO_TAIL = 8;
const COPIED_MS = 1800;
const HEADER_HEIGHT = 60;

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Link2, title: 'Invite a seller', body: 'Send an invitation to a seller you know.' },
  { icon: ShieldCheck, title: 'Seller gets approved', body: 'The seller joins Briz and completes the required verification.' },
  { icon: Wallet, title: 'Earn NPR 200', body: 'You receive NPR 200 once the seller is approved.' },
];

const FAQ: FaqItem[] = [
  {
    question: `When do I get my ${formatNpr(REWARD_AMOUNT)}?`,
    answer: `As soon as Briz approves the seller's store. Sellers who are still joining or in review don't earn a reward yet.`,
  },
  {
    question: 'How long does a seller have to join?',
    answer: `${TRACKING_DAYS} days from your invite. If they don't join in time, the invite expires and you can invite them again.`,
  },
  {
    question: 'When can I withdraw my earnings?',
    answer: `Once you've earned ${formatNpr(PAYOUT_MINIMUM)} or more. Withdrawals go to an eSewa, Khalti or bank account in your name.`,
  },
  {
    question: 'Who can I invite?',
    answer: "Any shop owner who isn't on Briz yet and hasn't been invited by someone else. You can't refer yourself or your own accounts.",
  },
  {
    question: 'Is there a limit?',
    answer: `You can send up to ${DAILY_INVITE_LIMIT} invites a day. There's no limit on how much you can earn.`,
  },
];

/**
 * Screen 1 — Refer & Earn Home.
 * Five sections in order: Hero, Earnings Showcase, How it works, Terms & Conditions,
 * and sticky Main Actions (Invite seller + My referrals).
 */
export function DashboardScreen() {
  const nav = useReferralNav();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { me, myReferrals, earnings, eligibility, unreadCount } = useReferralStore();

  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const link = referralLink(me.code);
  const { width } = useWindowDimensions();
  const [heroBottom, setHeroBottom] = useState(0);
  const topOffset = insets.top + HEADER_HEIGHT;
  const backdropHeight = heroBottom > 0 ? topOffset + heroBottom + HERO_TAIL : 0;

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  // Crossfade from light-on-blue header over the hero to the standard sticky Briz header.
  const stickyOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [60, 140], [0, 1], Extrapolation.CLAMP),
  }));
  const heroHeaderOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [40, 110], [1, 0], Extrapolation.CLAMP),
  }));

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );

  const copy = async () => {
    await Clipboard.setStringAsync(link);
    triggerHaptic('success');
    setCopied(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), COPIED_MS);
  };

  const totalEarned = earnings.earned + earnings.processing + earnings.paid;
  const progressCaption = eligibility.eligible
    ? 'Ready for payout'
    : totalEarned === 0
      ? `Earn ${formatNpr(REWARD_AMOUNT)} for each approved store`
      : `${formatNpr(eligibility.remaining)} more to unlock payout`;

  return (
    <View style={styles.root}>
      <Animated.ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.scroll, { paddingTop: topOffset }]}
        onScroll={onScroll}
        scrollEventThrottle={16}
        testID={myReferrals.length === 0 ? 'dashboard-empty' : 'dashboard'}
      >
        <HeroBackdrop width={width} height={backdropHeight} focusY={topOffset + (myReferrals.length === 0 ? 64 : 52)} />

        <View style={styles.inner}>
          {/* Section 1 — Hero: what it is, and what you've made so far */}
          <View style={styles.hero} onLayout={(event) => setHeroBottom(event.nativeEvent.layout.y + event.nativeEvent.layout.height)}>
            <Appear delay={0} duration={280} distance={6} scaleFrom={0.94}>
              <ShopIllustration size={myReferrals.length === 0 ? 120 : 96} palette="hero" />
            </Appear>

            <Appear delay={40} duration={300} distance={8} style={styles.headline}>
              <View accessible accessibilityRole="header" accessibilityLabel={`Earn ${formatNpr(REWARD_AMOUNT)} for every seller you bring to Briz.`} style={styles.headlineText}>
                <View style={styles.headlineRow}>
                  <ChatText style={styles.display}>Earn</ChatText>
                  <View style={styles.amountChip}>
                    <ChatText style={styles.display}>{formatNpr(REWARD_AMOUNT)}</ChatText>
                  </View>
                </View>
                <ChatText style={[styles.display, styles.center]}>{'for every seller\nyou bring to Briz.'}</ChatText>
              </View>
              <ChatText variant="body" style={[styles.center, styles.onHero, styles.subtitle]}>
                Invite a local seller. You earn once Briz approves their store.
              </ChatText>
            </Appear>

            {/* Earnings, frosted on the hero. Opens My referrals. */}
            <Appear delay={80} duration={300} distance={8} style={styles.stretch}>
              <PressableScale
                onPress={() => nav.push({ name: 'referrals' })}
                accessibilityRole="button"
                accessibilityLabel={`Waiting for payout: ${formatNpr(earnings.earned)}. ${progressCaption}. Open My referrals.`}
                testID="dashboard-earnings"
                style={styles.glassCard}
                pressedStyle={styles.glassPressed}
                scaleTo={0.985}
              >
                <View>
                  <View style={styles.glassTop}>
                    <ChatText variant="bodySmall" style={[styles.onHero, styles.flex]}>
                      Waiting for payout
                    </ChatText>
                    <ChatText variant="labelMedium" style={styles.onHero}>
                      My referrals
                    </ChatText>
                    <ChevronRight size={16} color={HERO_TEXT_SECONDARY} strokeWidth={2.25} />
                  </View>
                  <ChatText style={styles.earnAmount}>{formatNpr(earnings.earned)}</ChatText>
                </View>
                <AnimatedProgress
                  progress={Math.min(1, earnings.earned / PAYOUT_MINIMUM)}
                  color={eligibility.eligible ? colors.accentSuccess : colors.textOnAccent}
                  trackColor={HERO_GLASS.track}
                  height={6}
                  accessibilityLabel={progressCaption}
                />
                <View style={styles.glassFoot}>
                  <ChatText variant="bodyXSmall" numberOfLines={1} style={[styles.onHero, styles.flex]}>
                    {progressCaption}
                  </ChatText>
                  {earnings.paid > 0 ? (
                    <ChatText variant="bodyXSmall" style={[styles.onHero, styles.tabular]}>
                      {formatNpr(earnings.paid)} paid
                    </ChatText>
                  ) : null}
                </View>
              </PressableScale>
            </Appear>
          </View>

          {/* Section 2 — Your invite link */}
          <View style={styles.section}>
            <ChatText variant="titleLarge" accessibilityRole="header">
              Your invite link
            </ChatText>
            <View style={styles.linkCard} testID="invite-link-card">
              <View style={styles.linkText}>
                <Store size={16} color={colors.textSecondary} strokeWidth={1.75} />
                <ChatText variant="bodySmall" numberOfLines={1} selectable style={styles.flex}>
                  {link.replace('https://', '')}
                </ChatText>
              </View>
              <PressableScale
                onPress={copy}
                accessibilityRole="button"
                accessibilityLabel={copied ? 'Link copied' : 'Copy referral link'}
                accessibilityLiveRegion="polite"
                testID="copy-link"
                style={[styles.copyBtn, copied && styles.copiedBtn]}
              >
                <Appear key={copied ? 'done' : 'copy'} duration={DURATION.crossfade} distance={0} scaleFrom={0.92} style={styles.copyInner}>
                  {copied ? (
                    <Check size={15} color={colors.accentSuccess} strokeWidth={2.5} />
                  ) : (
                    <Copy size={15} color={colors.accentPrimary} strokeWidth={2} />
                  )}
                  <ChatText variant="labelMedium" color={copied ? 'accentSuccess' : 'accentPrimary'}>
                    {copied ? 'Copied' : 'Copy'}
                  </ChatText>
                </Appear>
              </PressableScale>
            </View>
            <ChatText variant="bodyXSmall" color="textSecondary">
              This link tracks your referral · Code {me.code}
            </ChatText>
          </View>

          {/* Section 3 — How it works */}
          <View style={styles.section}>
            <ChatText variant="titleLarge" accessibilityRole="header">
              How it works
            </ChatText>
            <View style={styles.steps}>
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <View key={step.title} style={styles.step} accessible accessibilityLabel={`Step ${index + 1}, ${step.title}. ${step.body}`}>
                    <View style={styles.stepIcon}>
                      <Icon size={20} color={colors.accentPrimary} strokeWidth={1.75} />
                    </View>
                    <View style={styles.flex}>
                      <ChatText variant="titleSmall">{step.title}</ChatText>
                      <ChatText variant="bodyXSmall" color="textSecondary">
                        {step.body}
                      </ChatText>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Section 3b — FAQ: the questions people ask before inviting */}
          <View style={styles.section}>
            <ChatText variant="titleLarge" accessibilityRole="header">
              FAQ
            </ChatText>
            <FaqList items={FAQ} testID="dashboard-faq" />
          </View>

          {/* Section 4 — Terms & Conditions */}
          <View style={styles.section}>
            <Group title="Terms & Conditions">
              <Row
                icon={ScrollText}
                label="Read terms & conditions"
                caption="Reward rules, tracking period, and eligibility"
                onPress={() => nav.push({ name: 'terms' })}
                testID="link-terms"
                last
              />
            </Group>
          </View>
        </View>
      </Animated.ScrollView>

      {/* Transparent light-on-blue header over hero */}
      <Animated.View style={[styles.headerLayer, heroHeaderOpacity]}>
        <ScreenHeader
          title=""
          transparent
          tintColor={colors.textOnAccent}
          onBack={nav.pop}
          right={
            <IconButton
              icon={Bell}
              label="Notifications"
              color={colors.textOnAccent}
              onHero
              badge={unreadCount || undefined}
              onPress={() => nav.push({ name: 'notifications' })}
              testID="open-notifications"
            />
          }
        />
      </Animated.View>

      {/* Sticky Briz header when scrolled past hero */}
      <Animated.View style={[styles.headerLayer, styles.stickyHeader, stickyOpacity]}>
        <ScreenHeader
          title="Refer & Earn"
          onBack={nav.pop}
          right={
            <IconButton
              icon={Bell}
              label="Notifications"
              badge={unreadCount || undefined}
              onPress={() => nav.push({ name: 'notifications' })}
            />
          }
        />
      </Animated.View>

      {/* Section 5 — Main Actions */}
      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
        <View style={styles.footerInner}>
          <View style={styles.secondaryAction}>
            <Button
              label={myReferrals.length > 0 ? `My referrals (${myReferrals.length})` : 'My referrals'}
              variant="outline"
              onPress={() => nav.push({ name: 'referrals' })}
              testID="link-referrals"
            />
          </View>
          <View style={styles.primaryAction}>
            <Button
              label="Invite seller"
              icon={UserPlus}
              onPress={() => nav.push({ name: 'invite' })}
              testID={myReferrals.length === 0 ? 'invite-first' : 'dashboard-invite'}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.colors.background },
    flex: { flex: 1 },
    center: { textAlign: 'center' },
    tabular: { fontVariant: ['tabular-nums'] },
    onHero: { color: HERO_TEXT_SECONDARY },
    headerLayer: { position: 'absolute', top: 0, left: 0, right: 0 },
    stickyHeader: { backgroundColor: theme.colors.background },
    scroll: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.xxxl },
    inner: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: theme.spacing.xxl },
    stretch: { alignSelf: 'stretch' },
    hero: { alignItems: 'center', gap: theme.spacing.xl, paddingTop: theme.spacing.xs, paddingBottom: theme.spacing.xxl },
    headline: { alignItems: 'center', gap: theme.spacing.md, paddingHorizontal: theme.spacing.xs },
    subtitle: { maxWidth: 300 },
    headlineText: { alignItems: 'center', gap: theme.spacing.xs },
    headlineRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    display: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 28,
      lineHeight: 34,
      letterSpacing: -0.6,
      color: theme.colors.textOnAccent,
    },
    amountChip: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
      borderRadius: theme.radius.md,
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
      borderWidth: 1,
      borderColor: HERO_GLASS.border,
    },
    glassCard: {
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      backgroundColor: HERO_GLASS.background,
      borderWidth: 1,
      borderColor: HERO_GLASS.border,
    },
    glassPressed: { backgroundColor: HERO_GLASS.pressed },
    glassTop: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    glassFoot: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    earnAmount: {
      fontFamily: theme.typography.display.fontFamily,
      fontSize: 32,
      lineHeight: 38,
      letterSpacing: -0.7,
      fontVariant: ['tabular-nums'],
      color: theme.colors.textOnAccent,
    },
    linkCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      padding: 6,
      paddingLeft: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.outline,
    },
    linkText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    copyBtn: {
      minHeight: 40,
      minWidth: 88,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.accentPrimaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    copiedBtn: { backgroundColor: theme.colors.accentSuccessContainer },
    copyInner: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    section: { gap: theme.spacing.md },
    steps: { gap: theme.spacing.lg },
    step: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
    stepIcon: {
      width: 40,
      height: 40,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.accentPrimaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footer: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
      backgroundColor: theme.colors.background,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outline,
    },
    footerInner: {
      width: '100%',
      maxWidth: CONTENT_MAX_WIDTH,
      alignSelf: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    secondaryAction: { flex: 1 },
    primaryAction: { flex: 1.25 },
  });
