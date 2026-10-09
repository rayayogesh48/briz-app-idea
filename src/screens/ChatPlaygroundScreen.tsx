import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View, type ListRenderItem } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ChatListItemRenderer,
  MediaViewer,
  MessageComposer,
  PinnedMessageBar,
  QuickReplies,
  ScrollToBottomButton,
  TypingIndicator,
  buildChatListItems,
  getMessageImages,
  getMessagePreview,
  useChatMessages,
  useThemedStyles,
  type ChatListItem,
  type ChatMessage,
  type ImageAsset,
  type MessageDeliveryStatus,
  type ReplyReference,
  type Theme,
} from '..';
import { createAttachmentContent, createVoiceContent, type MessageContent } from '../mocks/attachments';
import { CONVERSATION, FIRST_UNREAD_MESSAGE_ID, QUICK_REPLIES, SIMULATED_REPLIES, UNREAD_COUNT } from '../mocks/conversation';
import { MAYA, ME, PARTICIPANTS } from '../mocks/fixtures';
import { ChatHeader } from './playground/ChatHeader';
import { CallbackToast, useCallbackToast } from './shared/CallbackToast';
import { DemoMessageMenu } from './shared/DemoMessageMenu';
import { demoReplyCaption } from './shared/replyCaption';
import { useDemoActionHandler, type MenuTarget } from './shared/useDemoActions';

const DELIVERY_STEPS: readonly { status: MessageDeliveryStatus; afterMs: number }[] = [
  { status: 'sent', afterMs: 600 },
  { status: 'delivered', afterMs: 1400 },
  { status: 'read', afterMs: 2600 },
];
/** The other side starts typing after reading, then answers. */
const TYPING_STARTS_MS = 3000;
const REPLY_ARRIVES_MS = 5200;
const HIGHLIGHT_MS = 1600;
/** How close to the end still counts as "at the bottom". */
const BOTTOM_THRESHOLD = 80;

const keyExtractor = (item: ChatListItem) => item.id;

function toReplyReference(message: ChatMessage): ReplyReference {
  return {
    messageId: message.id,
    senderName: PARTICIPANTS[message.senderId]?.name ?? 'Unknown',
    preview: getMessagePreview(message),
    thumbnailUri: message.type === 'image' ? message.payload.image.uri : undefined,
  };
}

/**
 * A realistic conversation built from typed data: composer with attachments
 * and voice, replies, edits, the long-press popover, a pinned message, quick
 * replies, a media viewer, and a simulated other side that types and answers.
 */
export function ChatPlaygroundScreen() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { messages, dispatch } = useChatMessages(CONVERSATION);
  const { message: toast, notify } = useCallbackToast();

  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<ChatMessage>();
  const [editingId, setEditingId] = useState<string>();
  const [menuTarget, setMenuTarget] = useState<MenuTarget>();
  const [pinnedId, setPinnedId] = useState<string | undefined>('c-12');
  const [highlightedId, setHighlightedId] = useState<string>();
  const [isTyping, setIsTyping] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unseenCount, setUnseenCount] = useState(0);
  const [viewer, setViewer] = useState<{ images: ImageAsset[]; index: number }>();

  const listRef = useRef<FlatList<ChatListItem>>(null);
  const shouldStickToBottom = useRef(true);
  const sentCount = useRef(0);
  const replyCount = useRef(0);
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
    return () => pending.forEach(clearTimeout);
  }, []);

  const items = useMemo(
    () => buildChatListItems(messages, { firstUnreadMessageId: FIRST_UNREAD_MESSAGE_ID, unreadCount: UNREAD_COUNT }),
    [messages],
  );
  const byId = useMemo(() => new Map(messages.map((message) => [message.id, message])), [messages]);
  const pinned = pinnedId ? byId.get(pinnedId) : undefined;

  // Read the latest items through refs so the action handler below stays stable.
  const itemsRef = useRef(items);
  const byIdRef = useRef(byId);
  useEffect(() => {
    itemsRef.current = items;
    byIdRef.current = byId;
  }, [items, byId]);

  const scrollToMessage = useCallback(
    (messageId: string) => {
      const index = itemsRef.current.findIndex((item) => item.id === messageId);
      if (index < 0) return notify('That message is no longer available');
      listRef.current?.scrollToIndex({ index, viewPosition: 0.3, animated: true });
      // Flash the row so the eye lands on it after the jump.
      setHighlightedId(messageId);
      later(() => setHighlightedId((current) => (current === messageId ? undefined : current)), HIGHLIGHT_MS);
    },
    [later, notify],
  );

  const scrollToBottom = useCallback(() => {
    shouldStickToBottom.current = true;
    listRef.current?.scrollToEnd({ animated: true });
    setUnseenCount(0);
  }, []);

  const startReply = useCallback((messageId: string) => {
    setEditingId(undefined);
    setReplyTarget(byIdRef.current.get(messageId));
  }, []);

  const openMedia = useCallback(
    (messageId: string, index: number) => {
      const message = byIdRef.current.get(messageId);
      const images = message ? getMessageImages(message) : [];
      if (images.length === 0) return notify('Open the video player');
      setViewer({ images, index });
    },
    [notify],
  );

  const onAction = useDemoActionHandler({
    messages,
    dispatch,
    notify,
    onOpenMenu: setMenuTarget,
    onReply: startReply,
    onNavigateToMessage: scrollToMessage,
    onOpenMedia: openMedia,
  });

  const simulateDelivery = (messageId: string) => {
    DELIVERY_STEPS.forEach(({ status, afterMs }) => {
      later(() => dispatch({ type: 'set-delivery-status', messageId, status }), afterMs);
    });
  };

  /** The other side reads, types for a moment, then sends a canned answer. */
  const simulateReply = () => {
    later(() => setIsTyping(true), TYPING_STARTS_MS);
    later(() => {
      const text = SIMULATED_REPLIES[replyCount.current % SIMULATED_REPLIES.length] ?? '';
      replyCount.current += 1;
      setIsTyping(false);
      dispatch({
        type: 'append',
        message: {
          id: `reply-${replyCount.current}`,
          type: 'text',
          senderId: MAYA.id,
          direction: 'incoming',
          createdAt: new Date().toISOString(),
          payload: { text },
        },
      });
      // Don't yank the list if the user is reading older messages; count it instead.
      if (!shouldStickToBottom.current) setUnseenCount((count) => count + 1);
    }, REPLY_ARRIVES_MS);
  };

  const stampOutgoing = () => {
    sentCount.current += 1;
    return {
      id: `local-${sentCount.current}`,
      senderId: ME.id,
      direction: 'outgoing',
      createdAt: new Date().toISOString(),
      deliveryStatus: 'sending',
    } as const;
  };

  const send = (message: ChatMessage) => {
    shouldStickToBottom.current = true;
    dispatch({ type: 'append', message });
    setReplyTarget(undefined);
    simulateDelivery(message.id);
    simulateReply();
  };

  const sendText = (text: string) => {
    send(
      replyTarget
        ? { ...stampOutgoing(), type: 'reply', replyTo: toReplyReference(replyTarget), payload: { text } }
        : { ...stampOutgoing(), type: 'text', payload: { text } },
    );
  };

  /** Sends non-text content. Any message type can quote the reply target through `replyTo`. */
  const sendContent = (content: MessageContent) => {
    send({
      ...stampOutgoing(),
      ...content,
      replyTo: replyTarget ? toReplyReference(replyTarget) : undefined,
    });
  };

  const handleSubmit = () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');

    if (editingId) {
      dispatch({ type: 'edit-text', messageId: editingId, text });
      setEditingId(undefined);
      return;
    }
    sendText(text);
  };

  const renderItem = useCallback<ListRenderItem<ChatListItem>>(
    ({ item }) => (
      <ChatListItemRenderer
        item={item}
        sender={item.kind === 'message' ? PARTICIPANTS[item.message.senderId] : undefined}
        showAvatar
        selected={item.id === highlightedId}
        lifted={item.id === menuTarget?.messageId}
        formatReplyCaption={demoReplyCaption}
        onAction={onAction}
      />
    ),
    [highlightedId, menuTarget, onAction],
  );

  const showsQuickReplies = draft.length === 0 && !replyTarget && editingId === undefined;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ChatHeader
        participant={MAYA}
        subtitle={isTyping ? 'Typing…' : 'Online'}
        onVoiceCall={() => notify('Start a voice call')}
        onVideoCall={() => notify('Start a video call')}
      />
      {pinned ? (
        <PinnedMessageBar
          preview={getMessagePreview(pinned)}
          onPress={() => scrollToMessage(pinned.id)}
          onUnpin={() => setPinnedId(undefined)}
        />
      ) : null}

      <View style={styles.listArea}>
        <FlatList
          ref={listRef}
          data={items}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          initialNumToRender={items.length}
          windowSize={11}
          ListFooterComponent={isTyping ? <TypingIndicator sender={MAYA} showAvatar /> : null}
          // Follow new content only when the user is already at the bottom (or just sent something).
          onContentSizeChange={() => {
            if (shouldStickToBottom.current) listRef.current?.scrollToEnd({ animated: false });
          }}
          onScroll={({ nativeEvent }) => {
            const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
            const atBottom = contentSize.height - contentOffset.y - layoutMeasurement.height < BOTTOM_THRESHOLD;
            shouldStickToBottom.current = atBottom;
            setIsAtBottom(atBottom);
            if (atBottom) setUnseenCount(0);
          }}
          scrollEventThrottle={32}
          onScrollToIndexFailed={({ averageItemLength, index }) => {
            listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: true });
          }}
        />
        <ScrollToBottomButton visible={!isAtBottom} unseenCount={unseenCount} onPress={scrollToBottom} />
        <CallbackToast message={toast} bottom={12} />
      </View>

      {showsQuickReplies ? <QuickReplies replies={QUICK_REPLIES} onSelect={sendText} /> : null}
      <MessageComposer
        value={draft}
        onChangeText={setDraft}
        onSubmit={handleSubmit}
        replyTo={replyTarget ? toReplyReference(replyTarget) : undefined}
        onCancelReply={() => setReplyTarget(undefined)}
        isEditing={editingId !== undefined}
        onCancelEdit={() => {
          setEditingId(undefined);
          setDraft('');
        }}
        onAttach={(option) => sendContent(createAttachmentContent(option, sentCount.current + 1))}
        onSendVoice={({ durationSeconds }) => sendContent(createVoiceContent(durationSeconds))}
        bottomInset={insets.bottom}
      />

      <DemoMessageMenu
        message={menuTarget ? byId.get(menuTarget.messageId) : undefined}
        anchor={menuTarget?.anchor}
        dispatch={dispatch}
        notify={notify}
        onClose={() => setMenuTarget(undefined)}
        onReply={(message) => startReply(message.id)}
        onPin={(message) => setPinnedId(message.id)}
        onEdit={(message) => {
          setReplyTarget(undefined);
          setEditingId(message.id);
          setDraft(getMessagePreview(message));
        }}
      />

      <MediaViewer
        visible={viewer !== undefined}
        images={viewer?.images ?? []}
        initialIndex={viewer?.index}
        topInset={insets.top}
        onClose={() => setViewer(undefined)}
      />
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.background },
    listArea: { flex: 1 },
    listContent: { paddingVertical: theme.spacing.md },
  });
