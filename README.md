# Briz Chat UI

A reusable chat and messaging component library for React Native (Expo, TypeScript). It covers the everyday message types you know from WhatsApp, Telegram and iMessage, plus the Briz commerce cards — order requests, confirmations, pickup details, offers and status updates — built from the Briz App design system.

This is a UI kit, not a messaging app. There is no backend, auth or networking: components render typed data and report what the user did through callbacks.

- 30 message types behind one `MessageRenderer`, typed as a discriminated union
- One message shell (alignment, tail, timestamp, delivery status, reactions, gestures) shared by every type
- Design tokens with a `ThemeProvider`; light theme from Figma, dark theme included
- A component gallery and a chat playground to see and poke at everything

## Run the demo

```bash
npm install
npx expo start
```

Press `i` for iOS, `a` for Android, or `w` for web. The app opens on the **Gallery** (every component, by category); **Chats** is the conversation list, and the **Playground** tab is a working conversation. The moon icon switches themes.

The library uses Reanimated and Gesture Handler, which Expo Go bundles. If you add other native modules, switch to a development build (`npx expo run:ios` / `npx expo run:android`).

```bash
npm test            # Jest: routing, reducers, action buttons, utilities
npm run typecheck   # tsc --noEmit
npx expo lint
```

## Setup in an app

Everything is exported from `src/index.ts`. Wrap your app once:

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider } from './src';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>{/* your screens */}</ThemeProvider>
    </GestureHandlerRootView>
  );
}
```

`GestureHandlerRootView` is required for swipe-to-reply. `ThemeProvider` is optional; without it components use the light theme.

**Fonts.** The default typography names the Inter weights from `@expo-google-fonts/inter` (`Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`, `Inter_700Bold`). Load them before rendering — see `App.tsx` — or point the theme at your own font (below).

## Usage

### A text message

```tsx
import { MessageRenderer, type ChatMessage } from './src';

const message: ChatMessage = {
  id: 'm1',
  type: 'text',
  senderId: 'maya',
  direction: 'incoming',
  createdAt: '2026-08-31T09:30:00',
  payload: { text: 'Hi! Is the 20W charger in stock?' },
};

<MessageRenderer message={message} />;
```

### An image message

```tsx
const image: ChatMessage = {
  id: 'm2',
  type: 'image',
  senderId: 'me',
  direction: 'outgoing',
  createdAt: '2026-08-31T09:31:00',
  deliveryStatus: 'read',
  payload: {
    image: { uri: 'https://example.com/shelf.jpg', width: 800, height: 600, alt: 'Charger shelf' },
    caption: 'Top row.',
  },
};

<MessageRenderer message={image} onAction={handleAction} />;
```

`width` and `height` are the image's intrinsic size; the bubble reserves the right space before the image loads.

### A reply

```tsx
const reply: ChatMessage = {
  id: 'm3',
  type: 'reply',
  senderId: 'maya',
  direction: 'incoming',
  createdAt: '2026-08-31T09:32:00',
  replyTo: { messageId: 'm1', senderName: 'Downtown Electronics', preview: 'Yes — we have six left.' },
  payload: { text: 'Please reserve one for me.' },
};
```

Replies are drawn the Messenger / Instagram way: a caption ("You replied to Maya") and a muted copy of the original sit above the reply bubble, which tucks over it. Any message type can carry `replyTo` — an image or an order card can be a reply too. Pass `formatReplyCaption` to `MessageRenderer` to change the caption wording, for example to say "replied to you". `forwardedFrom` adds an attribution line inside the bubble.

### An order request

```tsx
const order: ChatMessage = {
  id: 'm4',
  type: 'order-request',
  senderId: 'maya',
  direction: 'incoming',
  createdAt: '2026-08-31T09:34:00',
  payload: {
    orderId: '12',
    items: [
      {
        id: 'cable',
        name: 'USB-C to USB-C Fast Charging Cable 1.5m',
        quantity: 1,
        unitPrice: { amount: 350, currency: 'NPR' },
        proposedUnitPrice: { amount: 300, currency: 'NPR' }, // struck-through original + "Proposed" tag
      },
      { id: 'charger', name: '20W Fast Charger', quantity: 1, unitPrice: { amount: 1200, currency: 'NPR' } },
    ],
    total: { amount: 4250, currency: 'NPR' },
    notes: 'Please pack both items together.',
    actions: [{ id: 'review-order' }, { id: 'decline', variant: 'dangerGhost' }],
  },
};
```

#### Order outcomes

Every commerce payload accepts an `outcome`, shown as a notice at the bottom of the card:

| `outcome` | Notice | Final |
| --- | --- | --- |
| `accepted` | This order was accepted. | yes |
| `declined-by-seller` | This order was declined by seller. | yes |
| `declined-by-customer` | This order was declined by customer. | yes |
| `modified-by-seller` | This order was modified by seller. | no |
| `expired` | This order was expired. | yes |
| `cancelled-by-customer` | This order was cancelled by customer. | yes |
| `picked-up` | This order was picked up. | yes |
| `delivered` | This order was delivered. | yes |

A final outcome replaces the action buttons. `modified-by-seller` is not final: the notice appears and the buttons stay so the customer can respond. Tone, icon and copy live in `ORDER_OUTCOMES` (`src/components/chat/commerce/orderOutcomes.ts`); pass `outcomeLabels={{ expired: '…' }}` to a commerce message to change the wording.

While one card action is pending, the card's other buttons are disabled, so "Accept" and "Decline" cannot both be submitted.

### A whole conversation

```tsx
import { FlatList } from 'react-native';
import { ChatListItemRenderer, buildChatListItems, type ChatMessage } from './src';

function Conversation({ messages }: { messages: ChatMessage[] }) {
  // Adds date dividers and first / middle / last group positions.
  const items = useMemo(() => buildChatListItems(messages), [messages]);

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ChatListItemRenderer item={item} showAvatar onAction={handleAction} />}
    />
  );
}
```

Pass `{ firstUnreadMessageId, unreadCount }` as the second argument to insert an unread divider. `MessageRenderer` and `ChatListItemRenderer` are memoised, so keep `onAction` stable with `useCallback`.

### Handling an actionable card

Every interaction arrives through one typed callback:

```tsx
import type { MessageActionHandler } from './src';

const handleAction: MessageActionHandler = useCallback((action) => {
  switch (action.type) {
    case 'commerce-action':
      if (action.actionId === 'review-order') {
        // Returning a promise puts the button in its loading state and blocks
        // repeat presses until it settles. A rejection shows "Try again".
        return api.acceptOrder(action.orderId);
      }
      return;
    case 'open-link':
      return Linking.openURL(action.url);
    case 'toggle-reaction':
      return dispatch({ type: 'toggle-reaction', messageId: action.messageId, emoji: action.emoji });
    case 'long-press':
      return openMenu(action.messageId);
    case 'swipe-reply':
      return startReply(action.messageId);
  }
}, []);
```

### The long-press menu

`MessageActions` is a popover anchored to the pressed bubble: quick reactions above it, actions below it, the rest of the chat dimmed. The `long-press` action carries the bubble's on-screen rectangle as `anchor`.

```tsx
const [menu, setMenu] = useState<{ messageId: string; anchor?: AnchorRect }>();
// in onAction:  case 'long-press': return setMenu({ messageId: action.messageId, anchor: action.anchor });

<MessageRenderer message={message} lifted={menu?.messageId === message.id} onAction={handleAction} />

<MessageActions
  visible={menu !== undefined}
  anchor={menu?.anchor}
  direction={message.direction}
  preview={<MessageBubblePreview message={message} />}
  actions={['reply', 'forward', 'copy', 'delete']}
  insets={insets}
  onSelectAction={handleMenuAction}
  onSelectReaction={toggleReaction}
  onClose={() => setMenu(undefined)}
/>
```

`preview` draws a copy of the bubble above the backdrop, and `lifted` hides the original underneath it. The stack stays where the bubble was pressed when it fits, slides to stay on screen when it doesn't, and clips a bubble taller than the screen.

### Deleting a message

```tsx
<DeleteMessageDialog
  visible={target !== undefined}
  canDeleteForEveryone={target?.direction === 'outgoing' && target.type !== 'deleted'}
  onCancel={() => setTarget(undefined)}
  onConfirm={(scope) => {
    dispatch(scope === 'for-everyone'
      ? { type: 'delete-for-everyone', messageId: target.id }   // leaves a placeholder
      : { type: 'delete', messageId: target.id });              // removes it from this user's list
    setTarget(undefined);
  }}
/>
```

"Delete for everyone" turns the message into a `deleted` message, rendered by `DeletedMessage` as "You deleted this message" or "This message was deleted". It keeps its id, sender, position and time; content, quote and reactions are dropped. Who may delete for everyone, and for how long, is the app's rule — the dialog only shows the option when `canDeleteForEveryone` is set.

`MessageAction` (in `src/types/actions.ts`) lists every action: `open-media`, `open-file`, `poll-vote`, `event-rsvp`, `payment-action`, `card-action`, `contact-action`, `open-location`, `press-reply-preview`, `press-mention`, `press-hashtag`, `retry-send`, `call-back` and the ones above.

### The composer

```tsx
<MessageComposer
  value={draft}
  onChangeText={setDraft}
  onSubmit={sendText}
  onAttach={(option) => openPicker(option)}        // 'photos' | 'camera' | 'document' | 'location' | 'contact' | 'poll' | 'payment' | 'event'
  onSendVoice={({ durationSeconds }) => sendVoice(durationSeconds)}
  replyTo={replyReference}
  onCancelReply={clearReply}
  bottomInset={insets.bottom}
/>
```

The trailing button is a microphone while the input is empty and "send" once there is text. Leave out `onAttach` or `onSendVoice` to hide that control, and pass `attachmentOptions` to choose which entries the attach menu lists. The composer reports choices; opening the photo library, camera or file picker is the app's job.

### Around the conversation

These sit beside the message list rather than inside a bubble. `src/screens/ChatPlaygroundScreen.tsx` uses all of them together.

| Component | What it does |
| --- | --- |
| `TypingIndicator` | Incoming bubble with pulsing dots; use it as the list footer while the other side types |
| `ScrollToBottomButton` | Floating button shown when scrolled up, with a badge counting messages that arrived meanwhile |
| `PinnedMessageBar` | Bar under the header for one pinned message; tap to jump, X to unpin |
| `QuickReplies` | One-tap suggested replies above the composer |
| `ConnectionBanner` | Offline / connecting / back-online strip under the header |
| `MediaViewer` | Full-screen image viewer with swipe between images and a position counter (no zoom) |

To open the viewer from a message, handle the `open-media` action and pass `getMessageImages(message)` and the action's `index`. To highlight a message after jumping to it, set `selected` on its `MessageRenderer` for a moment.

### The chat list

```tsx
const [conversations, dispatch] = useReducer(conversationsReducer, initialConversations);

<ConversationList
  conversations={conversations}
  loading={isFirstLoad}
  refreshing={refreshing}
  onRefresh={refetch}
  onOpen={openConversation}
  onLongPress={setSheetTarget}
  onToggleRead={(c) => dispatch({ type: 'toggle-read', conversationId: c.id })}
  onTogglePin={(c) => dispatch({ type: 'toggle-pin', conversationId: c.id })}
  onToggleMute={(c) => dispatch({ type: 'toggle-mute', conversationId: c.id })}
  onDelete={confirmDelete}
/>

<ActionSheet
  visible={sheetTarget !== undefined}
  items={getConversationActions({ conversation: sheetTarget, counterpart: 'Seller' })}
  onSelect={handleSheetAction}
  onClose={() => setSheetTarget(undefined)}
/>
```

`ConversationList` owns the view state — search query, filter, which row is swiped open — and sorts pinned conversations first. The conversations and every change to them stay with you; `conversationsReducer` is an optional pure reducer for those changes.

What a `ConversationSummary` can show:

| Field | Effect on the row |
| --- | --- |
| `unreadCount` | Bold preview, accent time, count badge (capped at 99+) |
| `markedUnread` | Same emphasis with a dot instead of a number |
| `isOnline` | Green presence dot on the avatar; listed in the "active now" row |
| `isTyping` | "Typing…" replaces the preview |
| `draft` | "Draft: …" replaces the preview |
| `preview.fromMe` + `deliveryStatus` | "You: …" with the sent / delivered / read tick |
| `preview.kind` | Icon for photo, order, voice or file |
| `isPinned` | Pin icon; sorted to the top |
| `isMuted` | Muted icon; unread badge turns grey |

Rows swipe right for Read / Pin and left for Mute / Delete; pass only the callbacks you want and the others are left out. Each swipe action and the long press is also exposed as an accessibility action. The pieces are exported individually too: `ConversationListItem`, `ConversationSearchBar`, `ConversationFilterChips`, `ActiveNowStrip`, `ConversationListSkeleton`, `SwipeActionsRow`, `ActionSheet` and `ConfirmDialog`. `src/screens/ChatListScreen.tsx` wires all of it together, and the Gallery's "Chat list" tab shows every state.

## How it fits together

```
MessageRenderer            picks the presentation for the message type
└─ MessageRow              the shell: alignment, avatar, long-press, swipe, reactions, footer
   └─ MessageBubble        surface, border, radius, tail; provides direction + accent to content
      ├─ MessageHeader / ReplyPreview    (when forwarded or replying)
      └─ MessageContent    exhaustive switch → TextBubble, ImageMessage, PollMessage, …
```

Content components never deal with direction, timestamps or delivery state, and the shell never looks at payloads. That separation is why a bubble can hold several blocks (reply preview + text, image + caption, order details + buttons).

Content components are also usable on their own, with plain props and no message object:

```tsx
<MessageBubble direction="incoming" padding="card" fullWidth>
  <OrderRequestMessage order={payload} onAction={(actionId) => handle(actionId)} />
</MessageBubble>
```

### Components

| Category | Components |
| --- | --- |
| Text | `TextBubble`, `ReplyMessage`, `ForwardedMessage`, `DeletedMessage`, `LinkPreviewMessage`, `RichTextMessage` |
| Media | `ImageMessage`, `ImageGalleryMessage`, `VideoMessage`, `VideoNoteMessage`, `VoiceMessage`, `AudioFileMessage`, `GIFMessage`, `StickerMessage` |
| Files | `FileMessage` and the `PDFMessage`, `DocumentMessage`, `SpreadsheetMessage`, `GenericFileMessage` variants |
| Interactive | `PollMessage`, `LocationMessage`, `ContactMessage`, `EventMessage`, `PaymentMessage`, `ActionCardMessage` |
| System | `DateDivider`, `UnreadDivider`, `CallEventMessage`, `SystemNotice` |
| Commerce | `OrderRequestMessage`, `OrderConfirmationMessage`, `OfferReviewMessage`, `PickupInformationMessage`, `OrderStatusMessage`, `OrderTimelineMessage`, `ProductMessage` |
| Commerce sections | `CommerceMessageCard`, `CommerceCardHeader`, `OrderItemRow`, `OrderItemList`, `PriceComparison`, `OrderSummary`, `OrderReference`, `ScheduleInfo`, `ContactInfo`, `CommerceNote`, `CommerceStatusBadge`, `CommerceInfoNotice`, `CommerceCardActions` |
| Chat list | `ConversationList`, `ConversationListItem`, `ConversationSearchBar`, `ConversationFilterChips`, `ActiveNowStrip`, `ConversationListSkeleton`, `SwipeActionsRow`, `ActionSheet`, `ConfirmDialog` |
| Composer | `MessageComposer`, `AttachmentMenu`, `VoiceRecorderBar` |
| Shared | `MessageRow`, `MessageBubble`, `MessageTail`, `MessageHeader`, `MessageFooter`, `MessageTimestamp`, `DeliveryStatus`, `MessageReactions`, `ReplyPreview`, `MediaCaption`, `MessageActions`, `DeleteMessageDialog`, `ReplyQuote`, `MessageAvatar`, `StatusBadge`, `MessageActionButton`, `MessageDivider`, `ChatImage`, `ProgressBar` |

Props are documented in each component's file; the Gallery shows every one in use.

### `MessageRenderer` props

| Prop | Type | Notes |
| --- | --- | --- |
| `message` | `ChatMessage` | Required. |
| `groupPosition` | `'single' \| 'first' \| 'middle' \| 'last'` | Controls spacing, tail and footer. Default `single`. |
| `sender` | `Participant` | Used for the avatar and group-chat name. |
| `showAvatar` / `showSenderName` | `boolean` | Incoming messages only. |
| `selected` | `boolean` | Highlights the row, e.g. while its menu is open. |
| `onAction` | `MessageActionHandler` | Omit it and interactive controls render disabled. |
| `formatMoney` | `(money: Money) => string` | Defaults to `Rs. 4,250` style for NPR. |
| `formatTimestamp` | `(iso: string) => string` | Defaults to 24-hour `HH:mm`. |

### Local state helpers

`chatReducer` / `useChatMessages` implement the state changes a conversation needs — append, delete, edit, reactions, poll votes, RSVP, file transfer progress, payment status, order outcomes, resolving an action card. They are pure and optional; use them for optimistic UI or ignore them and keep your own store.

## Theming

Tokens live in `src/theme/` (`colors`, `typography`, `spacing`, `radius`, `shadows`) and are combined in `theme.ts`. Components read them through `useTheme()`; nothing hardcodes a color or size.

```tsx
import { ThemeProvider, createTypography, darkTheme } from './src';

<ThemeProvider
  theme={isDark ? darkTheme : undefined}
  overrides={{
    colors: { accentPrimary: '#6E56CF', outgoingBubble: '#F4F0FE' },
    radius: { lg: 16 },
    typography: createTypography({
      regular: 'System', medium: 'System', semibold: 'System', bold: 'System',
    }),
    layout: { bubbleMaxWidth: 340 },
  }}
>
```

Pass `overrides` as a stable object (module constant or `useMemo`). Bubbles are capped at `layout.bubbleMaxWidth` (300, the Figma width) and shrink to `bubbleMaxWidthRatio` (80%) of the window on narrow screens.

Incoming content uses the success (green) accent and outgoing content the primary (blue) accent, matching the Figma cards. Components read this from `useBubble()`.

## Adding a message type

1. Add a payload interface and a `MessageBase<'my-type', MyPayload>` member to the `ChatMessage` union in `src/types/messages.ts`.
2. TypeScript now fails in three places until you handle it: the `PRESENTATION` record in `src/renderer/messagePresentation.ts` (bubble, bare or system; padding; full width), the `switch` in `src/renderer/MessageContent.tsx`, and `getMessagePreview`.
3. Write the content component. Take plain props, read `useBubble()` for direction, accent and available width, and use `MessageActionButton` for actions.
4. If it emits something new, add a member to `MessageAction`.

The shell needs no changes. For a new commerce card, compose the existing sections inside `CommerceMessageCard` — `PickupInformationMessage` in `src/components/chat/commerce/messages.tsx` is about 25 lines and makes a good template.

## Accessibility

- Icon-only controls have labels; reactions, poll options and RSVP chips expose selected state.
- Statuses pair color with an icon or text (delivery glyphs, badge labels, the poll's check mark).
- Buttons are 40pt tall with hit slop to reach a 44pt target.
- Text scales with the system font size. Animations use Reanimated, which follows the system reduce-motion setting.
- Layout uses `start` / `end`, so alignment and tails mirror under RTL.

## What is simulated

- **Voice, audio and video notes** move a playhead on a timer (`useSimulatedPlayback`). No audio or video is decoded. `VideoMessage` shows a thumbnail and reports the tap.
- **Voice recording** in the composer keeps time and shows a placeholder level meter. It does not open the microphone or capture audio.
- **Attachments** in the demo send sample content for each option (`src/mocks/attachments.ts`); no device picker is opened.
- **Location** draws a neutral placeholder map unless you pass `mapPreviewUri`. It is not the real location.
- **Downloads, payments and order actions** in the demo are local state changes with artificial delays (`src/screens/shared/useDemoActions.ts`). Callbacks with no local effect — opening links, maps, the media viewer — show a "CALLBACK" toast instead.
- Demo images load from picsum.photos, pravatar.cc, jsDelivr and Wikimedia, so the demo needs a network connection. One gallery image is deliberately broken to show the error state.

## Project structure

```
src/
  components/chat/
    primitives/    MessageBubble, MessageTail, DeliveryStatus, StatusBadge, MessageActionButton, …
    shared/        MessageRow, MessageReactions, ReplyPreview, MessageActions, SwipeToReply, …
    text/ media/ files/ interactive/ system/ commerce/
  renderer/        MessageRenderer, MessageContent, ChatListItemRenderer, messagePresentation
  types/           messages.ts, actions.ts
  theme/           tokens, theme, ThemeProvider
  hooks/           useAsyncAction, useSimulatedPlayback, useChatMessages, useBubbleMaxWidth
  utils/           formatting, grouping, chatReducer, message previews
  mocks/           deterministic demo data            (demo only)
  screens/         ComponentGalleryScreen, ChatPlaygroundScreen   (demo only)
  index.ts         public API — does not import mocks or screens
```
