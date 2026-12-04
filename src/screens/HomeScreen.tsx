import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Bell, ChevronRight, Gift, LogIn, MessagesSquare, Search, ShoppingBag, Store, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type ViewStyle,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Extrapolation,
  FadeInDown,
  FadeOutUp,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ChatText, StatusBadge, ThemeProvider, formatMoney, useTheme, useThemedStyles, type Theme } from '..';
import {
  LocationPickerSheet,
  type DetectionOutcome,
  type LocationPickerPreset,
} from '../components/location/LocationPickerSheet';
import { LocationSelector } from '../components/location/LocationSelector';
import { ReferralHomeBanner } from '../components/referral/cards';
import { referralTheme } from '../components/referral/theme';
import { useSelectedLocation } from '../location/LocationProvider';
import {
  EXPLORATIONS,
  HOME_CATEGORIES,
  RECENTLY_VIEWED,
  SEARCH_HINTS,
  type Exploration,
  type HomeProduct,
} from '../mocks/home';
import { HOME_LOCATION, LONG_ADDRESS_LOCATION, THAMEL_LOCATION, WORK_LOCATION } from '../mocks/locations';
import * as assets from './home/homeAssets';
import {
  LocationPreviewControl,
  getHeadline,
  type AppBarStyle,
  type HeadlineId,
  type LocationPreviewId,
} from './home/LocationPreviewControl';
import { useOptionalReferralStore } from './referral/ReferralStore';
import { CallbackToast, useCallbackToast } from './shared/CallbackToast';

/** Screens of the chat module the home page can open. */
export type ChatModuleEntry = 'states' | 'gallery' | 'chats' | 'playground';

/** Seller onboarding prototype screens the home page can open. */
export type OnboardingEntry = 'flow' | 'settings' | 'admin';

/** Where the Refer & Earn banners lead: the dashboard, or straight to the invite form. */
export type ReferralEntry = 'dashboard' | 'invite';

export interface HomeScreenProps {
  onOpenChatModule: (entry: ChatModuleEntry) => void;
  onOpenReferral?: (entry: ReferralEntry) => void;
  /** Opens the seller login & onboarding prototype, its Store Settings, or the internal seller view. */
  onOpenOnboarding?: (entry: OnboardingEntry) => void;
}

/** Refer & Earn entry point (spec §5), with the earnings preview when the program has data. */
function ReferralBanner({ variant, onOpen }: { variant: 'compact' | 'promo'; onOpen: (entry: ReferralEntry) => void }) {
  const store = useOptionalReferralStore();
  const banner = (
    <ReferralHomeBanner
      variant={variant}
      onOpen={() => onOpen('dashboard')}
      onInvite={() => onOpen('invite')}
      earned={store?.earnings.lifetime}
      approved={store?.approvedCount}
    />
  );
  // The promotional card previews the section's dark look, so it stands out on the light home.
  return variant === 'promo' ? <ThemeProvider theme={referralTheme}>{banner}</ThemeProvider> : banner;
}

const PAGE_GUTTER = 16;
const BAR_HEIGHT = 64;
const BAR_PADDING = 8;
/** Blended header: the greeting's height plus the gap under it. This is how far the header collapses. */
const BLEND_GREETING = 44;
const BLEND_BAR = 52;
/** Space kept between the bar and the search field once the greeting has folded away. */
const BLEND_GAP = 8;
const BLEND_SEARCH = 52;
const BLEND_FOOT = 20;
const BLEND_COLLAPSED = BLEND_BAR + BLEND_GAP + BLEND_SEARCH + BLEND_FOOT;
/**
 * The blended header's gradient: brand blue at the top-left, where the text sits, deepening to
 * indigo at the bottom-right. Every stop is at least as dark as the brand blue, so white text
 * keeps its contrast across the whole surface.
 */
const BLEND_GRADIENT = ['#3E63DD', '#3550CB', '#3A3DB4'] as const;
const BLEND_EXPANDED = BLEND_COLLAPSED + BLEND_GREETING;
const CARD_GAP = 8;
const PRODUCT_CARD_WIDTH = 140;
const CATEGORY_COLUMNS = 4;
const SLIDER_DOTS = 5;
/** The signed-in shopper, as the blended header addresses them. */
const FIRST_NAME = 'Ram';
const HINT_INTERVAL_MS = 2200;
/** The featured-star badge colour in the design; it has no token in the chat theme. */
const FEATURED_BADGE = '#FF8904';

const PRODUCT_PHOTOS = {
  creatine: assets.productCreatine,
  speaker: assets.productSpeaker,
  bangle: assets.productBangle,
  chair: assets.productChair,
  coolingPad: assets.productCoolingPad,
} as const;

const EXPLORATION_ICONS: Record<Exploration['id'], LucideIcon> = {
  chat: MessagesSquare,
  location: ShoppingBag,
  referral: Gift,
  onboarding: LogIn,
};

const CHAT_SHORTCUTS: readonly { id: ChatModuleEntry; label: string }[] = [
  { id: 'states', label: 'States' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'chats', label: 'Chats' },
  { id: 'playground', label: 'Playground' },
];

const ONBOARDING_SHORTCUTS: readonly { id: OnboardingEntry; label: string }[] = [
  { id: 'flow', label: 'Onboarding' },
  { id: 'settings', label: 'Store settings' },
  { id: 'admin', label: 'Seller admin' },
];

const TABS = [
  { id: 'home', label: 'Home', icon: assets.tabHome },
  { id: 'requests', label: 'Requests', icon: assets.tabRequests },
  { id: 'chats', label: 'Chats', icon: assets.tabChats },
  { id: 'profile', label: 'Profile', icon: assets.tabProfile },
] as const;

function SectionHeader({ title, onViewAll }: { title: string; onViewAll?: () => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.sectionHeader}>
      <ChatText style={styles.headline} accessibilityRole="header">
        {title}
      </ChatText>
      {onViewAll ? (
        <Pressable
          onPress={onViewAll}
          accessibilityRole="button"
          accessibilityLabel={`View all ${title}`}
          hitSlop={12}
          style={({ pressed }) => [styles.viewAll, pressed && styles.pressed]}
        >
          <ChatText variant="titleSmall" color="accentPrimary">
            View All
          </ChatText>
          <Image source={assets.chevronRight} style={styles.icon20} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** A category icon: one SVG, or the stack of vector layers it is exported as. */
function CategoryIcon({ icon }: { icon: assets.CategoryIconId }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.icon32}>
      {assets.categoryIcons[icon].map(({ source, inset: [top, right, bottom, left] }, index) => (
        <Image
          key={index}
          source={source}
          contentFit="fill"
          style={[styles.layer, { top: `${top}%`, right: `${right}%`, bottom: `${bottom}%`, left: `${left}%` }]}
        />
      ))}
    </View>
  );
}

function ProductCard({ product, onPress }: { product: HomeProduct; onPress: () => void }) {
  const styles = useThemedStyles(createStyles);
  const price = formatMoney(product.price);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${price}${product.distance ? `, ${product.distance} away` : ''}`}
      style={({ pressed }) => [styles.productCard, pressed && styles.pressed]}
    >
      <View style={styles.productImage}>
        <Image source={assets.productBackdrop} contentFit="cover" style={StyleSheet.absoluteFill} />
        {product.photo ? (
          <Image source={PRODUCT_PHOTOS[product.photo]} contentFit="cover" style={StyleSheet.absoluteFill} />
        ) : null}
        {product.featured ? (
          <View style={styles.featuredBadge}>
            <Image source={assets.star} style={styles.icon16} />
          </View>
        ) : null}
        {product.distance ? (
          <View style={styles.distanceBadge}>
            <Image source={assets.mapPin} style={styles.icon12} />
            <ChatText variant="labelSmall" style={styles.distanceText} allowFontScaling={false}>
              {product.distance}
            </ChatText>
          </View>
        ) : null}
      </View>
      <View style={styles.productText}>
        <ChatText variant="bodyXSmall" numberOfLines={2} style={styles.productName}>
          {product.name}
        </ChatText>
        <ChatText variant="labelLarge">{price}</ChatText>
      </View>
    </Pressable>
  );
}

function ProductSection({
  title,
  products,
  notify,
}: {
  title: string;
  products: readonly HomeProduct[];
  notify: (text: string) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const [dot, setDot] = useState(0);

  // The dots follow how far the row has been scrolled.
  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const range = nativeEvent.contentSize.width - nativeEvent.layoutMeasurement.width;
    const progress = range > 0 ? nativeEvent.contentOffset.x / range : 0;
    setDot(Math.round(Math.min(1, Math.max(0, progress)) * (SLIDER_DOTS - 1)));
  };

  return (
    <View style={styles.section}>
      <View style={styles.gutter}>
        <SectionHeader title={title} onViewAll={() => notify(`View all: ${title}`)} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.productRow}
        onScroll={onScroll}
        scrollEventThrottle={32}
      >
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onPress={() => notify(`Open product: ${product.name}`)} />
        ))}
      </ScrollView>
      <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: SLIDER_DOTS }, (_, index) =>
          index === dot ? (
            <View key={index} style={styles.dotActive} />
          ) : (
            <Image key={index} source={assets.sliderDot} style={styles.dot} />
          ),
        )}
      </View>
    </View>
  );
}

/**
 * The Briz home page, from the Figma reference, with two additions: the
 * location switch in the app bar, which drives the nearby products and stores,
 * and a "Prototypes" block that leads to the chat module. The Chats tab opens
 * the chat module too.
 */
export function HomeScreen({ onOpenChatModule, onOpenReferral, onOpenOnboarding }: HomeScreenProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { message: toast, notify } = useCallbackToast();
  const [hint, setHint] = useState(0);
  const { selected, discovery, selectLocation } = useSelectedLocation();

  // `key` remounts the sheet, so a preview's query and state replace whatever was there.
  const [picker, setPicker] = useState<{ open: boolean; key: number; preset?: LocationPickerPreset }>({
    open: false,
    key: 0,
  });
  const [detectionOutcome, setDetectionOutcome] = useState<DetectionOutcome>('granted');
  const [appBarStyle, setAppBarStyle] = useState<AppBarStyle>('surface');
  const [headline, setHeadline] = useState<HeadlineId>('need-today-name');
  const blended = appBarStyle === 'blended';
  // Styles that put the bar on the brand blue need light text, icons and status bar.
  const barOnAccent = appBarStyle === 'filled' || blended;

  // Blended header: scrolling folds the greeting away and leaves the location and search in reach.
  const scrollY = useSharedValue(0);
  const onBodyScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  const greetingStyle = useAnimatedStyle(() => ({
    height: interpolate(scrollY.value, [0, BLEND_GREETING], [BLEND_GREETING, 0], Extrapolation.CLAMP),
    opacity: interpolate(scrollY.value, [0, BLEND_GREETING * 0.6], [1, 0], Extrapolation.CLAMP),
  }));
  // A shadow appears once content is passing underneath.
  const blendShadowStyle = useAnimatedStyle(() => ({
    shadowOpacity: interpolate(scrollY.value, [0, BLEND_GREETING], [0, 0.18], Extrapolation.CLAMP),
  }));
  const barIconColor = barOnAccent ? colors.textOnAccent : colors.textPrimary;
  const bodyRef = useRef<Animated.ScrollView>(null);
  const nearbyY = useRef(0);

  const openPicker = (preset?: LocationPickerPreset) =>
    setPicker((current) => ({ open: true, key: current.key + 1, preset }));
  const closePicker = () => setPicker((current) => ({ ...current, open: false }));

  const showHome = (location: typeof selected, scrollTo = 0) => {
    closePicker();
    selectLocation(location);
    // In the blended style the collapsed header covers the top of the list, so stop short of it.
    const covered = appBarStyle === 'blended' && scrollTo > 0 ? BLEND_COLLAPSED + insets.top : 0;
    bodyRef.current?.scrollTo({ y: Math.max(0, scrollTo - covered), animated: false });
  };

  const applyPreview = (preview: LocationPreviewId) => {
    switch (preview) {
      case 'default-location':
        return showHome(HOME_LOCATION);
      case 'picker-open':
        return openPicker();
      case 'searching':
        return openPicker({ query: 'New Ban', focusSearch: true, holdSearching: true });
      case 'search-results':
        return openPicker({ query: 'Patan' });
      case 'no-results':
        return openPicker({ query: 'Biratnagar' });
      case 'location-changed':
        return showHome(THAMEL_LOCATION);
      case 'long-address':
        return showHome(LONG_ADDRESS_LOCATION);
      case 'permission-denied':
        return openPicker({ detection: 'denied' });
      case 'location-unavailable':
        return openPicker({ detection: 'unavailable' });
      case 'content-updated':
        return showHome(WORK_LOCATION, nearbyY.current);
      case 'out-of-area':
        return openPicker({ query: 'Pokhara' });
      case 'set-on-map':
        return openPicker({ step: 'map' });
      case 'map-far-away':
        return openPicker({ step: 'map', farAway: true });
      case 'address-details':
        return openPicker({ step: 'details' });
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setHint((current) => (current + 1) % SEARCH_HINTS.length), HINT_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  const categoryWidth = (width - 2 * PAGE_GUTTER - (CATEGORY_COLUMNS - 1) * CARD_GAP) / CATEGORY_COLUMNS;

  const onTabPress = (tab: (typeof TABS)[number]['id']) => {
    if (tab === 'chats') return onOpenChatModule('chats');
    if (tab !== 'home') notify(`${tab === 'requests' ? 'Requests' : 'Profile'} is not part of this prototype`);
  };

  const onExplorationPress = (exploration: Exploration) => {
    if (exploration.id === 'chat') return onOpenChatModule('states');
    if (exploration.id === 'referral') return onOpenReferral ? onOpenReferral('dashboard') : notify('Open Refer & Earn');
    if (exploration.id === 'onboarding') return onOpenOnboarding ? onOpenOnboarding('flow') : notify('Open seller onboarding');
    openPicker();
  };

  const searchField = (
    <Pressable
      onPress={() => notify('Open search')}
      accessibilityRole="search"
      accessibilityLabel="What do you need today? Search products"
      style={({ pressed }) => [styles.heroField, pressed && styles.pressed]}
    >
      <View style={styles.heroHint}>
        <Animated.View key={hint} entering={FadeInDown.duration(240)} exiting={FadeOutUp.duration(180)}>
          <ChatText style={styles.heroHintText} numberOfLines={1}>
            {SEARCH_HINTS[hint]}...
          </ChatText>
        </Animated.View>
      </View>
      <View style={styles.heroArrow}>
        <Image source={assets.arrowRight} style={styles.icon24} />
      </View>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      {barOnAccent ? <StatusBar style="light" /> : null}
      {blended ? (
        // One blue block: location, greeting and search. It overlays the list and collapses as the list scrolls.
        <Animated.View style={[styles.blend, { paddingTop: insets.top }, blendShadowStyle]} testID="home-app-bar">
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="blend-fill" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={BLEND_GRADIENT[0]} />
                <Stop offset="0.55" stopColor={BLEND_GRADIENT[1]} />
                <Stop offset="1" stopColor={BLEND_GRADIENT[2]} />
              </LinearGradient>
              {/* A soft light behind the bell, away from the text. */}
              <RadialGradient id="blend-glow" cx="92%" cy="0%" r="60%">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.26" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#blend-fill)" />
            <Rect width="100%" height="100%" fill="url(#blend-glow)" />
          </Svg>
          <Image source={assets.heroCircles} style={styles.blendCircles} />
          <View style={styles.blendBar}>
            <LocationSelector onPress={() => openPicker()} onAccent inline />
            {/* No search icon here: the search field below never scrolls away. */}
            <Pressable
              onPress={() => notify('Open notifications')}
              accessibilityRole="button"
              accessibilityLabel="Notifications, 3 new"
              style={({ pressed }) => [styles.blendAction, pressed && styles.pressed]}
            >
              <Bell size={22} color={colors.textOnAccent} strokeWidth={1.75} />
              <View style={[styles.badge, styles.blendBadge]}>
                <ChatText variant="labelSmall" color="textOnAccent" allowFontScaling={false}>
                  3
                </ChatText>
              </View>
            </Pressable>
          </View>
          <Animated.View style={[styles.blendGreeting, greetingStyle]}>
            {/* One line that greets and asks, so the header reads: where you are, the question, the search. */}
            <ChatText style={styles.blendHeadline} accessibilityRole="header" numberOfLines={1} testID="home-headline">
              {getHeadline(headline, FIRST_NAME)}
            </ChatText>
          </Animated.View>
          <Pressable
            onPress={() => notify('Open search')}
            accessibilityRole="search"
            accessibilityLabel="Search products and stores"
            testID="home-search"
            style={({ pressed }) => [styles.blendSearch, pressed && styles.pressed]}
          >
            <Search size={20} color={colors.textSecondary} strokeWidth={2} />
            <View style={styles.blendSearchText}>
              <Animated.View key={hint} entering={FadeInDown.duration(240)} exiting={FadeOutUp.duration(180)}>
                <ChatText variant="bodySmall" color="textSecondary" numberOfLines={1} style={styles.blendSearchHint}>
                  Search “{SEARCH_HINTS[hint]}”
                </ChatText>
              </Animated.View>
            </View>
            <View style={styles.blendSearchGo}>
              <Image source={assets.arrowRight} style={styles.icon20} />
            </View>
          </Pressable>
        </Animated.View>
      ) : (
        // The bar's background also runs under the status bar.
        <View
          style={[
            styles.topBar,
            BAR_STYLES[appBarStyle](styles),
            { paddingTop: insets.top + BAR_PADDING, minHeight: BAR_HEIGHT + insets.top },
          ]}
          testID="home-app-bar"
        >
          <LocationSelector
            onPress={() => openPicker()}
            onAccent={barOnAccent}
            contained={appBarStyle === 'contained'}
          />
          <View style={styles.topActions}>
            <Pressable
              onPress={() => notify('Open search')}
              accessibilityRole="button"
              accessibilityLabel="Search"
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Search size={24} color={barIconColor} strokeWidth={1.75} />
            </Pressable>
            <Pressable
              onPress={() => notify('Open notifications')}
              accessibilityRole="button"
              accessibilityLabel="Notifications, 3 new"
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Bell size={24} color={barIconColor} strokeWidth={1.75} />
              <View style={styles.badge}>
                <ChatText variant="labelSmall" color="textOnAccent" allowFontScaling={false}>
                  3
                </ChatText>
              </View>
            </Pressable>
          </View>
        </View>
      )}

      <Animated.ScrollView
        ref={bodyRef}
        style={styles.body}
        contentContainerStyle={[
          styles.bodyContent,
          // Room for the expanded header, which floats above the list.
          blended && { paddingTop: BLEND_EXPANDED + insets.top + 20 },
        ]}
        onScroll={onBodyScroll}
        scrollEventThrottle={16}
      >
        {blended ? null : (
          <View style={styles.heroSection}>
            <View style={styles.hero}>
              <Image source={assets.heroCircles} style={styles.heroCircles} />
              <View style={styles.heroText}>
                <ChatText style={styles.heroTitle} accessibilityRole="header">
                  Hi, Ram 👋
                </ChatText>
                <ChatText style={styles.heroSubtitle}>What do you need today?</ChatText>
              </View>
              {searchField}
            </View>
          </View>
        )}

        {onOpenReferral ? (
          <View style={[styles.section, styles.gutter]}>
            <ReferralBanner variant="compact" onOpen={onOpenReferral} />
          </View>
        ) : null}

        <View style={[styles.section, styles.gutter]}>
          <SectionHeader title="Prototypes" />
          <View style={styles.card}>
            {EXPLORATIONS.map((exploration) => {
              const Icon = EXPLORATION_ICONS[exploration.id];
              const ready = exploration.status === 'ready';
              return (
                <View key={exploration.id}>
                  <Pressable
                    onPress={() => onExplorationPress(exploration)}
                    accessibilityRole="button"
                    accessibilityLabel={`${exploration.title}. ${ready ? 'Open' : 'Planned next'}`}
                    testID={`exploration-${exploration.id}`}
                    style={({ pressed }) => [styles.exploration, pressed && styles.pressed]}
                  >
                    <View style={styles.tile}>
                      <Icon size={24} color={ready ? colors.accentPrimary : colors.textSecondary} strokeWidth={1.75} />
                    </View>
                    <View style={styles.explorationText}>
                      <ChatText variant="title">{exploration.title}</ChatText>
                      <ChatText variant="bodySmall" color="textSecondary">
                        {exploration.description}
                      </ChatText>
                    </View>
                    {ready ? (
                      <ChevronRight size={20} color={colors.textSecondary} strokeWidth={2} />
                    ) : (
                      <StatusBadge label="Up next" tone="warning" size="sm" />
                    )}
                  </Pressable>
                  {exploration.id === 'chat' ? (
                    <View style={styles.shortcuts}>
                      {CHAT_SHORTCUTS.map((shortcut) => (
                        <Pressable
                          key={shortcut.id}
                          onPress={() => onOpenChatModule(shortcut.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Open chat ${shortcut.label}`}
                          testID={`chat-shortcut-${shortcut.id}`}
                          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
                        >
                          <ChatText variant="labelMedium" numberOfLines={1}>
                            {shortcut.label}
                          </ChatText>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                  {exploration.id === 'onboarding' && onOpenOnboarding ? (
                    <View style={styles.shortcuts}>
                      {ONBOARDING_SHORTCUTS.map((shortcut) => (
                        <Pressable
                          key={shortcut.id}
                          onPress={() => onOpenOnboarding(shortcut.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Open ${shortcut.label}`}
                          testID={`onboarding-shortcut-${shortcut.id}`}
                          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
                        >
                          <ChatText variant="labelMedium" numberOfLines={1}>
                            {shortcut.label}
                          </ChatText>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>

        <View style={[styles.section, styles.gutter]}>
          <SectionHeader title="Popular Categories" />
          <View style={styles.categories}>
            {HOME_CATEGORIES.map((category) => (
              <Pressable
                key={category.id}
                onPress={() => notify(`Open category: ${category.label}`)}
                accessibilityRole="button"
                accessibilityLabel={category.label}
                style={({ pressed }) => [styles.category, { width: categoryWidth }, pressed && styles.pressed]}
              >
                <View style={styles.categoryIcon}>
                  <CategoryIcon icon={category.icon} />
                </View>
                <ChatText variant="bodyXSmall" style={styles.centered}>
                  {category.label}
                </ChatText>
              </Pressable>
            ))}
            <Pressable
              onPress={() => notify('View all categories')}
              accessibilityRole="button"
              accessibilityLabel="View all categories"
              style={({ pressed }) => [styles.category, { width: categoryWidth }, pressed && styles.pressed]}
            >
              <View style={[styles.categoryIcon, styles.categoryIconAll]}>
                <CategoryIcon icon="viewAll" />
              </View>
              <ChatText variant="bodyXSmall" color="accentPrimary" style={styles.centered}>
                View All Categories
              </ChatText>
            </Pressable>
          </View>
        </View>

        <ProductSection title="Recently Viewed" products={RECENTLY_VIEWED} notify={notify} />

        {/* Everything in this block follows the selected location. */}
        <View
          onLayout={(event) => {
            nearbyY.current = event.nativeEvent.layout.y;
          }}
        >
          <ProductSection
            key={selected.areaId}
            title={`Nearby in ${discovery.name}`}
            products={discovery.products}
            notify={notify}
          />
          <View style={[styles.section, styles.gutter]}>
            <SectionHeader title={`Stores near ${selected.name}`} />
            <View style={styles.card} testID="nearby-stores">
              {discovery.stores.map((store) => (
                <Pressable
                  key={store.id}
                  onPress={() => notify(`Open store: ${store.name}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${store.name}, ${store.category}, ${store.distance} away`}
                  style={({ pressed }) => [styles.store, pressed && styles.pressed]}
                >
                  <View style={styles.tile}>
                    <Store size={22} color={colors.textSecondary} strokeWidth={1.75} />
                  </View>
                  <View style={styles.explorationText}>
                    <ChatText variant="titleSmall" numberOfLines={1}>
                      {store.name}
                    </ChatText>
                    <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
                      {store.category}
                    </ChatText>
                  </View>
                  <View style={styles.storeDistance}>
                    <Image source={assets.mapPin} style={styles.icon12} />
                    <ChatText variant="labelSmall" style={styles.distanceText} allowFontScaling={false}>
                      {store.distance}
                    </ChatText>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {onOpenReferral ? (
          <View style={[styles.section, styles.gutter]}>
            <ReferralBanner variant="promo" onOpen={onOpenReferral} />
          </View>
        ) : null}

        <View style={[styles.section, styles.gutter]}>
          <View style={[styles.card, styles.grow]}>
            <View style={styles.tile}>
              <Image source={assets.growIcon} style={styles.icon24} />
            </View>
            <View style={styles.growText}>
              <ChatText variant="title">Help the App Grow</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Send feedback or share the app with your friends.
              </ChatText>
            </View>
            <View style={styles.growActions}>
              <Pressable
                onPress={() => notify('Send feedback')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, styles.buttonPrimary, pressed && styles.pressed]}
              >
                <Image source={assets.feedbackIcon} style={styles.icon20} />
                <ChatText variant="titleSmall" color="textOnAccent" numberOfLines={1}>
                  Send Feedback
                </ChatText>
              </Pressable>
              <Pressable
                onPress={() => notify('Share the app')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, styles.buttonNeutral, pressed && styles.pressed]}
              >
                <Image source={assets.shareIcon} style={styles.icon20} />
                <ChatText variant="titleSmall" numberOfLines={1}>
                  Share the App
                </ChatText>
              </Pressable>
            </View>
          </View>
        </View>
      </Animated.ScrollView>

      <CallbackToast message={toast} bottom={72 + insets.bottom} />

      <LocationPreviewControl
        onSelect={applyPreview}
        detectionOutcome={detectionOutcome}
        onChangeDetectionOutcome={setDetectionOutcome}
        appBarStyle={appBarStyle}
        onChangeAppBarStyle={setAppBarStyle}
        headline={headline}
        onChangeHeadline={(next) => {
          setHeadline(next);
          setAppBarStyle('blended');
        }}
        shopperName={FIRST_NAME}
        bottom={68 + insets.bottom}
      />
      <LocationPickerSheet
        key={picker.key}
        visible={picker.open}
        preset={picker.preset}
        detectionOutcome={detectionOutcome}
        topInset={insets.top}
        bottomInset={insets.bottom}
        onClose={closePicker}
      />

      <View style={[styles.tabBar, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
        {TABS.map((tab) => {
          const selected = tab.id === 'home';
          return (
            <Pressable
              key={tab.id}
              onPress={() => onTabPress(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={tab.label}
              testID={`home-tab-${tab.id}`}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <Image source={tab.icon} style={styles.icon20} />
              <ChatText
                variant={selected ? 'labelMedium' : 'bodyXSmall'}
                color={selected ? 'accentPrimary' : 'textSecondary'}
                allowFontScaling={false}
              >
                {tab.label}
              </ChatText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The bar's own look for each style. `blended` and `contained` reuse a base and differ elsewhere. */
const BAR_STYLES: Record<AppBarStyle, (styles: ReturnType<typeof createStyles>) => ViewStyle> = {
  surface: (styles) => styles.barSurface,
  filled: (styles) => styles.barFilled,
  tinted: (styles) => styles.barTinted,
  transparent: (styles) => styles.barTransparent,
  blended: (styles) => styles.barFilled,
  contained: (styles) => styles.barSurface,
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.surface },
    pressed: { opacity: 0.7 },
    centered: { textAlign: 'center' },
    icon12: { width: 12, height: 12 },
    icon16: { width: 16, height: 16 },
    icon20: { width: 20, height: 20 },
    icon24: { width: 24, height: 24 },
    icon32: { width: 32, height: 32 },
    layer: { position: 'absolute' },

    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
      minHeight: BAR_HEIGHT,
      paddingVertical: BAR_PADDING,
      paddingStart: PAGE_GUTTER,
      paddingEnd: theme.spacing.xs,
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    topActions: { flexDirection: 'row' },
    iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    badge: {
      position: 'absolute',
      top: 8,
      end: 9,
      minWidth: 16,
      height: 16,
      paddingHorizontal: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentDanger,
    },

    body: { flex: 1, backgroundColor: theme.colors.surfaceDim },
    bodyContent: { paddingBottom: theme.spacing.md },
    gutter: { paddingHorizontal: PAGE_GUTTER },
    section: { gap: theme.spacing.lg, paddingBottom: 20 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, minHeight: 24 },
    // Figma `headline/XSmall`: the title size in bold.
    headline: { flex: 1, ...theme.typography.title, fontFamily: theme.typography.labelLarge.fontFamily },
    viewAll: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },

    heroSection: { paddingHorizontal: PAGE_GUTTER, paddingTop: 16, paddingBottom: 20 },
    blend: {
      position: 'absolute',
      top: 0,
      start: 0,
      end: 0,
      zIndex: 1,
      paddingHorizontal: PAGE_GUTTER,
      paddingBottom: BLEND_FOOT,
      overflow: 'hidden',
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
      backgroundColor: theme.colors.accentPrimary,
      shadowColor: '#101828',
      shadowOffset: { width: 0, height: 6 },
      shadowRadius: 16,
    },
    blendCircles: { position: 'absolute', top: -70, end: -120, width: 242.642, height: 242.642, opacity: 0.7 },
    blendBar: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, height: BLEND_BAR },
    // A translucent disc, echoing the search field, so the bell reads as a control on the blue.
    blendAction: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.16)',
    },
    // A ring in the header colour separates the red badge from the blue.
    blendBadge: { top: 2, end: 2, borderWidth: 1.5, borderColor: theme.colors.accentPrimary, height: 18, minWidth: 18 },
    // 8 above + 28 of text; the remaining 8, with the search field's own margin, is the gap below.
    blendGreeting: { justifyContent: 'flex-start', paddingTop: 8, overflow: 'hidden' },
    blendHeadline: {
      fontFamily: theme.typography.title.fontFamily,
      fontSize: 22,
      lineHeight: 28,
      letterSpacing: -0.2,
      color: theme.colors.textOnAccent,
    },
    // A solid white field: it reads as the one thing to tap, where the old translucent one blended in.
    blendSearch: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      height: BLEND_SEARCH,
      marginTop: BLEND_GAP,
      paddingStart: theme.spacing.xl,
      paddingEnd: theme.spacing.sm,
      borderRadius: 14,
      backgroundColor: theme.colors.surface,
      boxShadow: '0px 6px 16px 0px rgba(16, 24, 40, 0.16)',
    },
    blendSearchText: { flex: 1, height: 24, justifyContent: 'center', overflow: 'hidden' },
    blendSearchHint: { fontSize: 15 },
    blendSearchGo: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentPrimary,
    },

    barSurface: { backgroundColor: theme.colors.surface },
    barFilled: { backgroundColor: theme.colors.accentPrimary, borderBottomWidth: 0 },
    barTinted: { backgroundColor: theme.colors.accentPrimaryContainer, borderBottomWidth: 0 },
    barTransparent: { backgroundColor: theme.colors.surfaceDim, borderBottomWidth: 0 },
    hero: {
      gap: 16,
      padding: 20,
      borderRadius: theme.radius.xl,
      overflow: 'hidden',
      backgroundColor: theme.colors.accentPrimary,
    },
    heroCircles: { position: 'absolute', top: -43, end: -140.64, width: 242.642, height: 242.642 },
    heroText: { gap: theme.spacing.xs },
    // Figma `title/XLarge` and `body/Medium`; neither size exists in the chat type scale.
    heroTitle: {
      fontFamily: theme.typography.title.fontFamily,
      fontSize: 22,
      lineHeight: 28,
      color: theme.colors.textOnAccent,
    },
    heroSubtitle: {
      fontFamily: theme.typography.bodySmall.fontFamily,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.textOnAccent,
      opacity: 0.6,
    },
    heroField: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      height: 48,
      paddingStart: 16,
      paddingEnd: theme.spacing.xs,
      borderRadius: 10,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    heroHint: { flex: 1, height: 40, justifyContent: 'center', overflow: 'hidden' },
    heroHintText: {
      fontFamily: theme.typography.bodySmall.fontFamily,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.textOnAccent,
    },
    heroArrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },

    card: {
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surface,
      boxShadow: '0px 1px 2px 0px rgba(16, 24, 40, 0.05)',
    },
    tile: {
      width: 44,
      height: 44,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceDim,
    },
    store: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, padding: theme.spacing.lg },
    storeDistance: {
      height: 20,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xxs,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.accentSuccess,
    },
    exploration: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, padding: theme.spacing.lg },
    explorationText: { flex: 1, gap: theme.spacing.xxs },
    shortcuts: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.lg,
    },
    shortcut: {
      flex: 1,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceContainer,
    },

    categories: { flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP },
    category: { alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md, borderRadius: theme.radius.md },
    categoryIcon: {
      width: 56,
      height: 56,
      borderRadius: theme.radius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceContainer,
    },
    categoryIconAll: { backgroundColor: theme.colors.accentPrimaryContainer },

    productRow: { gap: CARD_GAP, paddingHorizontal: PAGE_GUTTER },
    productCard: {
      width: PRODUCT_CARD_WIDTH,
      borderRadius: theme.radius.lg,
      overflow: 'hidden',
      backgroundColor: theme.colors.surface,
      boxShadow: '0px 1px 2px 0px rgba(16, 24, 40, 0.05)',
    },
    productImage: { width: PRODUCT_CARD_WIDTH, height: PRODUCT_CARD_WIDTH },
    featuredBadge: {
      position: 'absolute',
      top: 8,
      end: 8,
      width: 24,
      height: 24,
      borderRadius: theme.radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: FEATURED_BADGE,
    },
    distanceBadge: {
      position: 'absolute',
      start: 8,
      bottom: 8,
      height: 20,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xxs,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.accentSuccess,
    },
    distanceText: { color: theme.colors.textOnAccent, fontSize: 12 },
    productText: { gap: theme.spacing.sm, paddingHorizontal: 12, paddingTop: 12, paddingBottom: theme.spacing.md },
    // Two lines always, so cards in a row share a height.
    productName: { minHeight: 32 },
    dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs },
    dot: { width: 8, height: 8 },
    dotActive: { width: 16, height: 8, borderRadius: 40, backgroundColor: theme.colors.accentPrimary },

    grow: { gap: theme.spacing.lg, padding: theme.spacing.lg },
    growText: { gap: theme.spacing.xs },
    growActions: { flexDirection: 'row', gap: theme.spacing.md },
    button: {
      flex: 1,
      height: 36,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: 12,
      borderRadius: theme.radius.md,
    },
    buttonPrimary: { backgroundColor: theme.colors.accentPrimary },
    buttonNeutral: { backgroundColor: theme.colors.surfaceContainer },

    tabBar: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.xs,
      backgroundColor: theme.colors.surface,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
    },
    tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs, height: 56 },
  });
