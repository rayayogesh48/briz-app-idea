import { Check, FlaskConical, LayoutDashboard, Monitor, Palette, Smartphone, Wallet } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInRight, SlideOutRight, useReducedMotion } from 'react-native-reanimated';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { ListRow, Sheet } from '../../components/referral/primitives';
import { DEMO_TEST_NUMBERS, REFERRAL_PRESETS, type ReferralPresetId } from '../../mocks/referral';
import { DURATION, EASE_DRAWER, EASE_OUT } from '../../components/referral/motion';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { ComponentLibraryScreen } from './ComponentLibraryScreen';
import { DashboardScreen } from './DashboardScreen';
import { HowItWorksScreen, NotificationsScreen, TermsScreen } from './InfoScreens';
import { InviteScreen } from './InviteScreen';
import { ReferralNavContext, type ReferralNav, type ReferralRoute } from './navigation';
import { PayoutDetailsScreen } from './PayoutDetailsScreen';
import { PayoutDetailsScreenV2 } from './PayoutDetailsScreenV2';
import { PayoutMethodScreen } from './PayoutMethodScreen';
import { PayoutMethodScreenV2 } from './PayoutMethodScreenV2';
import { ReferralsScreenV2 } from './ReferralsScreenV2';
import { WithdrawScreen } from './WithdrawScreen';
import { ReferralsScreen } from './ReferralsScreen';
import { useReferralStore } from './ReferralStore';
import { SellerExperienceScreen } from './SellerExperienceScreen';

export interface ReferralAppProps {
  /** Screen to open on top of the dashboard (e.g. the invite form from the banner CTA). */
  initialRoute?: ReferralRoute;
  onExit: () => void;
  onOpenAdmin: () => void;
}

const PUSH = SlideInRight.duration(DURATION.pushEnter).easing(EASE_DRAWER);
const POP = SlideOutRight.duration(DURATION.popExit).easing(EASE_OUT);
const FADE_IN = FadeIn.duration(DURATION.crossfade);
const FADE_OUT = FadeOut.duration(DURATION.crossfade);

/**
 * Every state of the money screens, one tap each: loads the scenario that
 * produces it and opens the screen.
 */
const PREVIEW_STATES: readonly { screen: string; states: readonly { label: string; preset: ReferralPresetId; route: ReferralRoute }[] }[] = [
  {
    screen: 'My referrals',
    states: [
      { label: 'First time · below NPR 500', preset: 'first-below', route: { name: 'referrals' } },
      { label: 'First time · ready', preset: 'first-ready', route: { name: 'referrals' } },
      { label: 'Has history', preset: 'sample', route: { name: 'referrals' } },
      { label: 'Withdrawal pending', preset: 'processing', route: { name: 'referrals' } },
      { label: 'Pending + NPR 600 ready', preset: 'pending-ready', route: { name: 'referrals' } },
      { label: 'Last one rejected', preset: 'rejected', route: { name: 'referrals' } },
      { label: 'All seven outcomes', preset: 'closed', route: { name: 'referrals' } },
      { label: 'No referrals', preset: 'empty', route: { name: 'referrals' } },
    ],
  },
  {
    screen: 'Referral detail',
    states: [
      { label: 'Invited', preset: 'closed', route: { name: 'detail', id: 'ref-nabin' } },
      { label: 'Invited · app installed', preset: 'sample', route: { name: 'detail', id: 'ref-sita' } },
      { label: 'Joined', preset: 'sample', route: { name: 'detail', id: 'ref-mina' } },
      { label: 'Under review', preset: 'sample', route: { name: 'detail', id: 'ref-ram' } },
      { label: 'Verified · reward earned', preset: 'sample', route: { name: 'detail', id: 'ref-hari' } },
      { label: 'Verified · reward processing', preset: 'processing', route: { name: 'detail', id: 'ref-hari' } },
      { label: 'Verified · reward paid', preset: 'sample', route: { name: 'detail', id: 'ref-gita' } },
      { label: 'Verified · reward cancelled', preset: 'closed', route: { name: 'detail', id: 'ref-suman' } },
      { label: 'Not approved', preset: 'closed', route: { name: 'detail', id: 'ref-bikash' } },
      { label: 'Expired', preset: 'closed', route: { name: 'detail', id: 'ref-krishna' } },
      { label: 'Not eligible', preset: 'closed', route: { name: 'detail', id: 'ref-laxmi' } },
    ],
  },
  {
    screen: 'Withdraw (payout request)',
    states: [
      { label: 'First time · empty form', preset: 'first-ready', route: { name: 'withdraw' } },
      { label: 'Saved details', preset: 'withdraw-choice', route: { name: 'withdraw', from: 'history' } },
      { label: 'Choose amount', preset: 'withdraw-choice', route: { name: 'withdraw', from: 'history' } },
      { label: 'Not enough yet', preset: 'sample', route: { name: 'withdraw', from: 'history' } },
      { label: 'Already pending', preset: 'processing', route: { name: 'withdraw', from: 'history' } },
      { label: 'Pending + NPR 600 ready', preset: 'pending-ready', route: { name: 'withdraw', from: 'history' } },
    ],
  },
  {
    screen: 'Withdrawal history',
    states: [
      { label: 'Can withdraw', preset: 'withdraw-choice', route: { name: 'payoutDetails' } },
      { label: 'Below minimum', preset: 'sample', route: { name: 'payoutDetails' } },
      { label: 'Pending + rejected', preset: 'processing', route: { name: 'payoutDetails' } },
      { label: 'Pending + NPR 600 ready', preset: 'pending-ready', route: { name: 'payoutDetails' } },
      { label: 'Rejected', preset: 'rejected', route: { name: 'payoutDetails' } },
      { label: 'Successful history', preset: 'paid', route: { name: 'payoutDetails' } },
    ],
  },
];

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function routeKey(route: ReferralRoute, index: number): string {
  const idPart = 'id' in route ? route.id : '';
  const phonePart = 'phone' in route && route.phone ? route.phone : '';
  return `${index}-${route.name}-${idPart}-${phonePart}`;
}

/** Which design of the money screens (My referrals, Withdrawals, Payout account) to show. */
export type DesignVersion = 'v1' | 'v2';

function renderRoute(route: ReferralRoute, version: DesignVersion) {
  const v2 = version === 'v2';
  switch (route.name) {
    case 'dashboard':
      return <DashboardScreen />;
    case 'invite':
      return <InviteScreen initialPhone={route.phone} initialSellerName={route.sellerName} initialShopName={route.shopName} />;
    case 'referrals':
      return v2 ? <ReferralsScreenV2 /> : <ReferralsScreen initialFilter={route.filter} />;
    // Earnings live inside "My referrals" as its second tab.
    case 'detail':
      // Referral detail is a sheet over My referrals.
      return <ReferralsScreenV2 openId={route.id} />;
    case 'earnings':
      return v2 ? <ReferralsScreenV2 /> : <ReferralsScreen initialTab="earnings" />;
    case 'payoutMethod':
      return v2 ? <PayoutMethodScreenV2 returnTo={route.returnTo} /> : <PayoutMethodScreen returnTo={route.returnTo} />;
    case 'withdraw':
      return <WithdrawScreen from={route.from} />;
    case 'payoutDetails':
      return v2 ? <PayoutDetailsScreenV2 /> : <PayoutDetailsScreen />;
    case 'notifications':
      return <NotificationsScreen />;
    case 'howItWorks':
      return <HowItWorksScreen />;
    case 'terms':
      return <TermsScreen />;
    case 'seller':
      return <SellerExperienceScreen referralId={route.referralId} />;
    case 'components':
      return <ComponentLibraryScreen />;
  }
}

/**
 * The Refer & Earn flow: embedded inside Briz using the active app theme,
 * with a spatial push/pop stack navigator and a "Prototype" switcher for
 * scenarios and simulated device conditions.
 */
export function ReferralApp(props: ReferralAppProps) {
  return <ReferralStack {...props} />;
}

function ReferralStack({ initialRoute, onExit, onOpenAdmin }: ReferralAppProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const reduceMotion = useReducedMotion();
  const { preset, loadPreset, myReferrals, device, setDevice } = useReferralStore();
  const [stack, setStack] = useState<ReferralRoute[]>(() =>
    initialRoute && initialRoute.name !== 'dashboard' ? [{ name: 'dashboard' }, initialRoute] : [{ name: 'dashboard' }],
  );
  const [demoOpen, setDemoOpen] = useState(false);
  const [version, setVersion] = useState<DesignVersion>('v2');
  // Bumped on every preview jump so the opened screen starts fresh even if it was already open.
  const [epoch, setEpoch] = useState(0);
  // Mirrors the stack for event handlers, so leaving the flow isn't a state update during render.
  const depth = useRef(stack.length);
  useEffect(() => {
    depth.current = stack.length;
  }, [stack.length]);

  const nav = useMemo<ReferralNav>(
    () => ({
      push: (route) => setStack((current) => [...current, route]),
      pop: () => {
        if (depth.current <= 1) onExit();
        else setStack((current) => current.slice(0, -1));
      },
      replace: (route) => setStack((current) => [...current.slice(0, -1), route]),
      resetTo: (route) => setStack(route.name === 'dashboard' ? [route] : [{ name: 'dashboard' }, route]),
      exit: onExit,
      openAdmin: onOpenAdmin,
    }),
    [onExit, onOpenAdmin],
  );

  const go = (route: ReferralRoute) => {
    setDemoOpen(false);
    nav.resetTo(route);
  };
  const invitedReferral = myReferrals.find((referral) => referral.state === 'invited');

  return (
    <ReferralNavContext.Provider value={nav}>
      <View style={styles.root}>
        {/*
          Screens below the top stay mounted, so going back keeps their state. The one just
          beneath stays visible while the new screen slides over it; a pop slides back out the
          same way it came in (spatial consistency), a little faster than the push.
        */}
        {stack.map((route, index) => (
          <Animated.View
            key={index > 0 ? `${epoch}-${routeKey(route, index)}` : routeKey(route, index)}
            entering={index > 0 ? (reduceMotion ? FADE_IN : PUSH) : undefined}
            exiting={reduceMotion ? FADE_OUT : POP}
            style={[styles.layer, index < stack.length - 2 && styles.hidden]}
          >
            {renderRoute(route, version)}
          </Animated.View>
        ))}

        <Pressable
          onPress={() => setDemoOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Prototype scenarios and shortcuts"
          testID="demo-switcher"
          hitSlop={{ top: 8, bottom: 8, left: 16, right: 0 }}
          style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
        >
          <FlaskConical size={14} color={colors.textSecondary} strokeWidth={2} />
        </Pressable>

        <Sheet visible={demoOpen} title="Prototype" onClose={() => setDemoOpen(false)} testID="demo-sheet">
          <ChatText variant="bodyXSmall" color="textSecondary">
            Not part of the app. Jump to any state below, or load a scenario.
          </ChatText>
          <ChatText variant="titleSmall">Preview states</ChatText>
          <View style={styles.previewGroups} testID="preview-states">
            {PREVIEW_STATES.map((group) => (
              <View key={group.screen} style={styles.previewGroup}>
                <ChatText variant="bodyXSmall" color="textSecondary">
                  {group.screen}
                </ChatText>
                <View style={styles.testActions}>
                  {group.states.map((state) => (
                    <Pressable
                      key={state.label}
                      onPress={() => {
                        loadPreset(state.preset);
                        setEpoch((value) => value + 1);
                        go(state.route);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${group.screen}: ${state.label}`}
                      testID={`state-${slug(group.screen)}-${slug(state.label)}`}
                      style={({ pressed }) => [styles.testChip, pressed && styles.pressed]}
                    >
                      <ChatText variant="bodyXSmall">{state.label}</ChatText>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </View>
          <ChatText variant="titleSmall">Scenarios</ChatText>
          <View style={styles.presets}>
            {REFERRAL_PRESETS.map((item) => {
              const selected = item.id === preset;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    loadPreset(item.id);
                    go({ name: 'dashboard' });
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  testID={`preset-${item.id}`}
                  style={[styles.preset, selected && { borderColor: colors.accentPrimary, backgroundColor: colors.accentPrimaryContainer }]}
                >
                  <View style={styles.flex}>
                    <ChatText variant="titleSmall">{item.label}</ChatText>
                    <ChatText variant="bodyXSmall" color="textSecondary">
                      {item.description}
                    </ChatText>
                  </View>
                  {selected ? <Check size={18} color={colors.accentPrimary} strokeWidth={2.5} /> : null}
                </Pressable>
              );
            })}
          </View>
          <ChatText variant="titleSmall">Money screens design</ChatText>
          <View style={styles.testActions} accessibilityRole="radiogroup">
            {(['v2', 'v1'] as const).map((item) => {
              const selected = item === version;
              return (
                <Pressable
                  key={item}
                  onPress={() => setVersion(item)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  testID={`design-${item}`}
                  style={({ pressed }) => [styles.testChip, selected && { backgroundColor: colors.accentPrimaryContainer }, pressed && styles.pressed]}
                >
                  <ChatText variant="bodyXSmall" color={selected ? 'accentPrimary' : 'textPrimary'}>
                    {item === 'v2' ? 'v2 · Wallet' : 'v1 · Classic'}
                  </ChatText>
                </Pressable>
              );
            })}
          </View>
          <ChatText variant="titleSmall">Jump to</ChatText>
          <View style={styles.links}>
            <ListRow icon={LayoutDashboard} title="Refer & Earn home" onPress={() => go({ name: 'dashboard' })} />
            <ListRow icon={Wallet} title="Earnings & withdrawals" onPress={() => go({ name: 'payoutDetails' })} />
            <ListRow
              icon={Smartphone}
              title="Referred seller's experience"
              subtitle={invitedReferral ? `As ${invitedReferral.shopName ?? 'the invited seller'}: invitation → landing → onboarding` : 'Invitation → landing → onboarding'}
              onPress={() => go({ name: 'seller', referralId: invitedReferral?.id })}
              testID="jump-seller"
            />
            <ListRow
              icon={Monitor}
              title="Admin panel (web)"
              subtitle="Referral management and payout queue"
              onPress={() => {
                setDemoOpen(false);
                onOpenAdmin();
              }}
              testID="jump-admin"
            />
            <ListRow icon={Palette} title="Component library" onPress={() => go({ name: 'components' })} testID="jump-components" last />
          </View>

          <ChatText variant="titleSmall">Invite test numbers & device</ChatText>
          <View style={styles.testActions}>
            {DEMO_TEST_NUMBERS.map((entry) => (
              <Pressable
                key={entry.phone}
                onPress={() => {
                  setDemoOpen(false);
                  if (stack[stack.length - 1]?.name === 'invite') nav.replace({ name: 'invite', phone: entry.phone });
                  else nav.resetTo({ name: 'invite', phone: entry.phone });
                }}
                testID={`demo-number-${entry.phone}`}
                style={({ pressed }) => [styles.testChip, pressed && styles.pressed]}
              >
                <ChatText variant="bodyXSmall">{entry.label}</ChatText>
              </Pressable>
            ))}
            <Pressable
              onPress={() => setDevice({ whatsappInstalled: !device.whatsappInstalled })}
              testID="demo-toggle-whatsapp"
              style={({ pressed }) => [styles.testChip, pressed && styles.pressed]}
            >
              <ChatText variant="bodyXSmall">{device.whatsappInstalled ? 'WhatsApp: installed' : 'WhatsApp: not installed'}</ChatText>
            </Pressable>
            <Pressable
              onPress={() => setDevice({ contactsPermission: device.contactsPermission === 'granted' ? 'denied' : 'granted' })}
              testID="demo-toggle-contacts"
              style={({ pressed }) => [styles.testChip, pressed && styles.pressed]}
            >
              <ChatText variant="bodyXSmall">{device.contactsPermission === 'granted' ? 'Contacts: allowed' : 'Contacts: denied'}</ChatText>
            </Pressable>
          </View>
        </Sheet>
      </View>
    </ReferralNavContext.Provider>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.colors.background },
    flex: { flex: 1 },
    hidden: { display: 'none' },
    layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: theme.colors.background },
    // Quiet edge tab tucked below mid-screen row chevrons and clear of sticky footers.
    fab: {
      position: 'absolute',
      right: 0,
      bottom: 92,
      alignItems: 'center',
      justifyContent: 'center',
      width: 24,
      height: 36,
      borderTopLeftRadius: theme.radius.md,
      borderBottomLeftRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceContainer,
      borderWidth: 1,
      borderRightWidth: 0,
      borderColor: theme.colors.outline,
      opacity: 0.9,
    },
    pressed: { opacity: 0.7 },
    presets: { gap: theme.spacing.md },
    previewGroups: { gap: theme.spacing.lg },
    previewGroup: { gap: theme.spacing.sm },
    preset: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderColor: theme.colors.outline,
    },
    links: { marginHorizontal: -theme.spacing.xl },
    testActions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
    testChip: {
      minHeight: 34,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
  });
