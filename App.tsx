// Import each weight from its own entry so only these four font files are bundled.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { Moon, Sun } from 'lucide-react-native';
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
import { DEFAULT_SCENARIO_ID } from './src/mocks/scenarios';
import { ComponentGalleryScreen, type GalleryTarget } from './src/screens/ComponentGalleryScreen';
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

interface DemoShellContentProps extends DemoShellProps {
  screen: Screen;
  setScreen: (screen: Screen) => void;
}

function DemoShellContent({ screen, setScreen, isDark, onToggleTheme }: DemoShellContentProps) {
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
  const [screen, setScreen] = useState<Screen>('states');

  return (
    <NotificationProvider onOpenConversation={() => setScreen('playground')}>
      <DemoShellContent
        screen={screen}
        setScreen={setScreen}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
      />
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
          <DemoShell isDark={isDark} onToggleTheme={() => setIsDark((current) => !current)} />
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
      paddingStart: theme.spacing.xl,
      paddingEnd: theme.spacing.xs,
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
