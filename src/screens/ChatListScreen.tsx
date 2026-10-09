import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ActionSheet,
  ChatText,
  ConfirmDialog,
  ConversationList,
  conversationsReducer,
  formatConversationTime,
  getConversationActions,
  useThemedStyles,
  type ConversationActionId,
  type ConversationSummary,
  type Theme,
} from '..';
import { CHAT_LIST_NOW, CONVERSATIONS } from '../mocks/conversations';
import { CallbackToast, useCallbackToast } from './shared/CallbackToast';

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
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { message: toast, notify } = useCallbackToast();

  const [conversations, dispatch] = useReducer(conversationsReducer, CONVERSATIONS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sheetTarget, setSheetTarget] = useState<ConversationSummary>();
  const [confirmation, setConfirmation] = useState<PendingConfirmation>();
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

  const name = confirmation?.conversation.participant.name ?? '';
  // Read the sheet's conversation from live state so its toggle labels are current.
  const liveSheetTarget = sheetTarget && conversations.find((candidate) => candidate.id === sheetTarget.id);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <ChatText variant="titleLarge" accessibilityRole="header">
          Chats
        </ChatText>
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

      <CallbackToast message={toast} bottom={insets.bottom + 16} />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.surfaceDim },
    header: {
      height: 56,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xl,
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
  });
