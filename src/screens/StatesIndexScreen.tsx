import { ChevronRight, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatText, StatusBadge, useTheme, useThemedStyles, type Theme, type Tone, type UserProfile } from '..';
import { GALLERY_CATEGORIES, GALLERY_SPECIMENS, type GalleryCategory } from '../mocks/gallery';
import { customerProfile, sellerProfile, userOrders } from '../mocks/profile';
import { getScenariosFor } from '../mocks/scenarios';
import type { GalleryTarget } from './ComponentGalleryScreen';
import { CallbackToast, useCallbackToast } from './shared/CallbackToast';
import { DemoUserDetail, INITIAL_CHAT_SAFETY, type ChatSafetyState } from './shared/DemoUserDetail';

/** Where a state lives. */
type Destination =
  | { kind: 'playground'; scenarioId: string }
  | { kind: 'gallery'; target: GalleryTarget }
  | { kind: 'chats' }
  | { kind: 'page'; user: UserProfile };

interface StateEntry {
  id: string;
  title: string;
  description?: string;
  destination: Destination;
}

interface StateSection {
  title: string;
  data: StateEntry[];
}

const DESTINATION_BADGE: Record<Destination['kind'], { label: string; tone: Tone }> = {
  playground: { label: 'Playground', tone: 'primary' },
  gallery: { label: 'Gallery', tone: 'neutral' },
  chats: { label: 'Chats', tone: 'success' },
  page: { label: 'Page', tone: 'warning' },
};

const galleryLabel = (category: GalleryCategory) =>
  GALLERY_CATEGORIES.find((entry) => entry.id === category)?.label ?? category;

const MESSAGE_CATEGORIES = ['commerce', 'text', 'media', 'files', 'interactive', 'system'] as const;

/** Every state in the demo, with the place it can be seen. Built from the same data the screens render. */
const SECTIONS: StateSection[] = [
  ...(['seller', 'customer'] as const).map((viewer) => ({
    title: `Conversation previews · ${viewer === 'seller' ? 'seller' : 'customer'} side`,
    data: getScenariosFor(viewer).map(
      (scenario): StateEntry => ({
        id: `scenario-${scenario.id}`,
        title: scenario.label,
        description: scenario.description,
        destination: { kind: 'playground', scenarioId: scenario.id },
      }),
    ),
  })),
  {
    title: 'People and safety',
    data: [
      {
        id: 'page-seller',
        title: 'Seller details page',
        description: 'Orders, store information, chat settings and safety. Mute, report and block from here.',
        destination: { kind: 'page', user: sellerProfile },
      },
      {
        id: 'page-customer',
        title: 'Customer details page',
        description: 'The same page for a customer, with customer wording and facts.',
        destination: { kind: 'page', user: customerProfile },
      },
    ],
  },
  {
    title: 'Chat list',
    data: [
      {
        id: 'chats-screen',
        title: 'Chat list screen',
        description: 'Filters, swipe actions, archive, mute and message requests, on live demo state.',
        destination: { kind: 'chats' },
      },
      {
        id: 'chats-gallery',
        title: 'Chat list components',
        description: 'Rows, filter chips, search, skeleton and empty states one by one.',
        destination: { kind: 'gallery', target: { category: 'chat-list' } },
      },
    ],
  },
  ...MESSAGE_CATEGORIES.map((category) => ({
    title: `${galleryLabel(category)} messages`,
    data: GALLERY_SPECIMENS[category].map(
      (specimen): StateEntry => ({
        id: `specimen-${specimen.id}`,
        title: specimen.section ? `${specimen.section.title} · ${specimen.title}` : specimen.title,
        description: specimen.description,
        destination: { kind: 'gallery', target: { category, specimenId: specimen.id } },
      }),
    ),
  })),
  {
    title: 'Shared UI',
    data: [
      {
        id: 'shared-gallery',
        title: 'Shared components',
        description: 'Buttons, badges, bubbles, delivery states, banners, typing indicator and notifications.',
        destination: { kind: 'gallery', target: { category: 'shared' } },
      },
    ],
  },
];

/** A flow heading ("Seller flow") sits on its first specimen only; carry it onto the numbered steps after it. */
function withFlowNames(sections: StateSection[]): StateSection[] {
  return sections.map((section) => {
    let flow: string | undefined;
    return {
      ...section,
      data: section.data.map((entry) => {
        const separator = entry.title.indexOf(' · ');
        const head = separator > 0 ? entry.title.slice(0, separator) : '';
        const isStep = /^[0-9]/.test(entry.title);
        if (head && !isStep) {
          flow = head;
          return entry;
        }
        return flow && isStep ? { ...entry, title: `${flow} · ${entry.title}` } : entry;
      }),
    };
  });
}

const ALL_SECTIONS = withFlowNames(SECTIONS);

export interface StatesIndexScreenProps {
  onOpenScenario: (scenarioId: string) => void;
  onOpenGallery: (target: GalleryTarget) => void;
  onOpenChats: () => void;
}

/** Directory of every component state in the demo. Each row goes to the place that state is shown. */
export function StatesIndexScreen({ onOpenScenario, onOpenGallery, onOpenChats }: StatesIndexScreenProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { message: toast, notify } = useCallbackToast();
  const [query, setQuery] = useState('');
  const [openUser, setOpenUser] = useState<UserProfile>();
  const [safety, setSafety] = useState<Record<string, ChatSafetyState>>({});

  const sections = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return ALL_SECTIONS;
    return ALL_SECTIONS.map((section) => ({
      ...section,
      data: section.data.filter((entry) =>
        `${section.title} ${entry.title} ${entry.description ?? ''}`.toLowerCase().includes(needle),
      ),
    })).filter((section) => section.data.length > 0);
  }, [query]);

  const open = (destination: Destination) => {
    switch (destination.kind) {
      case 'playground':
        return onOpenScenario(destination.scenarioId);
      case 'gallery':
        return onOpenGallery(destination.target);
      case 'chats':
        return onOpenChats();
      case 'page':
        return setOpenUser(destination.user);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.search}>
        <Search size={18} color={colors.textSecondary} strokeWidth={2} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search states"
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel="Search states"
          autoCorrect={false}
          style={styles.searchInput}
        />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(entry) => entry.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[styles.content, { paddingBottom: styles.content.paddingBottom + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader} accessibilityRole="header">
            <ChatText variant="labelMedium" color="textSecondary">
              {section.title} ({section.data.length})
            </ChatText>
          </View>
        )}
        renderItem={({ item, index, section }) => {
          const badge = DESTINATION_BADGE[item.destination.kind];
          return (
            <Pressable
              onPress={() => open(item.destination)}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. Opens in ${badge.label}`}
              testID={`state-${item.id}`}
              style={({ pressed }) => [
                styles.row,
                index === 0 && styles.rowFirst,
                index === section.data.length - 1 && styles.rowLast,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.rowText}>
                <ChatText variant="titleSmall">{item.title}</ChatText>
                {item.description ? (
                  <ChatText variant="bodyXSmall" color="textSecondary">
                    {item.description}
                  </ChatText>
                ) : null}
              </View>
              <StatusBadge label={badge.label} tone={badge.tone} size="sm" />
              <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <ChatText variant="bodySmall" color="textSecondary" style={styles.empty}>
            No state matches “{query}”.
          </ChatText>
        }
      />

      {openUser ? (
        <DemoUserDetail
          visible
          user={openUser}
          orders={userOrders}
          safety={safety[openUser.participant.id] ?? INITIAL_CHAT_SAFETY}
          onChangeSafety={(next) => setSafety((current) => ({ ...current, [openUser.participant.id]: next }))}
          pinnedPreview="Pickup tomorrow between 10:30 and 11:00 AM"
          onPressPinned={() => notify('Scroll to the pinned message')}
          onSearchInChat={() => notify('Search in this chat')}
          notify={notify}
          topInset={insets.top}
          bottomInset={insets.bottom}
          onClose={() => setOpenUser(undefined)}
        />
      ) : null}
      <CallbackToast message={toast} bottom={insets.bottom + 16} />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.surfaceDim },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      marginHorizontal: theme.spacing.xl,
      marginVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      minHeight: 40,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    searchInput: { flex: 1, color: theme.colors.textPrimary, ...theme.typography.bodySmall },
    content: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.xxxl },
    sectionHeader: {
      paddingTop: theme.spacing.xl,
      paddingBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.xs,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 56,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.lg,
      backgroundColor: theme.colors.surface,
    },
    rowFirst: { borderTopLeftRadius: theme.radius.lg, borderTopRightRadius: theme.radius.lg },
    rowLast: { borderBottomLeftRadius: theme.radius.lg, borderBottomRightRadius: theme.radius.lg },
    rowPressed: { backgroundColor: theme.colors.surfaceContainer },
    rowText: { flex: 1, gap: theme.spacing.xxs },
    empty: { padding: theme.spacing.xl, textAlign: 'center' },
  });
