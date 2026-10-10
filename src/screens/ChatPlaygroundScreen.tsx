import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type ListRenderItem, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ChatListItemRenderer,
  ChatText,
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
  useInAppNotification,
  useThemedStyles,
  type ChatListItem,
  type ChatMessage,
  type ImageAsset,
  type MessageDeliveryStatus,
  type Participant,
  type ReplyReference,
  type Theme,
} from '..';
import { OrderContextBanner } from '../components/chat/commerce/OrderContextBanner';
import { SavedRepliesModal } from '../components/chat/commerce/SavedRepliesModal';
import { PRODUCT_STARTER_QUESTIONS, ProductContextBanner } from '../components/chat/commerce/ProductContextBanner';
import { BlockedBar } from '../components/chat/profile/BlockedBar';
import { MessageRequestBar } from '../components/chat/profile/MessageRequestBar';
import { ConversationIntro } from '../components/chat/profile/ConversationIntro';
import { EmojiPickerSheet } from '../components/chat/shared/EmojiPickerSheet';
import { ForwardPickerModal } from '../components/chat/shared/ForwardPickerModal';
import { InChatSearchBar } from '../components/chat/shared/InChatSearchBar';
import { LoadOlderSpinner } from '../components/chat/shared/LoadOlderSpinner';
import { MessageInfoSheet } from '../components/chat/shared/MessageInfoSheet';
import { MultiSelectActionBar } from '../components/chat/shared/MultiSelectActionBar';
import { ReactionsDetailSheet, type Reactor } from '../components/chat/shared/ReactionsDetailSheet';
import { createAttachmentContent, createVoiceContent, type MessageContent } from '../mocks/attachments';
import {
  QUICK_REPLIES,
  SIMULATED_REPLIES,
} from '../mocks/conversation';
import { CONVERSATIONS } from '../mocks/conversations';
import { ME, PARTICIPANTS } from '../mocks/fixtures';
import { ChatHeader } from './playground/ChatHeader';
import { CallbackToast, useCallbackToast } from './shared/CallbackToast';
import { DemoMessageMenu } from './shared/DemoMessageMenu';
import { demoReplyCaption } from './shared/replyCaption';
import { customerProfile, sellerProfile, userOrders } from '../mocks/profile';
import {
  getCounterpartId,
  getScenario,
  getScenariosFor,
  type PlaygroundScenario,
  type ScenarioViewer,
} from '../mocks/scenarios';
import { DemoUserDetail, INITIAL_CHAT_SAFETY, type ChatSafetyState } from './shared/DemoUserDetail';
import { DemoOrderSheets, type OrderSheetTarget } from './shared/DemoOrderSheets';
import { useDemoActionHandler, type MenuTarget } from './shared/useDemoActions';
import { isOrderLinkedMessage } from '../utils/orderLinked';

/** One-tap replies on the customer's side. */
const CUSTOMER_QUICK_REPLIES: readonly string[] = [
  'Is this still available?',
  'When can I pick it up?',
  'Do you deliver?',
  'Thank you!',
];

const VIEWERS: readonly { id: ScenarioViewer; label: string }[] = [
  { id: 'seller', label: 'Seller view' },
  { id: 'customer', label: 'Customer view' },
];

/** The chat-list id of the conversation this screen shows. */
const PLAYGROUND_CONVERSATION_ID = 'conv-maya';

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

function toReplyReference(message: ChatMessage, participants: Record<string, Participant>): ReplyReference {
  return {
    messageId: message.id,
    senderName: participants[message.senderId]?.name ?? 'Unknown',
    preview: getMessagePreview(message),
    thumbnailUri: message.type === 'image' ? message.payload.image.uri : undefined,
  };
}

/**
 * A realistic conversation built from typed data: composer with attachments
 * and voice, replies, edits, the long-press popover, pinned message, search,
 * multi-select, order context banner, quick replies, media viewer, reaction details,
 * message info sheet, and pagination.
 */
export interface ChatPlaygroundScreenProps {
  /** Which conversation state to preview. */
  scenarioId: string;
  onChangeScenario: (scenarioId: string) => void;
}

/**
 * The Playground: a preview picker over the chat. Each scenario mounts a fresh
 * chat, so no state leaks from one preview into the next.
 */
export function ChatPlaygroundScreen({ scenarioId, onChangeScenario }: ChatPlaygroundScreenProps) {
  const styles = useThemedStyles(createStyles);
  const scenario = getScenario(scenarioId);

  // Keep the selected preview in view, including when the States page opened one far along the row.
  const pickerRef = useRef<ScrollView>(null);
  const chipOffsets = useRef(new Map<string, number>());
  useEffect(() => {
    const timer = setTimeout(() => {
      const x = chipOffsets.current.get(scenario.id);
      if (x !== undefined) pickerRef.current?.scrollTo({ x: Math.max(0, x - 48), animated: true });
    }, 50);
    return () => clearTimeout(timer);
  }, [scenario.id]);

  return (
    <View style={styles.screen}>
      <View style={styles.picker}>
        <View style={styles.viewers} accessibilityRole="tablist" accessibilityLabel="Whose view">
          {VIEWERS.map((entry) => {
            const selected = entry.id === scenario.viewer;
            return (
              <Pressable
                key={entry.id}
                onPress={selected ? undefined : () => onChangeScenario(getCounterpartId(scenario))}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                testID={`viewer-${entry.id}`}
                style={[styles.viewer, selected && styles.viewerSelected]}
              >
                <ChatText variant="labelMedium" color={selected ? 'textPrimary' : 'textSecondary'}>
                  {entry.label}
                </ChatText>
              </Pressable>
            );
          })}
        </View>
        <ScrollView
          ref={pickerRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pickerContent}
          accessibilityRole="tablist"
          accessibilityLabel="Conversation preview"
        >
          {getScenariosFor(scenario.viewer).map((entry) => {
            const selected = entry.id === scenario.id;
            return (
              <Pressable
                key={entry.id}
                onLayout={(event) => chipOffsets.current.set(entry.id, event.nativeEvent.layout.x)}
                onPress={() => onChangeScenario(entry.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={entry.label}
                accessibilityHint={entry.description}
                testID={`scenario-${entry.id}`}
                style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.chipPressed]}
              >
                <ChatText variant="labelMedium" color={selected ? 'textOnAccent' : 'textSecondary'}>
                  {entry.label}
                </ChatText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <PlaygroundChat key={scenario.id} scenario={scenario} />
    </View>
  );
}

function PlaygroundChat({ scenario }: { scenario: PlaygroundScenario }) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  // The viewer is on one side of the deal; everything about "the other person" follows from that.
  const isSeller = scenario.viewer === 'seller';
  const other = isSeller ? customerProfile : sellerProfile;
  const OTHER = other.participant;
  const participants = useMemo<Record<string, Participant>>(() => ({ ...PARTICIPANTS, [OTHER.id]: OTHER }), [OTHER]);
  const { messages, dispatch } = useChatMessages(scenario.messages);
  const { message: toast, notify } = useCallbackToast();

  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<ChatMessage>();
  const [editingId, setEditingId] = useState<string>();
  const [menuTarget, setMenuTarget] = useState<MenuTarget>();
  const [pinnedId, setPinnedId] = useState(scenario.pinnedId);
  const [highlightedId, setHighlightedId] = useState<string>();
  const [isTyping, setIsTyping] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unseenCount, setUnseenCount] = useState(0);
  const [viewer, setViewer] = useState<{ images: ImageAsset[]; index: number }>();

  // In-chat search state
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);

  // Multi-select state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(new Set());

  // Sheet & modal states
  const [showForwardModal, setShowForwardModal] = useState(false);
  const [infoMessage, setInfoMessage] = useState<ChatMessage>();
  const [reactionsDetailMessage, setReactionsDetailMessage] = useState<ChatMessage>();
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiPickerTargetMessage, setEmojiPickerTargetMessage] = useState<ChatMessage>();
  const [showProfileSheet, setShowProfileSheet] = useState(false);
  const [safety, setSafety] = useState<ChatSafetyState>({
    ...INITIAL_CHAT_SAFETY,
    mutedLabel: scenario.muted ? 'Always' : undefined,
    blocked: scenario.blocked === true,
  });
  const [isRequest, setIsRequest] = useState(scenario.isRequest === true);
  const [showProduct, setShowProduct] = useState(scenario.product !== undefined);
  const [reportId, setReportId] = useState<string>();
  const { setConversationMuted } = useInAppNotification();

  // Muting here also silences this chat's in-app banners.
  const isMuted = safety.mutedLabel !== undefined;
  useEffect(() => {
    setConversationMuted(PLAYGROUND_CONVERSATION_ID, isMuted);
  }, [isMuted, setConversationMuted]);
  const { activeOrder, product } = scenario;
  const [showOrderBanner, setShowOrderBanner] = useState(activeOrder !== undefined);
  const [orderSheet, setOrderSheet] = useState<OrderSheetTarget>();
  const [showSavedRepliesModal, setShowSavedRepliesModal] = useState(false);

  // Pagination state
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlderMessages, setHasOlderMessages] = useState(scenario.olderMessages !== undefined);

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
    () =>
      buildChatListItems(messages, {
        firstUnreadMessageId: scenario.unread?.firstUnreadMessageId,
        unreadCount: scenario.unread?.count,
      }),
    [messages, scenario.unread],
  );
  const byId = useMemo(() => new Map(messages.map((message) => [message.id, message])), [messages]);
  const pinned = pinnedId ? byId.get(pinnedId) : undefined;

  // Search matches
  const searchMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];
    const matches: { itemIndex: number; messageId: string }[] = [];
    items.forEach((item, index) => {
      if (item.kind === 'message') {
        const preview = getMessagePreview(item.message).toLowerCase();
        if (preview.includes(query)) {
          matches.push({ itemIndex: index, messageId: item.id });
        }
      }
    });
    return matches;
  }, [items, searchQuery]);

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

  const toggleSelect = useCallback((messageId: string) => {
    // Order cards can't be forwarded or deleted, so they can't join a selection either.
    const message = byIdRef.current.get(messageId);
    if (message && isOrderLinkedMessage(message)) return;
    setSelectedMessageIds((prev) => {
      const next = new Set(prev);
      if (next.has(messageId)) next.delete(messageId);
      else next.add(messageId);
      return next;
    });
  }, []);

  const selectableIds = useMemo(
    () => messages.filter((message) => !isOrderLinkedMessage(message)).map((message) => message.id),
    [messages],
  );

  const onAction = useDemoActionHandler({
    messages,
    dispatch,
    notify,
    onOpenMenu: setMenuTarget,
    onReply: startReply,
    onNavigateToMessage: scrollToMessage,
    onOpenMedia: openMedia,
    onOpenOrderSheet: setOrderSheet,
    onReportMessage: setReportId,
    onShowReactionsDetail: (messageId) => {
      setReactionsDetailMessage(byIdRef.current.get(messageId));
    },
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
          senderId: OTHER.id,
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
        ? { ...stampOutgoing(), type: 'reply', replyTo: toReplyReference(replyTarget, participants), payload: { text } }
        : { ...stampOutgoing(), type: 'text', payload: { text } },
    );
  };

  /** Sends non-text content. Any message type can quote the reply target through `replyTo`. */
  const sendContent = (content: MessageContent) => {
    send({
      ...stampOutgoing(),
      ...content,
      replyTo: replyTarget ? toReplyReference(replyTarget, participants) : undefined,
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

  // Search match cycling
  const goToNextMatch = useCallback(() => {
    if (searchMatches.length === 0) return;
    const nextIndex = (currentMatchIndex + 1) % searchMatches.length;
    setCurrentMatchIndex(nextIndex);
    const match = searchMatches[nextIndex];
    if (match) {
      listRef.current?.scrollToIndex({ index: match.itemIndex, viewPosition: 0.3, animated: true });
      setHighlightedId(match.messageId);
      later(() => setHighlightedId((current) => (current === match.messageId ? undefined : current)), HIGHLIGHT_MS);
    }
  }, [currentMatchIndex, later, searchMatches]);

  const goToPrevMatch = useCallback(() => {
    if (searchMatches.length === 0) return;
    const prevIndex = (currentMatchIndex - 1 + searchMatches.length) % searchMatches.length;
    setCurrentMatchIndex(prevIndex);
    const match = searchMatches[prevIndex];
    if (match) {
      listRef.current?.scrollToIndex({ index: match.itemIndex, viewPosition: 0.3, animated: true });
      setHighlightedId(match.messageId);
      later(() => setHighlightedId((current) => (current === match.messageId ? undefined : current)), HIGHLIGHT_MS);
    }
  }, [currentMatchIndex, later, searchMatches]);

  // Pagination
  const loadOlder = useCallback(() => {
    if (loadingOlder || !hasOlderMessages) return;
    setLoadingOlder(true);
    later(() => {
      dispatch({ type: 'prepend', messages: scenario.olderMessages ?? [] });
      setLoadingOlder(false);
      setHasOlderMessages(false);
      notify('Loaded earlier messages');
    }, 800);
  }, [hasOlderMessages, later, loadingOlder, notify, dispatch, scenario.olderMessages]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const atBottom = contentSize.height - contentOffset.y - layoutMeasurement.height < BOTTOM_THRESHOLD;
    shouldStickToBottom.current = atBottom;
    setIsAtBottom(atBottom);
    if (atBottom) setUnseenCount(0);

    // Pagination trigger: scrolled near top
    if (contentOffset.y <= 10 && hasOlderMessages && !loadingOlder) {
      loadOlder();
    }
  };

  const renderItem = useCallback<ListRenderItem<ChatListItem>>(
    ({ item }) => (
      <ChatListItemRenderer
        item={item}
        sender={item.kind === 'message' ? participants[item.message.senderId] : undefined}
        showAvatar
        selected={item.id === highlightedId || selectedMessageIds.has(item.id)}
        selectionMode={selectionMode}
        onSelectToggle={item.kind === 'message' ? () => toggleSelect(item.id) : undefined}
        lifted={item.id === menuTarget?.messageId}
        formatReplyCaption={demoReplyCaption}
        onAction={onAction}
      />
    ),
    [highlightedId, menuTarget, onAction, participants, selectedMessageIds, selectionMode, toggleSelect],
  );

  // A customer who opened the chat from a listing starts with questions about it.
  const asksAboutProduct = !isSeller && product !== undefined && messages.length === 0;
  const quickReplies = asksAboutProduct
    ? PRODUCT_STARTER_QUESTIONS
    : isSeller
      ? QUICK_REPLIES
      : CUSTOMER_QUICK_REPLIES;
  const showsQuickReplies = !selectionMode && draft.length === 0 && !replyTarget && editingId === undefined;

  const reactorList: Reactor[] = useMemo(() => {
    if (!reactionsDetailMessage?.reactions) return [];
    return reactionsDetailMessage.reactions.flatMap((r) => [
      { participant: OTHER, emoji: r.emoji, reactedAt: 'Today · 10:32 AM' },
    ]);
  }, [OTHER, reactionsDetailMessage]);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ChatHeader
        participant={OTHER}
        subtitle={safety.blocked ? 'Blocked' : isRequest ? 'Message request' : isTyping ? 'Typing…' : 'Online'}
        muted={safety.mutedLabel !== undefined}
        blocked={safety.blocked}
        onPressProfile={() => setShowProfileSheet(true)}
        onSearch={() => setIsSearching(true)}
        onVoiceCall={() => notify(safety.blocked ? `Unblock ${OTHER.name} to call` : 'Start a voice call')}
        onVideoCall={() => notify(safety.blocked ? `Unblock ${OTHER.name} to call` : 'Start a video call')}
      />

      {isSearching ? (
        <InChatSearchBar
          value={searchQuery}
          onChangeText={(text) => {
            setSearchQuery(text);
            setCurrentMatchIndex(0);
          }}
          matchCount={searchMatches.length}
          currentMatchIndex={currentMatchIndex}
          onNextMatch={goToNextMatch}
          onPrevMatch={goToPrevMatch}
          onClose={() => {
            setIsSearching(false);
            setSearchQuery('');
          }}
        />
      ) : null}

      {pinned && !isSearching ? (
        <PinnedMessageBar
          preview={getMessagePreview(pinned)}
          onPress={() => scrollToMessage(pinned.id)}
          onUnpin={() => setPinnedId(undefined)}
        />
      ) : null}

      {product && showProduct && !isSearching ? (
        <ProductContextBanner
          product={product}
          onPress={() => notify('Open the product')}
          onDismiss={() => setShowProduct(false)}
        />
      ) : null}

      {activeOrder && showOrderBanner && !isSearching ? (
        <OrderContextBanner
          orderId={activeOrder.orderId}
          status={activeOrder.status}
          itemCount={activeOrder.itemCount}
          total={activeOrder.total}
          onPress={() => scrollToMessage(activeOrder.messageId)}
          onDismiss={() => setShowOrderBanner(false)}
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
          ListHeaderComponent={
            hasOlderMessages ? (
              <LoadOlderSpinner loading={loadingOlder} hasMore />
            ) : (
              // The conversation opens with who you're talking to and the Deal Safely notice.
              <ConversationIntro
                user={other}
                onViewProfile={() => setShowProfileSheet(true)}
                onReadSafety={() => notify('Open the Deal Safely guidelines')}
              />
            )
          }
          ListFooterComponent={isTyping ? <TypingIndicator sender={OTHER} showAvatar /> : null}
          onContentSizeChange={() => {
            if (shouldStickToBottom.current) listRef.current?.scrollToEnd({ animated: false });
          }}
          onScroll={handleScroll}
          scrollEventThrottle={32}
          onScrollToIndexFailed={({ averageItemLength, index }) => {
            listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: true });
          }}
        />
        <ScrollToBottomButton visible={!isAtBottom} unseenCount={unseenCount} onPress={scrollToBottom} />
        <CallbackToast message={toast} bottom={12} />
      </View>

      {selectionMode ? (
        <MultiSelectActionBar
          selectedCount={selectedMessageIds.size}
          totalCount={selectableIds.length}
          onSelectAll={() => setSelectedMessageIds(new Set(selectableIds))}
          onForward={() => setShowForwardModal(true)}
          onDelete={() => {
            dispatch({ type: 'batch-delete', messageIds: Array.from(selectedMessageIds) });
            notify(`Deleted ${selectedMessageIds.size} message(s)`);
            setSelectionMode(false);
            setSelectedMessageIds(new Set());
          }}
          onCancel={() => {
            setSelectionMode(false);
            setSelectedMessageIds(new Set());
          }}
          bottomInset={insets.bottom}
        />
      ) : isRequest ? (
        <MessageRequestBar
          name={OTHER.name}
          bottomInset={insets.bottom}
          onAccept={() => {
            setIsRequest(false);
            notify('Request accepted');
          }}
          onDelete={() => notify('Request deleted: the chat is removed from your list')}
          onBlock={() => {
            setIsRequest(false);
            setSafety((current) => ({ ...current, blocked: true }));
          }}
        />
      ) : safety.blocked ? (
        <BlockedBar
          name={OTHER.name}
          bottomInset={insets.bottom}
          onUnblock={() => {
            setSafety((current) => ({ ...current, blocked: false }));
            notify(`Unblocked ${OTHER.name}`);
          }}
        />
      ) : (
        <>
          {showsQuickReplies ? (
            <QuickReplies
              replies={quickReplies}
              onSelect={(reply) => {
                // Opening from a listing: the first message brings the product with it.
                if (asksAboutProduct && product) {
                  sendContent({ type: 'product', payload: { ...product, actions: undefined } });
                }
                sendText(reply);
              }}
              // Saved replies are a seller tool.
              onOpenMore={isSeller ? () => setShowSavedRepliesModal(true) : undefined}
            />
          ) : null}
          <MessageComposer
            value={draft}
            onChangeText={setDraft}
            onSubmit={handleSubmit}
            replyTo={replyTarget ? toReplyReference(replyTarget, participants) : undefined}
            onCancelReply={() => setReplyTarget(undefined)}
            isEditing={editingId !== undefined}
            onCancelEdit={() => {
              setEditingId(undefined);
              setDraft('');
            }}
            onAttach={(option) => sendContent(createAttachmentContent(option, sentCount.current + 1))}
            onSendVoice={({ durationSeconds }) => sendContent(createVoiceContent(durationSeconds))}
            onOpenEmojiPicker={() => {
              setEmojiPickerTargetMessage(undefined);
              setShowEmojiPicker(true);
            }}
            participants={Object.values(participants)}
            hashtags={['order12', 'pickup', 'esewa', 'support', 'briz', 'discount']}
            bottomInset={insets.bottom}
          />
        </>
      )}

      {/* Popovers & Sheets */}
      <DemoMessageMenu
        message={menuTarget ? byId.get(menuTarget.messageId) : undefined}
        anchor={menuTarget?.anchor}
        reportTarget={reportId ? byId.get(reportId) : undefined}
        onChangeReportTarget={(message) => setReportId(message?.id)}
        reportName={OTHER.name}
        dispatch={dispatch}
        notify={notify}
        onClose={() => setMenuTarget(undefined)}
        onReply={(message) => startReply(message.id)}
        onPin={(message) => setPinnedId(message.id)}
        onInfo={(message) => setInfoMessage(message)}
        onSelect={(message) => {
          setSelectionMode(true);
          setSelectedMessageIds(new Set([message.id]));
        }}
        onForward={(message) => {
          setSelectedMessageIds(new Set([message.id]));
          setShowForwardModal(true);
        }}
        onOpenFullEmojiPicker={(message) => {
          setEmojiPickerTargetMessage(message);
          setShowEmojiPicker(true);
        }}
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

      <ForwardPickerModal
        visible={showForwardModal}
        conversations={CONVERSATIONS}
        messageCount={selectedMessageIds.size || 1}
        onForward={(targets) => {
          notify(`Forwarded ${selectedMessageIds.size || 1} message(s) to ${targets.length} chat(s)`);
          setShowForwardModal(false);
          setSelectionMode(false);
          setSelectedMessageIds(new Set());
        }}
        onClose={() => setShowForwardModal(false)}
      />

      <MessageInfoSheet
        visible={infoMessage !== undefined}
        message={infoMessage}
        onClose={() => setInfoMessage(undefined)}
      />

      <ReactionsDetailSheet
        visible={reactionsDetailMessage !== undefined}
        reactions={reactionsDetailMessage?.reactions ?? []}
        reactors={reactorList}
        onClose={() => setReactionsDetailMessage(undefined)}
      />

      <EmojiPickerSheet
        visible={showEmojiPicker}
        onSelectEmoji={(emoji) => {
          if (emojiPickerTargetMessage) {
            dispatch({ type: 'toggle-reaction', messageId: emojiPickerTargetMessage.id, emoji });
            setEmojiPickerTargetMessage(undefined);
          } else {
            setDraft((prev) => prev + emoji);
          }
        }}
        onClose={() => {
          setShowEmojiPicker(false);
          setEmojiPickerTargetMessage(undefined);
        }}
      />

      <DemoUserDetail
        visible={showProfileSheet}
        user={other}
        orders={userOrders}
        safety={safety}
        onChangeSafety={setSafety}
        pinnedPreview={pinned ? getMessagePreview(pinned) : undefined}
        onPressPinned={pinned ? () => scrollToMessage(pinned.id) : undefined}
        onSearchInChat={() => setIsSearching(true)}
        notify={notify}
        topInset={insets.top}
        bottomInset={insets.bottom}
        onClose={() => setShowProfileSheet(false)}
      />

      <DemoOrderSheets
        target={orderSheet}
        message={orderSheet ? byId.get(orderSheet.messageId) : undefined}
        onAction={onAction}
        dispatch={dispatch}
        notify={notify}
        onClose={() => setOrderSheet(undefined)}
      />

      <SavedRepliesModal
        visible={showSavedRepliesModal}
        onSelect={(reply) => {
          setShowSavedRepliesModal(false);
          sendText(reply);
        }}
        onClose={() => setShowSavedRepliesModal(false)}
      />
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.background },
    picker: {
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    viewers: {
      flexDirection: 'row',
      marginHorizontal: theme.spacing.xl,
      marginTop: theme.spacing.md,
      padding: theme.spacing.xxs,
      borderRadius: theme.radius.md + theme.spacing.xxs,
      backgroundColor: theme.colors.surfaceContainer,
    },
    viewer: {
      flex: 1,
      minHeight: 28,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.md,
    },
    viewerSelected: { backgroundColor: theme.colors.surface, boxShadow: theme.shadows.sm },
    pickerContent: { paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.md, gap: theme.spacing.md },
    chip: {
      minHeight: 32,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    chipSelected: { backgroundColor: theme.colors.accentPrimary },
    chipPressed: { opacity: 0.7 },
    listArea: { flex: 1 },
    listContent: { paddingVertical: theme.spacing.md },
  });
