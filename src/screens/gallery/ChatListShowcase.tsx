import { useReducer, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ActionSheet,
  ActiveNowStrip,
  ChatText,
  ConfirmDialog,
  ConversationFilterChips,
  ConversationListItem,
  ConversationListSkeleton,
  ConversationSearchBar,
  MessageActionButton,
  MessageAvatar,
  conversationsReducer,
  formatConversationTime,
  getConversationActions,
  useTheme,
  useThemedStyles,
  type ConversationFilterId,
  type ConversationSummary,
  type SwipeSide,
  type Theme,
} from '../..';
import { CHAT_LIST_NOW, CONVERSATIONS } from '../../mocks/conversations';
import { MAYA } from '../../mocks/fixtures';

const formatTime = (iso: string) => formatConversationTime(iso, CHAT_LIST_NOW);

const base: ConversationSummary = {
  id: 'state',
  participant: { id: 'sagar', name: 'Sagar Mobile Hub' },
  preview: { kind: 'text', text: 'Yes, the charger is in stock.' },
  updatedAt: '2026-08-31T11:14:00',
};

/** One conversation per row state, labelled for the gallery. */
const ROW_STATES: { label: string; conversation: ConversationSummary }[] = [
  { label: 'Read', conversation: { ...base, id: 'state-read' } },
  { label: 'Unread, with count', conversation: { ...base, id: 'state-unread', unreadCount: 3 } },
  { label: 'Marked unread (dot, no count)', conversation: { ...base, id: 'state-marked', markedUnread: true } },
  { label: 'Online', conversation: { ...base, id: 'state-online', participant: MAYA, isOnline: true } },
  { label: 'Typing', conversation: { ...base, id: 'state-typing', isOnline: true, isTyping: true } },
  { label: 'Draft', conversation: { ...base, id: 'state-draft', draft: 'Great, can you hold one for' } },
  {
    label: 'You sent the last message · sent',
    conversation: { ...base, id: 'state-sent', preview: { kind: 'text', text: 'On my way.', fromMe: true, deliveryStatus: 'sent' } },
  },
  {
    label: 'You sent the last message · read',
    conversation: {
      ...base,
      id: 'state-seen',
      preview: { kind: 'order', text: 'Your order request was sent.', fromMe: true, deliveryStatus: 'read' },
    },
  },
  {
    label: 'Not sent',
    conversation: {
      ...base,
      id: 'state-failed',
      preview: { kind: 'text', text: 'Is the store open today?', fromMe: true, deliveryStatus: 'failed' },
    },
  },
  { label: 'Pinned', conversation: { ...base, id: 'state-pinned', isPinned: true } },
  { label: 'Muted, with unread', conversation: { ...base, id: 'state-muted', isMuted: true, unreadCount: 12 } },
  { label: 'Photo · voice · file previews', conversation: { ...base, id: 'state-photo', preview: { kind: 'photo', text: 'Photo received.' } } },
  { label: '', conversation: { ...base, id: 'state-voice', preview: { kind: 'voice', text: 'Voice message' } } },
  { label: '', conversation: { ...base, id: 'state-file', preview: { kind: 'file', text: 'Invoice-Order-9.pdf' } } },
  {
    label: 'Long name and preview, large count',
    conversation: {
      ...base,
      id: 'state-long',
      participant: { id: 'newroad', name: 'New Road Accessories and Repair Centre' },
      preview: { kind: 'text', text: 'We can have the screen protector fitted by tomorrow afternoon if that works.' },
      unreadCount: 128,
      isPinned: true,
      updatedAt: '2026-08-27T15:10:00',
    },
  },
];

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ChatText variant="titleSmall">{title}</ChatText>
        {description ? (
          <ChatText variant="bodyXSmall" color="textSecondary">
            {description}
          </ChatText>
        ) : null}
      </View>
      <View style={styles.stage}>{children}</View>
    </View>
  );
}

/** Gallery page for the chat-list components. The full list lives on the Chats tab. */
export function ChatListShowcase({ notify }: { notify: (text: string) => void }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  const [swipeDemo, dispatch] = useReducer(conversationsReducer, CONVERSATIONS.slice(0, 3));
  const [swipe, setSwipe] = useState<{ id: string; side: SwipeSide }>();
  const [filter, setFilter] = useState<ConversationFilterId>('all');
  const [query, setQuery] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const sheetConversation = CONVERSATIONS[0];

  return (
    <View>
      <Section
        title="ConversationListItem · states"
        description="Unread, presence, typing, draft, own-message ticks, pinned, muted and preview kinds."
      >
        {ROW_STATES.map(({ label, conversation }) => (
          <View key={conversation.id}>
            {label ? (
              <ChatText variant="labelSmall" color="textSecondary" style={styles.stateLabel}>
                {label.toUpperCase()}
              </ChatText>
            ) : null}
            <ConversationListItem conversation={conversation} formatTime={formatTime} onPress={() => notify(`Open ${conversation.id}`)} />
          </View>
        ))}
      </Section>

      <Section
        title="Swipe actions"
        description="Swipe right for Read / Pin, left for Mute / Delete. One row stays open at a time; every action updates the row."
      >
        {swipeDemo.map((conversation) => (
          <ConversationListItem
            key={conversation.id}
            conversation={conversation}
            formatTime={formatTime}
            swipeOpenSide={swipe?.id === conversation.id ? swipe.side : null}
            onSwipeOpenSideChange={(target, side) =>
              setSwipe((current) => (side ? { id: target.id, side } : current?.id === target.id ? undefined : current))
            }
            onToggleRead={(target) => dispatch({ type: 'toggle-read', conversationId: target.id })}
            onTogglePin={(target) => dispatch({ type: 'toggle-pin', conversationId: target.id })}
            onToggleMute={(target) => dispatch({ type: 'toggle-mute', conversationId: target.id })}
            onDelete={(target) => {
              dispatch({ type: 'delete', conversationId: target.id });
              setSwipe(undefined);
            }}
            onLongPress={() => setSheetOpen(true)}
          />
        ))}
        {swipeDemo.length === 0 ? (
          <ChatText variant="bodySmall" color="textSecondary" style={styles.padded}>
            All rows deleted. Reload to bring them back.
          </ChatText>
        ) : null}
      </Section>

      <Section title="MessageAvatar · presence" description="The online dot scales with the avatar and is announced to screen readers.">
        <View style={styles.wrap}>
          <MessageAvatar name={MAYA.name} uri={MAYA.avatarUri} size={56} online ringColor={colors.background} />
          <MessageAvatar name="Sagar Mobile Hub" size={48} online ringColor={colors.background} />
          <MessageAvatar name="Arjun Karki" size={48} ringColor={colors.background} />
          <MessageAvatar name={MAYA.name} uri={MAYA.avatarUri} size={32} online ringColor={colors.background} />
        </View>
      </Section>

      <Section title="ActiveNowStrip" description="People who are online, for jumping straight into a chat.">
        <ActiveNowStrip
          conversations={CONVERSATIONS.filter((conversation) => conversation.isOnline)}
          onPress={(conversation) => notify(`Open chat with ${conversation.participant.name}`)}
        />
      </Section>

      <Section title="ConversationSearchBar · ConversationFilterChips">
        <View style={styles.padded}>
          <ConversationSearchBar value={query} onChangeText={setQuery} />
        </View>
        <ConversationFilterChips
          selectedId={filter}
          onSelect={setFilter}
          options={[
            { id: 'all', label: 'All' },
            { id: 'unread', label: 'Unread', count: 3 },
            { id: 'orders', label: 'Orders', count: 2 },
          ]}
        />
      </Section>

      <Section title="ConversationListSkeleton" description="Shown on first load.">
        <ConversationListSkeleton rows={3} />
      </Section>

      <Section title="ActionSheet · ConfirmDialog" description="The long-press sheet and the confirmation used for delete and block.">
        <View style={[styles.padded, styles.buttons]}>
          <MessageActionButton label="Open conversation sheet" variant="primary" onPress={() => setSheetOpen(true)} />
          <MessageActionButton label="Open delete confirmation" variant="danger" onPress={() => setConfirmOpen(true)} />
        </View>
      </Section>

      <ActionSheet
        visible={sheetOpen}
        title={sheetConversation?.participant.name}
        items={getConversationActions({ conversation: sheetConversation, counterpart: 'Seller' })}
        bottomInset={insets.bottom}
        onSelect={(action) => {
          setSheetOpen(false);
          notify(`Sheet action: ${action}`);
        }}
        onClose={() => setSheetOpen(false)}
      />
      <ConfirmDialog
        visible={confirmOpen}
        destructive
        title="Delete conversation?"
        message="Your chat with Maya Shrestha will be removed from your list. This can’t be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          setConfirmOpen(false);
          notify('Confirmed');
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: { marginBottom: theme.spacing.xxl },
    sectionHeader: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.md, gap: theme.spacing.xxs },
    stage: {
      backgroundColor: theme.colors.surfaceDim,
      borderTopWidth: theme.layout.borderWidth,
      borderBottomWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.md,
    },
    stateLabel: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.md, letterSpacing: 0.4 },
    wrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xl,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    padded: { paddingHorizontal: theme.spacing.xl },
    buttons: { gap: theme.spacing.md },
  });
