import { Bell, UserPlus } from 'lucide-react-native';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ActionSheet,
  ChatText,
  ConfirmDialog,
  ConversationList,
  conversationsReducer,
  formatConversationTime,
  getConversationActions,
  useInAppNotification,
  useTheme,
  useThemedStyles,
  type Contact,
  type ConversationActionId,
  type ConversationSummary,
  type Theme,
} from '..';
import { ContactPickerModal } from '../components/chat/conversations/ContactPickerModal';
import { MOCK_CONTACTS } from '../mocks/contacts';
import { CHAT_LIST_NOW, CONVERSATIONS } from '../mocks/conversations';
import { CallbackToast, useCallbackToast } from './shared/CallbackToast';
import { DemoRequestChat } from './shared/DemoRequestChat';

const formatTime = (iso: string) => formatConversationTime(iso, CHAT_LIST_NOW);
const FIRST_LOAD_MS = 900;
const REFRESH_MS = 900;

type PendingConfirmation = { kind: 'delete' | 'block'; conversation: ConversationSummary };

export interface ChatListScreenProps {
  /** Called when a conversation row is tapped. */
  onOpenConversation: (conversation: ConversationSummary) => void;
}

/** The chat list wired to local demo state: every swipe and sheet action changes the list; loading and refresh are simulated. */
export function ChatListScreen({ onOpenConversation }: ChatListScreenProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { message: toast, notify } = useCallbackToast();

  const [conversations, dispatch] = useReducer(conversationsReducer, CONVERSATIONS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sheetTarget, setSheetTarget] = useState<ConversationSummary>();
  const [confirmation, setConfirmation] = useState<PendingConfirmation>();
  const [contactPickerVisible, setContactPickerVisible] = useState(false);
  const [requestId, setRequestId] = useState<string>();
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const later = useCallback((run: () => void, delayMs: number) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, delayMs);
    timers.current.add(timer);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    later(() => setLoading(false), FIRST_LOAD_MS);
    return () => pending.forEach(clearTimeout);
  }, [later]);

  const open = useCallback(
    (conversation: ConversationSummary) => {
      // A request is read on its own screen, and reading it doesn't mark it as seen.
      if (conversation.isRequest) return setRequestId(conversation.id);
      dispatch({ type: 'mark-read', conversationId: conversation.id });
      onOpenConversation(conversation);
    },
    [onOpenConversation],
  );
  const toggleRead = useCallback((conversation: ConversationSummary) => {
    dispatch({ type: 'toggle-read', conversationId: conversation.id });
  }, []);
  const togglePin = useCallback((conversation: ConversationSummary) => {
    dispatch({ type: 'toggle-pin', conversationId: conversation.id });
  }, []);
  const toggleMute = useCallback((conversation: ConversationSummary) => {
    dispatch({ type: 'toggle-mute', conversationId: conversation.id });
  }, []);
  const toggleArchive = useCallback(
    (conversation: ConversationSummary) => {
      dispatch({ type: 'toggle-archive', conversationId: conversation.id });
      notify(conversation.isArchived ? 'Conversation unarchived' : 'Conversation archived');
    },
    [notify],
  );
  const requestDelete = useCallback((conversation: ConversationSummary) => {
    setConfirmation({ kind: 'delete', conversation });
  }, []);
  const refresh = useCallback(() => {
    setRefreshing(true);
    later(() => setRefreshing(false), REFRESH_MS);
  }, [later]);

  const handleSheetAction = (action: ConversationActionId) => {
    const conversation = sheetTarget;
    setSheetTarget(undefined);
    if (!conversation) return;
    const { name } = conversation.participant;

    switch (action) {
      case 'toggle-read':
        return toggleRead(conversation);
      case 'toggle-pin':
        return togglePin(conversation);
      case 'toggle-mute':
        return toggleMute(conversation);
      case 'toggle-archive':
        return toggleArchive(conversation);
      case 'view-profile':
        return notify(`Open profile: ${name}`);
      case 'view-order-history':
        return notify(`Open order history with ${name}`);
      case 'report':
        return notify(`Open the report flow for ${name}`);
      case 'block':
        return setConfirmation({ kind: 'block', conversation });
      case 'delete':
        return setConfirmation({ kind: 'delete', conversation });
    }
  };

  const confirm = () => {
    if (!confirmation) return;
    const { kind, conversation } = confirmation;
    dispatch({ type: 'delete', conversationId: conversation.id });
    setConfirmation(undefined);
    notify(kind === 'block' ? `${conversation.participant.name} was blocked` : 'Conversation deleted');
  };

  const handleSelectContact = (contact: Contact) => {
    const existing = conversations.find(
      (candidate) => candidate.participant.id === contact.id || candidate.participant.name === contact.name,
    );
    if (existing) {
      open(existing);
      return;
    }
    const newConv: ConversationSummary = {
      id: `conv-${contact.id}-${Date.now()}`,
      participant: {
        id: contact.id,
        name: contact.name,
        avatarUri: contact.avatarUri,
      },
      preview: { kind: 'text', text: 'Chat started' },
      updatedAt: new Date().toISOString(),
    };
    open(newConv);
  };

  const name = confirmation?.conversation.participant.name ?? '';
  // Read the sheet's conversation from live state so its toggle labels are current.
  const liveSheetTarget = sheetTarget && conversations.find((candidate) => candidate.id === sheetTarget.id);

  const { showNotification, setConversationMuted } = useInAppNotification();

  // Muting a chat in the list also silences its in-app banners.
  const mutedKey = conversations
    .filter((conversation) => conversation.isMuted)
    .map((conversation) => conversation.id)
    .join(',');
  const syncedMuted = useRef(new Set<string>());
  useEffect(() => {
    const next = new Set(mutedKey ? mutedKey.split(',') : []);
    syncedMuted.current.forEach((id) => {
      if (!next.has(id)) setConversationMuted(id, false);
    });
    next.forEach((id) => setConversationMuted(id, true));
    syncedMuted.current = next;
  }, [mutedKey, setConversationMuted]);

  const handleSimulateIncoming = () => {
    showNotification({
      id: `incoming-${Date.now()}`,
      conversationId: 'conv-kanti',
      sender: { id: 'kanti', name: 'Kantipur Audio', avatarUri: 'https://i.pravatar.cc/120?img=5' },
      previewKind: 'order',
      orderStatusText: 'Order #7 is ready for pickup.',
      attachmentThumbnailUri: 'https://picsum.photos/id/1025/160/160',
    });
    notify('Simulated incoming message from Kantipur Audio');
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <ChatText variant="titleLarge" accessibilityRole="header">
          Chats
        </ChatText>
        <View style={styles.headerActions}>
          <Pressable
            onPress={handleSimulateIncoming}
            hitSlop={8}
            style={styles.newChatButton}
            accessibilityRole="button"
            accessibilityLabel="Simulate incoming message"
          >
            <Bell size={20} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>
          <Pressable
            onPress={() => setContactPickerVisible(true)}
            hitSlop={8}
            style={styles.newChatButton}
            accessibilityRole="button"
            accessibilityLabel="Start new chat"
          >
            <UserPlus size={22} color={colors.accentPrimary} strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      <ConversationList
        conversations={conversations}
        loading={loading}
        refreshing={refreshing}
        onRefresh={refresh}
        formatTime={formatTime}
        bottomInset={insets.bottom}
        onOpen={open}
        onLongPress={setSheetTarget}
        onToggleRead={toggleRead}
        onTogglePin={togglePin}
        onToggleMute={toggleMute}
        onToggleArchive={toggleArchive}
        onDelete={requestDelete}
        emptyMessage="Chats with sellers will appear here."
      />

      <ActionSheet
        visible={liveSheetTarget !== undefined}
        title={liveSheetTarget?.participant.name}
        items={getConversationActions({ conversation: liveSheetTarget, counterpart: 'Seller' })}
        bottomInset={insets.bottom}
        onSelect={handleSheetAction}
        onClose={() => setSheetTarget(undefined)}
      />

      <ConfirmDialog
        visible={confirmation !== undefined}
        destructive
        title={confirmation?.kind === 'block' ? `Block ${name}?` : 'Delete conversation?'}
        message={
          confirmation?.kind === 'block'
            ? 'They will no longer be able to message you, and this chat will be removed from your list.'
            : `Your chat with ${name} will be removed from your list. This can’t be undone.`
        }
        confirmLabel={confirmation?.kind === 'block' ? 'Block' : 'Delete'}
        onConfirm={confirm}
        onCancel={() => setConfirmation(undefined)}
      />

      <ContactPickerModal
        visible={contactPickerVisible}
        contacts={MOCK_CONTACTS}
        onSelectContact={handleSelectContact}
        onClose={() => setContactPickerVisible(false)}
      />

      <DemoRequestChat
        conversation={conversations.find((candidate) => candidate.id === requestId)}
        notify={notify}
        topInset={insets.top}
        bottomInset={insets.bottom}
        onAccept={(conversation) => {
          dispatch({ type: 'accept-request', conversationId: conversation.id });
          dispatch({ type: 'mark-read', conversationId: conversation.id });
        }}
        onDelete={(conversation) => {
          dispatch({ type: 'delete', conversationId: conversation.id });
          notify('Request deleted');
        }}
        onBlock={(conversation) => {
          dispatch({ type: 'delete', conversationId: conversation.id });
          notify(`Blocked ${conversation.participant.name}`);
        }}
        onClose={() => setRequestId(undefined)}
      />

      <CallbackToast message={toast} bottom={insets.bottom + 16} />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.surfaceDim },
    header: {
      height: 56,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.xl,
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    newChatButton: {
      padding: theme.spacing.xs,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
  });
