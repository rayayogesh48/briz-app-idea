// Import each weight from its own entry so only these four font files are bundled.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { House, Moon, Sun } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ChatText,
  NotificationProvider,
  ThemeProvider,
  darkTheme,
  lightTheme,
  useInAppNotification,
  useTheme,
  useThemedStyles,
  type Theme,
} from './src';
import { ChatListScreen } from './src/screens/ChatListScreen';
import { ChatPlaygroundScreen } from './src/screens/ChatPlaygroundScreen';
import { LocationProvider } from './src/location/LocationProvider';
import { DEFAULT_SCENARIO_ID } from './src/mocks/scenarios';
import { ComponentGalleryScreen, type GalleryTarget } from './src/screens/ComponentGalleryScreen';
import { HomeScreen, type OnboardingEntry, type ReferralEntry } from './src/screens/HomeScreen';
import { OnboardingFlow } from './src/screens/onboarding/OnboardingFlow';
import { SellerAccountProvider } from './src/screens/onboarding/SellerAccountStore';
import { SellerManagementScreen, StoreSettingsScreen } from './src/screens/onboarding/StoreSettings';
import { AdminScreen } from './src/screens/referral/admin/AdminScreen';
import { ReferralApp } from './src/screens/referral/ReferralApp';
import { ReferralStoreProvider } from './src/screens/referral/ReferralStore';
import { StatesIndexScreen } from './src/screens/StatesIndexScreen';

type Screen = 'states' | 'gallery' | 'chats' | 'playground';

const SCREENS: readonly { id: Screen; label: string }[] = [
  { id: 'states', label: 'States' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'chats', label: 'Chats' },
  { id: 'playground', label: 'Playground' },
];

interface DemoShellProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

/** The app opens on the Briz home page; the chat module and Refer & Earn are areas it leads to. */
type Area = 'home' | 'chat' | 'referral' | 'admin' | 'onboarding';

interface DemoShellContentProps extends DemoShellProps {
  screen: Screen;
  setScreen: (screen: Screen) => void;
  onGoHome: () => void;
}

function DemoShellContent({ screen, setScreen, onGoHome, isDark, onToggleTheme }: DemoShellContentProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { setActiveConversationId } = useInAppNotification();
  // Lifted here so the States page can open the gallery or the playground at a particular state.
  const [galleryTarget, setGalleryTarget] = useState<GalleryTarget>({ category: 'commerce' });
  const [scenarioId, setScenarioId] = useState(DEFAULT_SCENARIO_ID);

  // Suppress banners for Maya's chat when actively on Playground screen
  useEffect(() => {
    setActiveConversationId(screen === 'playground' ? 'conv-maya' : null);
  }, [screen, setActiveConversationId]);

  const ThemeIcon = isDark ? Sun : Moon;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={styles.bar}>
        <Pressable
          onPress={onGoHome}
          accessibilityRole="button"
          accessibilityLabel="Back to home"
          testID="chat-module-home"
          style={({ pressed }) => [styles.themeToggle, pressed && styles.pressed]}
        >
          <House size={20} color={colors.textPrimary} strokeWidth={1.75} />
        </Pressable>
        <View style={styles.segments} accessibilityRole="tablist">
          {SCREENS.map((entry) => {
            const selected = entry.id === screen;
            return (
              <Pressable
                key={entry.id}
                onPress={() => setScreen(entry.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                hitSlop={{ top: 6, bottom: 6 }}
                style={[styles.segment, selected && styles.segmentSelected]}
              >
                <ChatText variant="titleSmall" color={selected ? 'textPrimary' : 'textSecondary'}>
                  {entry.label}
                </ChatText>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          onPress={onToggleTheme}
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          style={({ pressed }) => [styles.themeToggle, pressed && styles.pressed]}
        >
          <ThemeIcon size={20} color={colors.textPrimary} strokeWidth={1.75} />
        </Pressable>
      </View>
      {screen === 'states' ? (
        <StatesIndexScreen
          onOpenScenario={(id) => {
            setScenarioId(id);
            setScreen('playground');
          }}
          onOpenGallery={(target) => {
            setGalleryTarget(target);
            setScreen('gallery');
          }}
          onOpenChats={() => setScreen('chats')}
        />
      ) : null}
      {screen === 'gallery' ? <ComponentGalleryScreen target={galleryTarget} onChangeTarget={setGalleryTarget} /> : null}
      {screen === 'chats' ? <ChatListScreen onOpenConversation={() => setScreen('playground')} /> : null}
      {screen === 'playground' ? <ChatPlaygroundScreen scenarioId={scenarioId} onChangeScenario={setScenarioId} /> : null}
    </View>
  );
}

function DemoShell({ isDark, onToggleTheme }: DemoShellProps) {
  const [area, setArea] = useState<Area>('home');
  const [screen, setScreen] = useState<Screen>('states');

  const [referralEntry, setReferralEntry] = useState<ReferralEntry>('dashboard');

  const openChat = (next: Screen) => {
    setScreen(next);
    setArea('chat');
  };

  const [onboardingEntry, setOnboardingEntry] = useState<OnboardingEntry>('flow');
  const openOnboarding = (entry: OnboardingEntry) => {
    setOnboardingEntry(entry);
    setArea('onboarding');
  };

  const openReferral = (entry: ReferralEntry) => {
    setReferralEntry(entry);
    setArea('referral');
  };

  return (
    <NotificationProvider onOpenConversation={() => openChat('playground')}>
      {area === 'home' ? (
        <>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <HomeScreen onOpenChatModule={openChat} onOpenReferral={openReferral} onOpenOnboarding={openOnboarding} />
        </>
      ) : area === 'referral' ? (
        <>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <ReferralApp
            initialRoute={referralEntry === 'invite' ? { name: 'invite' } : undefined}
            onExit={() => setArea('home')}
            onOpenAdmin={() => setArea('admin')}
          />
        </>
      ) : area === 'onboarding' ? (
        <>
          <StatusBar style="dark" />
          {onboardingEntry === 'settings' ? (
            <StoreSettingsScreen onBack={() => setArea('home')} />
          ) : onboardingEntry === 'admin' ? (
            <SellerManagementScreen onBack={() => setArea('home')} />
          ) : (
            <OnboardingFlow onExit={() => setArea('home')} />
          )}
        </>
      ) : area === 'admin' ? (
        <>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <AdminScreen onExit={() => openReferral('dashboard')} />
        </>
      ) : (
        <DemoShellContent
          screen={screen}
          setScreen={setScreen}
          onGoHome={() => setArea('home')}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
        />
      )}
    </NotificationProvider>
  );
}

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  if (fontError) throw fontError;
  if (!fontsLoaded) {
    return (
      <View style={staticStyles.loading}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={staticStyles.flex}>
      <SafeAreaProvider>
        <ThemeProvider theme={isDark ? darkTheme : lightTheme}>
          <LocationProvider>
            {/* Refer & Earn state lives above the areas so the app and the admin panel share it. */}
            <ReferralStoreProvider>
              {/* The seller's account and store contact numbers, shared by onboarding, Store Settings and the seller admin view. */}
              <SellerAccountProvider>
                <DemoShell isDark={isDark} onToggleTheme={() => setIsDark((current) => !current)} />
              </SellerAccountProvider>
            </ReferralStoreProvider>
          </LocationProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const staticStyles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.colors.surface },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
    },
    segments: {
      flex: 1,
      flexDirection: 'row',
      padding: theme.spacing.xxs,
      borderRadius: theme.radius.md + theme.spacing.xxs,
      backgroundColor: theme.colors.surfaceContainer,
    },
    segment: {
      flex: 1,
      minHeight: 32,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.md,
    },
    segmentSelected: { backgroundColor: theme.colors.surface, boxShadow: theme.shadows.sm },
    themeToggle: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.pill,
    },
    pressed: { backgroundColor: theme.colors.surfaceContainer },
  });
