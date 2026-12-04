# Briz Chat Module — Web Implementation Spec

This document describes the Briz chat module as built in this repo (React Native / Expo, `src/`) so it can be rebuilt for the web. It covers the data model, the component architecture, design tokens, behaviour rules, copy, and the React Native → web translation for every platform-specific piece.

The source of truth is the code. File paths are given so you can check details: `src/types/messages.ts`, `src/utils/chatReducer.ts`, and so on.

---

## 1. What the module is

- A **UI kit**, not a messaging app. No backend, auth or networking. Components render typed data and report user intent through callbacks.
- **32 message types** behind one renderer, typed as a TypeScript discriminated union on `type`.
- **One message shell** (alignment, grouping, avatar, bubble, reactions, footer, gestures) shared by every type. Content components never deal with direction, timestamps or delivery state. The shell never looks at payloads.
- **Commerce cards** for a marketplace (order request, confirmation, offer review, pickup info, status, timeline, product, receipt, rating).
- **Safety features**: a Deal Safely intro, inline scam-pattern warnings, message requests, block, and report.
- **Chat list** (inbox) with search, filters, pinning, muting, archiving and swipe actions.
- Light and dark themes from design tokens.

### Recommended web stack

| Concern | Native (current) | Web recommendation |
| --- | --- | --- |
| UI | React Native views | React 19 + TypeScript, semantic HTML |
| Styling | `StyleSheet` + theme object | CSS custom properties (tokens), CSS Modules or Tailwind mapped to tokens |
| Animation | Reanimated 4 | CSS transitions/keyframes; Motion (`motion/react`) for springs and gestures |
| Gestures | Gesture Handler | Pointer Events (or `@use-gesture/react`) |
| Icons | `lucide-react-native` | `lucide-react` (same icon names) |
| Images | `expo-image` | `<img loading="lazy" decoding="async">` with `width`/`height` set |
| Clipboard | `expo-clipboard` | `navigator.clipboard.writeText` |
| Haptics | `expo-haptics` | Drop it, or `navigator.vibrate` on Android only |
| Lists | `FlatList` | Virtualised list (`@tanstack/react-virtual` or `react-virtuoso`, which handles reverse/chat scrolling well) |
| Modals/sheets | `Modal` | `<dialog>` or a portal + focus trap (Radix Dialog / Vaul for bottom sheets) |
| Fonts | `@expo-google-fonts/inter` | Inter from Google Fonts or self-hosted, weights 400/500/600/700 |

You can copy these files **as they are** (pure TypeScript, no React Native imports): `src/types/*`, `src/utils/chatReducer.ts`, `grouping.ts`, `format.ts`, `messagePreview.ts`, `safetyRisks.ts`, `popoverLayout.ts`, `orderLinked.ts`, `conversations.ts`, `assertNever.ts`, and the token values in `src/theme/*`. Only the TypeScript type imports from `react-native` (for example `TextStyle` in `typography.ts`) need replacing.

---

## 2. Architecture

```
MessageRenderer            picks the presentation for the message type
└─ MessageRow              the shell: alignment, avatar, long-press, swipe, reactions, footer
   ├─ ReplyQuote           quoted original, above and outside the bubble
   ├─ MessageBubble        surface, border, radius, tail; provides BubbleContext
   │  ├─ MessageHeader     "Forwarded from …" line, when forwarded
   │  └─ MessageContent    exhaustive switch → TextBubble, ImageMessage, PollMessage, …
   ├─ notice               e.g. SafetyWarning, directly under the bubble
   ├─ MessageReactions     pills straddling the bubble's bottom edge
   └─ MessageFooter        time · Edited · delivery status · retry
```

A conversation is a list of `ChatListItem`s, built by `buildChatListItems(messages)` and rendered by `ChatListItemRenderer`, which handles the three kinds: `message`, `date-divider` and `unread-divider`.

### Presentation per type (`src/renderer/messagePresentation.ts`)

Each type maps to a shell, padding and width:

| Shell | Meaning |
| --- | --- |
| `bubble` | Standard surface with border and radius |
| `bare` | Aligned like a message but with no surface (stickers, video notes, jumbo emoji) |
| `system` | Centred event that skips the message shell entirely |

| Preset | Types | Padding (h × v) | Full width |
| --- | --- | --- | --- |
| text | text, reply, forwarded, deleted, link-preview, rich-text, voice, audio, file | 12 × 8 | no |
| media | image, gallery, video, gif, location | 4 × 4 | no |
| card | poll, contact, event, payment, action-card, all commerce types | 12 × 12 | **yes** (bubble = max width) |
| bare | video-note, sticker | 0 | no |
| system | call-event, system-notice | — | — |

Special case: a `text` message of **1 to 3 emoji only** (and not forwarded) renders `bare` with the `emoji` type style (40/50).

Make the presentation table a full `Record<MessageType, …>` so adding a type without deciding its presentation is a compile error. Do the same for the content switch and `getMessagePreview` (use `assertNever` in the `default` branch).

### BubbleContext

`MessageBubble` provides `{ direction, tone, contentWidth }` to its content:

- `tone` is `success` (green) for **incoming** and `primary` (blue) for **outgoing**. Accent-coloured content (primary buttons, links, progress, poll bars) uses this tone.
- `contentWidth = bubbleMaxWidth − 2 × (horizontalPadding + borderWidth)`. Media uses it to size itself.

---

## 3. Data model

Copy `src/types/messages.ts`, `actions.ts`, `conversations.ts` and `profile.ts` as they are. A summary follows.

### Message base

```ts
interface MessageBase<TType extends string, TPayload> {
  id: string;
  type: TType;
  senderId: string;
  direction: 'incoming' | 'outgoing';
  createdAt: string;                 // ISO 8601
  deliveryStatus?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  replyTo?: { messageId: string; senderName: string; preview: string; thumbnailUri?: string };
  forwardedFrom?: string;            // original sender's name
  reactions?: { emoji: string; count: number; reactedByMe?: boolean }[];
  edited?: boolean;
  metadata?: Record<string, unknown>; // app-owned, never read by the library
  payload: TPayload;
}
```

Any message type can carry `replyTo`, so an image or an order card can be a reply too.

### Message types and payloads

| `type` | Payload (key fields) | Preview text |
| --- | --- | --- |
| `text` | `text` | the text |
| `reply` | `text` (+ required `replyTo`) | the text |
| `forwarded` | `text` (+ required `forwardedFrom`) | the text |
| `deleted` | `deletedAt?` | "This message was deleted" |
| `link-preview` | `text?, url, title, description?, domain, thumbnailUri?` | text or title |
| `rich-text` | `segments[]`: `text` (bold/italic) \| `link` \| `mention` \| `hashtag` | joined text |
| `image` | `image: ImageAsset, caption?` | caption or "Photo" |
| `gallery` | `images: ImageAsset[], caption?` | caption or "N photos" |
| `video` | `thumbnail: ImageAsset, durationSeconds, caption?` | caption or "Video" |
| `video-note` | `thumbnailUri, durationSeconds` | "Video message" |
| `voice` | `durationSeconds, waveform: number[] (0–1)` | "Voice message" |
| `audio` | `title, artist?, durationSeconds` | title |
| `gif` | `image: ImageAsset` | "GIF" |
| `sticker` | `uri, size?, alt?` | alt or "Sticker" |
| `file` | `kind: pdf\|document\|spreadsheet\|generic, fileName, extension, sizeBytes, pageCount?, transferState: idle\|downloading\|completed\|error, progress?, caption?` | file name |
| `poll` | `question, options[{id,label,votes}], selectedOptionId?, closed` | "Poll: …" |
| `location` | `name, address, latitude, longitude, mapPreviewUri?` | "Location: …" |
| `contact` | `name, phone, avatarUri?` | "Contact: …" |
| `event` | `title, startsAt, endsAt?, location?, status: scheduled\|cancelled\|ended, rsvp?: going\|maybe\|declined` | "Event: …" |
| `payment` | `amount: Money, counterpartyName, status: requested\|pending\|completed\|failed\|cancelled, note?` | "Payment" |
| `action-card` | `icon?, title, description?, imageUri?, fields?[{label,value}], status?: {label,tone}, actions?: CardActionConfig[]` | title |
| `order-request` | OrderPayloadBase | "Order request #id" |
| `order-confirmation` | OrderPayloadBase | "Order confirmation #id" |
| `offer-review` | OrderPayloadBase | "Offer for order #id" |
| `pickup-information` | `orderId, total, storeName, schedule{label?,value}, address, phone, outcome?, actions?` | "Pickup information for order #id" |
| `order-status` | `heading, tone?, orderId, total, schedule?, notice?, outcome?, actions?` | heading |
| `order-timeline` | `orderId, steps[{id,label,state: done\|current\|upcoming,time?}], outcome?, actions?` | "Order #id progress" |
| `product` | `productId, name, price, originalPrice?, imageUri?, description?, inStock?, actions?` | name |
| `order-receipt` | `orderId, invoiceNumber, date, items, subtotal, discount?, tax?, total, paymentMethod, paymentStatus?: paid\|pending\|refunded, notes?, actions?` | "Receipt #invoice" |
| `rating-prompt` | `orderId, storeName, title?, rating?, tags?, selectedTags?, feedback?, submitted?` | "Rate order #id" |
| `call-event` | `callType: voice\|video, outcome: completed\|missed\|declined, durationSeconds?` | "Voice call" / "Video call" |
| `system-notice` | `text, tone?, icon?: lock\|info\|check\|x\|clock\|ban` | text |

```ts
interface ImageAsset { uri: string; width: number; height: number; alt?: string } // intrinsic px; reserve layout before load
interface Money { amount: number; currency: string }                               // ISO 4217
interface OrderItem { id; name; quantity; unitPrice: Money; proposedUnitPrice?: Money }
interface OrderPayloadBase {
  orderId: string; items: OrderItem[]; totalItemCount?: number; total: Money;
  notes?: string; outcome?: OrderOutcome; actions?: { id: CommerceActionId; label?: string; disabled?: boolean }[];
}
type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
type ActionButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerGhost' | 'plain';
```

### List items

```ts
type ChatListItem =
  | { kind: 'message'; id: string; message: ChatMessage; groupPosition: 'single' | 'first' | 'middle' | 'last' }
  | { kind: 'date-divider'; id: string; date: string }
  | { kind: 'unread-divider'; id: string; count: number };
```

### Actions: one typed callback for every interaction

```ts
type MessageAction =
  | { type: 'open-media'; messageId; index }
  | { type: 'report-message'; messageId }
  | { type: 'open-link'; messageId; url }
  | { type: 'open-file'; messageId }
  | { type: 'press-reply-preview'; messageId; targetMessageId }
  | { type: 'press-mention'; messageId; userId }
  | { type: 'press-hashtag'; messageId; tag }
  | { type: 'toggle-reaction'; messageId; emoji }
  | { type: 'show-reactions-detail'; messageId }
  | { type: 'long-press'; messageId; anchor?: { x; y; width; height } }   // bubble rect in viewport coords
  | { type: 'swipe-reply'; messageId }
  | { type: 'retry-send'; messageId }
  | { type: 'poll-vote'; messageId; optionId }
  | { type: 'open-location'; messageId; latitude; longitude }
  | { type: 'contact-action'; messageId; actionId: 'call' | 'save' }
  | { type: 'event-rsvp'; messageId; response: 'going' | 'maybe' | 'declined' }
  | { type: 'payment-action'; messageId; actionId: 'pay' | 'retry' | 'view-receipt' }
  | { type: 'card-action'; messageId; actionId: string }
  | { type: 'commerce-action'; messageId; orderId; actionId: CommerceActionId }
  | { type: 'rating-submit'; messageId; orderId; rating; tags?; feedback? }
  | { type: 'call-back'; messageId };

type MessageActionHandler = (action: MessageAction) => void | Promise<void>;
```

**Async contract:** if the handler returns a promise, the pressed control shows **loading**, ignores repeat presses until the promise settles, then shows **success**, or **error** ("Try again") on rejection, and returns to idle after **1500 ms** (`useAsyncAction`). If `onAction` is omitted, interactive controls render disabled.

---

## 4. Design tokens

Put these in CSS custom properties on `:root`, and swap them under `[data-theme="dark"]` or `prefers-color-scheme: dark`. Components must reference only token names, never raw values.

### Colors

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| background | `#FFFFFF` | `#111113` | Screen behind the list |
| surface | `#FFFFFF` | `#18191B` | Header, composer, sheets |
| surfaceContainer | `#F1F1F1` | `#212225` | Input field, chips, secondary buttons |
| surfaceDim | `#F9F9F9` | `#1B1C1F` | Reply quote background |
| surfaceOverlay | `rgba(26,2,62,0.08)` | `rgba(255,255,255,0.1)` | Secondary button on grey (incoming) bubbles; press overlay |
| outline | `#EBEBEB` | `#2E3035` | Borders, hairlines |
| textPrimary | `#202020` | `#EDEEF0` | |
| textSecondary | `#646464` | `#B0B4BA` | Timestamps, meta |
| textOnAccent | `#FFFFFF` | `#FFFFFF` | |
| textOnMedia | `#FFFFFF` | `#FFFFFF` | |
| accentPrimary | `#3E63DD` | `#7B9BF5` | Outgoing accent, read ticks, links |
| accentPrimaryContainer | `rgba(62,99,221,0.09)` | `rgba(123,155,245,0.16)` | |
| accentSuccess | `#30A46C` | `#4CC38A` | Incoming accent, online dot |
| accentSuccessContainer | `rgba(2,186,60,0.09)` | `rgba(76,195,138,0.16)` | |
| accentWarning | `#F76300` | `#FF8B3E` | Safety warnings |
| accentWarningContainer | `rgba(255,145,1,0.17)` | `rgba(255,139,62,0.18)` | |
| accentDanger | `#E5484D` | `#FF6369` | Destructive, failed |
| accentDangerContainer | `rgba(255,1,1,0.06)` | `rgba(255,99,105,0.16)` | |
| incomingBubble | `#F1F1F1` | `#212225` | |
| incomingBubbleBorder | `#EBEBEB` | `#2E3035` | |
| outgoingBubble | `#FFFFFF` | `#18191B` | |
| outgoingBubbleBorder | `#EBEBEB` | `#2E3035` | |
| scrim | `rgba(0,0,0,0.4)` | `rgba(0,0,0,0.6)` | Modal/menu backdrop |
| mediaOverlay | `rgba(0,0,0,0.55)` | `rgba(0,0,0,0.6)` | Badges on media |
| mediaBackdrop | `#000000` | `#000000` | Full-screen viewer |
| skeleton | `#E4E4E4` | `#2A2C30` | Loading placeholders |
| selection | `rgba(62,99,221,0.1)` | `rgba(123,155,245,0.16)` | Selected row highlight |

Tone → colors (`getToneColors`): `primary`/`success`/`warning`/`danger` use their accent and accent container; `neutral` uses `textSecondary` on `surfaceOverlay`.

### Typography (Inter)

| Variant | Weight | Size / line height | Use |
| --- | --- | --- | --- |
| titleLarge | 600 | 18 / 24 | Screen titles |
| title | 600 | 16 / 24 | Section titles, list names |
| titleSmall | 600 | 14 / 20 | Card headings, button labels |
| bodyLarge | 400 | 16 / 24 | Menu and sheet rows |
| body | 400 | 14 / 20 | **Message text** |
| bodySmall | 500 | 14 / 20 | Secondary card copy |
| bodyXSmall | 500 | 12 / 16 | |
| labelLarge | 700 | 14 / 20 | Prices |
| labelMedium | 700 | 12 / 16 | |
| labelSmall | 600 | 11 / 16 | Tags, reaction counts |
| caption | 400 | 11 / 16 | Timestamps |
| display | 700 | 24 / 30 | Payment amounts |
| emoji | 400 | 40 / 50 | Emoji-only messages |

Native uses points; use `px` on the web, or `rem` with a 16px base to respect user font scaling.

### Spacing

`none 0 · xxs 2 · xs 4 · sm 6 · md 8 · lg 12 · xl 16 · xxl 24 · xxxl 32`

### Radius

`xs 4 · sm 6 · md 8 · lg 12 · xl 16 · pill 999 · bubble 12 · bubbleJoin 4 · media 8`

### Shadows

`sm: 0 1px 2px rgba(0,0,0,.08)` (reaction pills) · `lg: 0 8px 24px rgba(0,0,0,.16)` (menus, sheets)

### Layout

| Token | Value | Notes |
| --- | --- | --- |
| bubbleMaxWidth | 300 | Figma width |
| bubbleMaxWidthRatio | 0.8 | On narrow screens a bubble may take at most 80% of the window width |
| touchTarget | 44 | Minimum hit area |
| buttonHeight | 40 | Card buttons (with hit slop to 44) |
| avatarSize | 28 | Avatar in a message row |
| bubbleTail | false | The tail is off by default |
| tailWidth / tailHeight | 15 / 18 | |
| borderWidth | 1 | |

Web: `max-width: min(300px, 80vw)` on the bubble (or 80% of the chat pane width if the chat is not full-screen; measure the container with `ResizeObserver`).

---

## 5. The message shell

### MessageRow layout

- A flex row with `align-items: flex-end`, `gap: 8px`, and `padding-inline: 16px`.
- Outgoing rows: `justify-content: flex-end`. Use logical properties (`padding-inline-start`, `border-start-start-radius`, …) so RTL mirrors automatically.
- Vertical spacing: `padding-top: 8px` when a row starts a group (`single`/`first`) and `2px` when it continues one (`middle`/`last`).
- Avatar column (incoming, `showAvatar`, and a sender present): 28px wide with `padding-bottom: 24px`. The avatar is drawn only on the group's **last** (or single) message; other rows keep the empty column so bubbles stay aligned.
- The column holding quote, bubble, notice, reactions and footer: `flex-shrink: 1`, aligned start (incoming) or end (outgoing).
- Pressed state: opacity 0.92. `lifted` (when the menu draws a copy of the bubble): opacity 0.
- `selected`: row background `selection`.
- Multi-select mode: a 22px circular checkbox (2px `outline` border; checked fills with `accentPrimary` and shows a white check) appears before the bubble. Tapping the bubble toggles selection. Long-press and swipe are disabled.

### MessageBubble

- Background and border: incoming `incomingBubble` / `incomingBubbleBorder`; outgoing `outgoingBubble` / `outgoingBubbleBorder`; 1px border.
- Corners are `bubble` (12) on all corners **except** the bottom corner on the sender's side, which is `bubbleJoin` (4): bottom-start for incoming, bottom-end for outgoing. This is how direction reads without a tail.
- If the tail is enabled (`layout.bubbleTail`) it draws on `single`/`last` messages, and that corner goes back to 12.
- `fullWidth` bubbles (cards) are exactly `bubbleMaxWidth` wide; others hug their content up to the max.
- `bare` variant: no background, no border, no tail.

### Grouping (`buildChatListItems`)

Two consecutive messages join the same group when **all** of these hold:

1. Neither is a `call-event` or `system-notice`.
2. Same `senderId` **and** same `direction`.
3. Same local calendar day.
4. No more than **5 minutes** apart.
5. The unread divider does not sit between them.

Position: joins both neighbours → `middle`; only the previous one → `last`; only the next one → `first`; neither → `single`.

A **date divider** is inserted before the first message of each new local day (id `date-YYYY-M-D`). An **unread divider** is inserted before `firstUnreadMessageId` with `count = unreadCount ?? 1`.

### MessageFooter

- Shown on `single` and `last` messages, and always when `deliveryStatus === 'failed'` or `edited`.
- Contents, separated by a small gap: `HH:mm` (24-hour local time), "Edited", then the delivery glyph (outgoing only).
- Padding 4px × 12px, `caption` style, `textSecondary`. Aligned to the bubble's side.
- Failed: a danger-coloured "Not sent · Tap to retry" (it reads just "Not sent" if there is no retry handler), which fires `retry-send`.

### DeliveryStatus glyphs (17px box)

| Status | Glyph | Color | Label |
| --- | --- | --- | --- |
| sending | Clock | textSecondary | Sending |
| sent | single Check | textSecondary | Sent |
| delivered | double check (custom path) | textSecondary | Delivered |
| read | double check | **accentPrimary** | Read |
| failed | CircleAlert | accentDanger | Not sent |

Each status has a distinct glyph, so meaning never depends on color alone. Expose the label as `aria-label`.

### Reply quote (Messenger / Instagram style)

- Drawn **outside and above** the bubble, on the same side as the reply.
- A caption line first. Default wording: outgoing → "You replied to {originalSender}"; incoming → "{replier} replied to {originalSender}", or "Replied to {originalSender}" when the replier is unknown. This is configurable through `formatReplyCaption`. The demo variant also produces "replied to you" and "You replied to yourself".
- Then a muted copy of the original: `surfaceDim` background, `outline` border, radius 12, padding 8px top and 18px bottom (8 + overlap), preview text truncated, plus an optional 72×72 thumbnail (radius 8).
- `margin-bottom: -10px`, so the reply bubble **tucks 10px over** the quote's bottom edge. The quote box is at most 85% of the row width.
- Click → `press-reply-preview` with `targetMessageId`. The app scrolls to the original and briefly sets `selected` on it to highlight it.

### Forwarded

`forwardedFrom` adds a "Forwarded from {name}" header line **inside** the bubble, above the content (`MessageHeader`).

### Reactions

- Pills under the bubble that **straddle its bottom edge**: negative top margin equal to the text bubble's vertical padding (8px), plus 4px bottom margin. They wrap, with a 4px gap, aligned to the bubble's side.
- Pill: 28px tall, 8px horizontal padding, pill radius, `surface` background, 1px border, shadow `sm`. Content: emoji + count (`labelSmall`).
- Mine (`reactedByMe`): `accentPrimary` border, an `accentPrimaryContainer` fill, and a count in `accentPrimary`. Use `aria-pressed`.
- Click → `toggle-reaction`. Long-press/details → `show-reactions-detail` (opens `ReactionsDetailSheet`).
- `aria-label`: "👍 3 reactions".

### Safety warning

- Applies only to **incoming** `text`, `reply` and `forwarded` messages (`safetyWarnings` is on by default). Your own messages and structured cards are never checked.
- `detectSafetyRisks(text)` checks three regex patterns (copy from `src/utils/safetyRisks.ts`):
  - `phone-number`: 9 or more digits, optionally grouped (long enough to skip prices and order numbers).
  - `payment-link`: a URL that mentions pay, esewa, khalti, imepay, fonepay, paypal, wise, bank, remit or transfer.
  - `off-platform`: names another messaging app (WhatsApp, Viber, Telegram, Messenger, imo, WeChat, Signal, Instagram) or says "dm me", "text me", "call me on/at", or "outside the app".
- Rendered directly under the bubble with `role="alert"`, max width 300, a ShieldAlert icon (warning color) and this copy:
  > **Be careful.** This message {shares a phone number / has a payment link from outside Briz / asks to continue outside Briz}. Keep chats and payments on Briz so we can help if something goes wrong. **Report**
- Multiple reasons are joined into one sentence ("… and …"). "Report" fires `report-message`.

---

## 6. Gestures and the long-press menu

### Long-press → MessageActions popover

- Native: a 350 ms long-press with a haptic. Web: support **all of** these:
  - A pointer hold of 350 ms on touch (cancel if the pointer moves more than about 10px).
  - Right-click (`contextmenu`) on desktop. Call `preventDefault`.
  - A hover-revealed "⋯" / smile button beside the bubble on desktop (recommended).
  - A keyboard shortcut (`Shift+F10` or the context-menu key) when the bubble is focused.
- Measure the bubble with `getBoundingClientRect()` (this replaces `measureInWindow`) and emit `{ type: 'long-press', messageId, anchor }`.
- Popover layout (`computePopoverLayout`, pure; copy it as is): stack [reaction bar (52px) · bubble copy · action list (46px per row, 232px wide)] vertically with an 8px gap and a 12px edge margin, respecting safe-area insets.
  - The bubble copy stays where the bubble was pressed if everything fits.
  - Otherwise the stack slides just far enough to stay on screen.
  - A bubble taller than the available space is clipped (minimum preview height 56px).
  - Horizontally, it aligns to the bubble's own edge (right edge for outgoing, left edge for incoming), clamped to a 12px margin.
  - With no anchor, the popover is centred.
- Backdrop: a `scrim` with fade-in. Reaction bar and menu: fade + grow in over **160 ms**. Skip the animation under `prefers-reduced-motion`.
- The original bubble gets `lifted` (opacity 0) while its copy (`MessageBubblePreview`) is drawn above the backdrop.
- Quick reactions: `👍 ❤️ 😂 😮 😢 🙏`, plus a "+" that opens the full emoji picker. Reactions you already used are highlighted with `accentPrimaryContainer`.
- Menu entries (label, Lucide icon): Reply `CornerUpLeft` · Forward `Forward` · Copy `Copy` · Pin `Pin` · Add reaction `SmilePlus` · Edit `Pencil` · Message info `Info` · Select messages `CheckSquare` · Report `Flag` (destructive) · Delete `Trash2` (destructive).
- Close on Esc, a backdrop click, or a selection. Trap focus while open, then return it to the bubble.

**Which entries to show** (`DemoMessageMenu`):

```
if not deleted:
  Reply
  Forward          unless order-linked
  Copy, Message info
  Select messages  unless order-linked
  Pin              (if the app supports pinning)
if own text/reply message:   Edit
if incoming and not deleted: Report
Delete             unless order-linked
```

A `deleted` placeholder can only be deleted. **Order-linked** messages (all commerce cards, product, receipt and rating prompt; see `isOrderLinkedMessage`) can never be forwarded or deleted. The reducer enforces this as well.

### Swipe to reply

- Swipe **right** on a row. The drag only claims clearly horizontal motion, so vertical scrolling is unaffected (use `touch-action: pan-y` on the row and decide the axis on the first ~8px of movement).
- Translation is clamped to 72px. A reply icon (32px circle, `surfaceContainer`) at `left: 16px` fades in and scales from 0.5 to 1 between 0 and 56px.
- Released past **56px** → `swipe-reply` fires once. The row springs back (damping 22, stiffness 260; with Motion: `type: 'spring', damping: 22, stiffness: 260`).
- On desktop, the long-press menu's Reply covers this, so the swipe can be touch-only.

### Delete

`DeleteMessageDialog` offers:

- "Delete for everyone" (only when `canDeleteForEveryone`, which normally means an outgoing message that is not already deleted). This turns the message into a `deleted` placeholder that keeps its id, sender, position and time, and drops content, quote and reactions. It renders as "You deleted this message" or "This message was deleted".
- "Delete for you": removes the message from this user's list.
- "Cancel".
- Body copy: "Delete it for everyone in this chat, or only for you. This can't be undone."

---

## 7. Message content components

All content components take plain props and read `BubbleContext` for direction, accent and width. They can be used outside a message object.

| Component | Behaviour notes |
| --- | --- |
| TextBubble | `body` style. Linkify URLs if you want; jumbo emoji go bare at 40px. |
| RichTextMessage | Segments: bold/italic text; links (`open-link`); `@mention` (`press-mention`); `#hashtag` (`press-hashtag`), all in the bubble's accent color. |
| LinkPreviewMessage | Optional text, then a card: thumbnail, title, description and domain. Clicking it fires `open-link`. |
| DeletedMessage | Italic, secondary: "You deleted this message" / "This message was deleted". |
| ImageMessage | Reserve the aspect ratio from `width`/`height` before load (CSS `aspect-ratio`). Radius `media` (8), so it stays concentric with the bubble's 4px padding. Skeleton while loading; error state on failure. Click → `open-media` index 0. Optional caption under it (`MediaCaption`). |
| ImageGalleryMessage | Grid of 2–4 tiles, with a "+N" overlay on the last tile when there are more. Click → `open-media` with that tile's index. |
| VideoMessage | Thumbnail with a play button and a duration badge (`mediaOverlay`). Click → `open-media`. Native does not decode video; on the web you can play it inline or open the viewer. |
| VideoNoteMessage | Circular thumbnail, bare. |
| VoiceMessage | Play/pause, a waveform drawn from the `waveform` amplitudes (played portion in the accent color), and the duration. Use `<audio>` on the web; native only simulates playback with a timer. |
| AudioFileMessage | Title/artist, play button, progress, duration. |
| GIFMessage / StickerMessage | GIF like an image; sticker bare, default size from `size`. |
| FileMessage | Kind icon (pdf/document/spreadsheet/generic), file name, "2.4 MB · 12 pages · PDF". `transferState`: idle → download button; downloading → progress bar (0–1); completed → open (`open-file`); error → retry. |
| PollMessage | Question, then options with vote bars and percentages. The selected option shows a check mark (not only color). Clicking the same option again retracts the vote. Closed polls are read-only. Options are radio-like with `aria-checked`. |
| LocationMessage | Static map image or a neutral placeholder, name and address. Click → `open-location`. |
| ContactMessage | Avatar/initials, name and phone; Call / Save buttons (`contact-action`). |
| EventMessage | Date block (month abbreviation + day), title, "Mon, Aug 31 · 10:30 AM – 11:00 AM", location. RSVP chips Going / Maybe / Can't go (`event-rsvp`) only while `scheduled`; a status badge when cancelled or ended. |
| PaymentMessage | Large amount (`display`), counterparty, note and a status badge. Actions by status: requested → Pay; failed → Retry; completed → View receipt (`payment-action`). |
| ActionCardMessage | Optional icon and image, title, description, label/value fields, then buttons (`card-action`). Once resolved, the buttons are replaced by a status badge. |
| CallEventMessage | System row: phone/video icon, "Voice call · 3:25" or a missed/declined state, plus "Call back" (`call-back`). |
| SystemNotice | Centred pill with an optional icon and tone, e.g. "Messages are end-to-end encrypted". |
| DateDivider | Centred label: "Today" / "Yesterday" / "Mon, Aug 31" (the year is added if it differs). |
| UnreadDivider | "N unread messages" rule. |

### MessageActionButton (every card button)

- Min height 40px, radius 8, padding 8px × 12px, label `titleSmall`, optional 20px icon with a 6px gap. Hit slop extends it to 44px.
- Variants:
  - `primary`: filled with the bubble tone (green on incoming, blue on outgoing), white text.
  - `secondary`: `surfaceOverlay` on incoming (the grey bubble), `surfaceContainer` on outgoing, `textPrimary` text.
  - `danger`: `accentDangerContainer` fill, danger text.
  - `dangerGhost`: transparent, danger text.
  - `plain`: transparent, accent-colored text, no radius, 44px tall. Used for edge-to-edge rows.
- Press: an overlay fades in over 80 ms and out over 160 ms (`surfaceOverlay`).
- States: idle → loading (spinner, `aria-busy`) → success/error. The error state reads "Try again". It resets after 1.5 s.

---

## 8. Commerce cards

### CommerceMessageCard frame

A header (`CommerceCardHeader`: icon, title, optional status badge), then content sections separated by space (no dividers), then a footer with:

1. An **outcome notice**, if `outcome` is set.
2. **Action rows**: `plain` buttons stacked vertically, each under a full-bleed hairline (they cancel the bubble padding so the rules run edge to edge). Every action is drawn the same way so the card never nudges the reader toward one choice.
3. An optional extra footer.

Rules:

- A **final** outcome hides the actions. A non-final one (`modified-by-seller`) shows the notice and keeps the buttons.
- While one action is pending, the card's other buttons are disabled, so "Accept" and "Decline" can't both be submitted.

### Outcomes (`ORDER_OUTCOMES`)

| outcome | Notice copy | Tone | Icon | Final |
| --- | --- | --- | --- | --- |
| accepted | This order was accepted. | success | CircleCheck | ✓ |
| declined-by-seller | This order was declined by seller. | danger | CircleX | ✓ |
| declined-by-customer | This order was declined by customer. | danger | CircleX | ✓ |
| modified-by-seller | This order was modified by seller. | warning | PencilLine | ✗ |
| expired | This order was expired. | neutral | ClockAlert | ✓ |
| cancelled-by-customer | This order was cancelled by customer. | danger | Ban | ✓ |
| picked-up | This order was picked up. | success | PackageCheck | ✓ |
| delivered | This order was delivered. | success | Truck | ✓ |

The copy can be overridden per card through `outcomeLabels`. Orders with a final outcome default to a neutral header.

### Commerce action labels (`COMMERCE_ACTIONS`)

| id | Label | Icon |
| --- | --- | --- |
| review-order | Review Order | Eye |
| review-offer | Review Offer | Eye |
| accept | Accept | Check |
| decline | Decline | X |
| view-order-details | View Order Details | — |
| view-all-items | View All Items | — |
| modify-order | Modify Order | Pencil |
| cancel-order | Cancel Order | X |
| get-directions | Get Directions | MapPin |
| call-phone | Phone Call | Phone |
| view-receipt | View Receipt | FileText |

Labels can be overridden per action config.

### Card contents

- **Order request / confirmation / offer review** (`OrderDetailsCard`): header, then item rows (name, qty × unit price). When `proposedUnitPrice` is set, the original price is struck through and the new one carries a "Proposed" tag. If `totalItemCount` is larger than `items.length`, an inline "View All Items" link fires `view-all-items`. Then notes, then the total **directly above** the decision.
- **Pickup information**: order reference and total, store name, schedule ("Customer wants pickup at" + "Aug 31 · 10:30 – 11:00 AM"), address, phone. Actions: Get Directions, Phone Call.
- **Order status**: heading (with tone), order reference, total, optional schedule, informational notice.
- **Order timeline**: vertical stepper. `done` = filled check, `current` = accent ring, `upcoming` = muted. Each step has a label and an optional time.
- **Product**: image, name, price with an optional struck-through `originalPrice`, In stock / Out of stock badge (omitted when unknown), description, actions.
- **Order receipt**: invoice number and date, items, subtotal, discount, tax, total, payment method, a paid/pending/refunded badge, View Receipt.
- **Rating prompt**: 1–5 stars, tag chips (defaults: Fast Pickup, Great Quality, Friendly Service, Accurate Items), optional feedback, Submit → `rating-submit`. Once submitted it is read-only.

### Commerce flows around the conversation

- **ReviewOrderSheet**: a bottom sheet where the full order is read and then **Accept** or **Decline** is chosen; the two carry equal weight. The card itself only offers "Review". `onDecide` may return a promise; the sheet stays open showing progress until it settles.
- **CounterOfferModal**: edit proposed unit prices per item; submit returns `OrderItem[]` with `proposedUnitPrice`.
- **SavedRepliesModal**: canned seller replies by category (Stock / Pickup / Payment). Selecting one inserts it into the composer.
- **ProductContextBanner**: a bar under the header when the chat was opened from a listing (thumbnail, name, price, stock), plus starter chips: "Is this available?", "What's your best price?", "Can I pick it up today?", "Do you deliver?". Optionally dismissible.
- **OrderContextBanner**: a sticky bar under the header with the active order's status, item count and total.

---

## 9. Around the conversation (screen-level)

Order from top to bottom:

```
ChatHeader                 back · avatar + name + presence (tap → profile) · search · voice call · video call
ConnectionBanner           offline / connecting / restored
PinnedMessageBar | ProductContextBanner | OrderContextBanner
InChatSearchBar            (replaces the header area while searching)
─ message list ─
  ConversationIntro        top of every chat: who you're talking to + DealSafelyNotice (not dismissible)
  …messages…
  TypingIndicator          list footer while the other side types
ScrollToBottomButton       floating, with an unseen-count badge
QuickReplies               suggested-reply chips
MessageComposer | MessageRequestBar | BlockedBar | MultiSelectActionBar
```

| Component | Spec |
| --- | --- |
| ChatHeader | `surface` background with a bottom `outline` border. Subtitle shows presence ("Active now" in green); the green drops when the person is blocked. Shows a muted icon when muted. |
| ConnectionBanner | offline: "No connection. Messages will send when you're back online." (warning, WifiOff) · connecting: "Connecting…" (neutral) · restored: "Back online." (success, Check). Use `role="status"`. |
| PinnedMessageBar | One-line preview of the pinned message. Click → scroll to it. An X unpins. |
| InChatSearchBar | Input plus "N of M" / "No matches", prev/next and close. |
| TypingIndicator | Incoming bubble with 3 dots of 7px. Each dot rises in turn (300 ms per beat), then the group rests. Static under reduced motion. Label: "{name} is typing". |
| ScrollToBottomButton | Visible when scrolled away from the bottom. Badge = messages that arrived since. Label: "Scroll to latest message". |
| QuickReplies | Horizontal chips; clicking one sends the text. |
| DealSafelyNotice | Fixed copy, no dismiss control: "Please communicate respectfully and confirm all details before making a deal. The customer and seller are solely responsible for their transactions." Plus an optional "Read more". |
| MessageRequestBar | Replaces the composer on a first-contact chat. The recipient can read without the sender knowing. Accept / Delete / Block carry equal weight; each may return a promise. |
| BlockedBar | Replaces the composer while blocked: explains why you can't write, with an Unblock button. |
| MultiSelectActionBar | "N selected", Select all / Deselect all, Forward, Delete, Cancel. |
| MediaViewer | Full-screen on `mediaBackdrop`. Swipe/arrow keys between images, "2 / 5" counter, Esc to close. No zoom natively; on the web, pinch/zoom is optional. Open it from `open-media` with `getMessageImages(message)` and `index`. |
| ForwardPickerModal | Multi-select list of conversations; "Select a chat"; returns the target ids. |
| MessageInfoSheet | Sent time, "Seen at …" or "Not read yet", "Delivered …" or "Pending delivery". |
| ReactionsDetailSheet | Who reacted with which emoji. |
| EmojiPickerSheet | Full emoji picker (on the web, `emoji-mart` or `frimousse`). |
| ChatProfileSheet / UserDetailView | Profile: avatar, role (Seller/Customer), verified badge, stats, phone, location, hours, member since; orders list (`OrderListItem`) with "View all orders"; mute, pinned, shared media, safety, Report, Block/Unblock. |
| ReportUserSheet | Reasons: Spam or unwanted messages · Scam or fraud · Abusive or threatening · Fake product or order · Something else. Optional details, an "Also block" checkbox (hidden if already blocked), and a confirmation step. Title: "Report {name}", or "Report message" (which quotes the message). |
| GroupInfoSheet | Group name, description, members with admin/member roles. |

### MessageComposer

- Container: `surface` background with a top `outline` border, padding 8px, a gap of 8px, and bottom padding of at least 8px (use `env(safe-area-inset-bottom)` on the web).
- Row: [attach (+)] [emoji] [multiline input] [mic ↔ send].
  - Input: pill radius, `surfaceContainer` background, padding 12px × 16px, min height 44px, grows with content (cap it at about 5 lines, then scroll). Use an auto-growing `<textarea rows={1}>`.
  - The trailing button is a **microphone while the input is empty** and **Send once there is text**; while editing, it is a ✓ "Save changes". Send is a 44px accent-filled circle.
  - The message is sent with the button, not on Return, so multiline works. **On desktop web**, the convention is Enter to send and Shift+Enter for a newline; pick one and document it.
- Above the input: a `ReplyPreview` (with an X to cancel) while replying, or an edit banner while editing. Attach and voice are hidden while editing.
- Attach menu (`AttachmentMenu`) entries, in order: Photos (primary, Images) · Camera (neutral, Camera) · Document (danger, FileText) · Location (success, MapPin) · Contact (primary, UserRound) · Poll (warning, ChartNoAxesColumn) · Payment (success, Wallet) · Event (warning, CalendarDays). The composer only reports the choice; the app opens the picker (on the web, `<input type="file" accept="image/*">`, `capture` for camera, the Geolocation API, and so on).
- Autocomplete: if the last word starts with `@`, show matching participants; with `#`, matching hashtags (default list: discount, briz, delivery, inStock, order, urgent). Selecting one replaces the last word and adds a trailing space.
- Voice recording (`VoiceRecorderBar`): cancel, a red dot, elapsed time, a 48-bar level meter (3px bars, 2px gap, up to 22px tall), and send (minimum duration 1 s). Natively this is simulated; on the web, use `MediaRecorder` + `getUserMedia` and an `AnalyserNode` for real levels.

---

## 10. Chat list (inbox)

### ConversationSummary

```ts
{
  id, participant: { id, name, avatarUri? },
  preview: { kind: 'text'|'photo'|'order'|'voice'|'file'; text; fromMe?; deliveryStatus? },
  updatedAt,                 // ISO
  unreadCount?, markedUnread?, isOnline?, isTyping?, draft?,
  isPinned?, isMuted?, isArchived?, isRequest?
}
```

### Row rendering (`ConversationListItem`)

- A 48px avatar with a green presence dot when `isOnline`.
- Name (`title`) and time, then the preview line with a kind icon.
- Preview priority: `isTyping` → "Typing…" (accent); `draft` → "Draft: …"; otherwise `fromMe` → "You: …" with a delivery tick.
- Unread (`unreadCount > 0`, or `markedUnread`): bold preview, accent-colored time, and a count badge capped at **99+** (a dot when only `markedUnread`). **Muted** turns the badge grey and shows a muted icon. **Pinned** shows a pin icon.
- Time format: today "11.14 am"; "Yesterday"; "Aug 30" (", 2025" added if the year differs).

### Behaviour

- **Sort**: pinned first, then `updatedAt` descending.
- **Filters** (chips with counts):
  - `all`: not archived and not a request.
  - `unread`: as `all`, and unread.
  - `orders`: as `all`, and `preview.kind === 'order'`.
  - `requests`: `isRequest`.
  - `archived`: `isArchived`.
- **Search**: case-insensitive match on the name, preview text or draft.
- **Swipe**: right reveals **Read/Unread** and **Pin**; left reveals **Mute** and **Delete**. Each action is 64px wide. Spring: damping 26, stiffness 320. A fling at 500 px/s or more commits; overdrag is limited to 16px. Only one row is open at a time. A 250 ms press guard stops a swipe from also opening the row. Only the callbacks passed in are shown. On desktop, expose the same actions through a hover "⋯" menu and right-click.
- **Long-press / right-click** opens an `ActionSheet` (`getConversationActions`): Mark as Read/Unread · Pin to Top/Unpin · Mute Notifications/Unmute · Archive/Unarchive Chat · View {Seller|Customer} Profile · View Order History · Report {role} · **Block {role}** (destructive) · **Delete Conversation** (destructive).
- Other pieces: `ConversationSearchBar`, `ActiveNowStrip` (horizontal row of online contacts), `ConversationListSkeleton` (first load), pull-to-refresh (natively; on the web, a refresh button or a pull gesture on mobile), and `ContactPickerModal` for a new chat.
- `conversationsReducer` events: `toggle-read`, `mark-read`, `toggle-pin`, `toggle-mute`, `toggle-archive`, `accept-request`, `delete`.

---

## 11. State: `chatReducer`

A pure reducer over an ordered `ChatMessage[]`. Copy it as is; it works for optimistic UI. Unknown ids and mismatched types are no-ops.

| Event | Effect |
| --- | --- |
| `append` | Push to the end |
| `prepend` | Add older messages to the start (pagination) |
| `delete` | Remove for me; **ignored for order-linked messages** |
| `batch-delete` | Same, for many ids |
| `delete-for-everyone` | Replace with a `deleted` placeholder (keeps id, sender, direction, createdAt); ignored for order-linked messages |
| `edit-text` | text/reply/forwarded only; sets `edited: true` |
| `set-delivery-status` | |
| `toggle-reaction` | No reaction yet → add with count 1, mine. Mine → count −1 (removed at 0). Someone else's → count +1, mine. |
| `poll-vote` | Cast, move, or retract (same option again). Closed polls don't change. |
| `event-rsvp` | Only while `scheduled` |
| `set-file-transfer` | state + progress |
| `set-payment-status` | |
| `set-order-outcome` | Any commerce card that has an outcome |
| `resolve` | action-card: set the status and clear the actions |
| `submit-rating` | rating-prompt: rating, tags, feedback, `submitted: true` |

---

## 12. Formatting (`src/utils/format.ts`)

| Function | Output |
| --- | --- |
| `formatTime` | `09:34` (24-hour, bubble footer) |
| `formatTime12h` | `10:30 AM` |
| `formatConversationTime` | `11.14 am` / `Yesterday` / `Aug 30` / `Aug 30, 2025` |
| `formatDayLabel` | `Today` / `Yesterday` / `Mon, Aug 31` (+ year) |
| `formatEventRange` | `Mon, Aug 31 · 10:30 AM – 11:00 AM` |
| `formatDuration` | `0:07`, `3:25`, `1:02:03` |
| `formatFileSize` | `842 B`, `2.4 MB`, `12 GB` |
| `formatMoney` | `Rs. 4,250` (NPR), `₹`, `$`, `€`, `£`; unknown currencies → `CODE 1,234`; decimals shown only when non-zero |
| `getInitials` | `JD` |
| `isEmojiOnly` | true for 1 to 3 emoji |

Money and timestamp formatters can be overridden on the renderer (`formatMoney`, `formatTimestamp`). On the web, consider `Intl.NumberFormat` / `Intl.DateTimeFormat` behind the same signatures.

---

## 13. Accessibility

- Icon-only controls have an `aria-label`. Reactions, poll options and RSVP chips expose their selected state (`aria-pressed` / `aria-checked`).
- Statuses pair color with an icon or text: delivery glyphs, badge labels, the poll check mark, the outcome icon.
- Hit targets are at least 44px (40px buttons plus padding).
- Text scales with user settings (use `rem`). Animations respect `prefers-reduced-motion`.
- Layout uses logical start/end properties, so alignment and corners mirror under `dir="rtl"`.
- The bubble wrapper is not a focusable element itself, so nested links and buttons stay reachable. Make the message focusable for keyboard access to the menu (`tabindex="0"` with roving focus in the list).
- The message list should be `role="log"` with `aria-live="polite"` so new incoming messages are announced. Safety warnings use `role="alert"`.
- Modals and sheets need a focus trap, Esc to close, and focus returned to the trigger.

---

## 14. Web-specific implementation notes

1. **Scroll anchoring.** Chat lists render bottom-up. Either use `flex-direction: column-reverse` on the scroller, or a virtualiser with "follow output" (react-virtuoso `followOutput`, or `initialTopMostItemIndex`). When prepending older messages (`prepend`), preserve the scroll position. Show `LoadOlderSpinner` at the top while fetching.
2. **Auto-scroll rule.** If the user is at the bottom when a message arrives, stick to the bottom. Otherwise increment the `ScrollToBottomButton` badge.
3. **Responsive layout.** At 768px and above, use a two-pane layout: chat list on the left (about 360px) and conversation on the right. Below that, the list and the conversation are separate routes. The profile can be a right-hand side panel on desktop and a sheet on mobile.
4. **Bottom sheets.** Use a centred dialog on desktop and a bottom sheet on mobile (Vaul or similar). Use `100dvh`, not `100vh`.
5. **Mobile web.** Make the input font size at least 16px to avoid iOS zoom, keep the composer above the virtual keyboard (`interactive-widget=resizes-content` in the viewport meta, or the VisualViewport API), and set `-webkit-tap-highlight-color: transparent`.
6. **Hover states.** Wrap them in `@media (hover: hover)` so they don't stick on touch.
7. **Memoisation.** Message rows must be memoised (`React.memo`), and `onAction` must be stable (`useCallback`). Lists can be long.
8. **Unknown types from the server.** The renderer throws `Unhandled message type: "…"`. On the web, prefer rendering a neutral "Unsupported message" fallback and logging it, so one bad item doesn't break the page.
9. **Security.** Never render message text as HTML. Validate URLs (`http:`/`https:` only) before `open-link`. Add `rel="noopener noreferrer"` to external links.

---

## 15. Adding a message type

1. Add a payload interface and a `MessageBase<'my-type', MyPayload>` member to the `ChatMessage` union.
2. TypeScript then fails in three places until you handle the type: the `PRESENTATION` record, the content `switch`, and `getMessagePreview`.
3. Write the content component: plain props, read `BubbleContext`, and use `MessageActionButton` for actions.
4. If it emits something new, add a member to `MessageAction`.

The shell needs no changes. For a new commerce card, compose the existing sections (`CommerceCardHeader`, `OrderItemList`, `OrderSummary`, `OrderReference`, `ScheduleInfo`, `ContactInfo`, `CommerceNote`, `CommerceStatusBadge`, `CommerceInfoNotice`) inside `CommerceMessageCard`. `PickupInformationMessage` in `src/components/chat/commerce/messages.tsx` (about 25 lines) is a good template.

---

## 16. Build checklist

- [ ] Tokens as CSS variables, light and dark
- [ ] Types, reducer and utils copied and unit-tested (port `src/__tests__/chatReducer.test.ts` and `utils.test.ts`)
- [ ] `MessageBubble` + `MessageRow` shell (grouping spacing, avatar column, join corner)
- [ ] `buildChatListItems` + date and unread dividers
- [ ] Footer + delivery glyphs + retry
- [ ] Reply quote with the 10px tuck, forwarded header
- [ ] Reactions pills + toggle
- [ ] Long-press / right-click popover with `computePopoverLayout`, lifted preview, menu rules
- [ ] Swipe to reply (touch)
- [ ] Delete dialog (for me / for everyone, order-linked guard)
- [ ] Text, rich text, link preview, deleted, emoji-only
- [ ] Image, gallery, video, voice, audio, GIF, sticker, file (transfer states)
- [ ] Poll, location, contact, event, payment, action card
- [ ] Commerce frame, outcomes, action rows, all 9 commerce cards
- [ ] Review sheet, counter offer, saved replies, product and order banners
- [ ] Safety warning detection + DealSafely intro + request bar + blocked bar + report sheet
- [ ] Composer (auto-grow, mic↔send, attach menu, autocomplete, reply/edit context, voice)
- [ ] Header, connection banner, pinned bar, in-chat search, typing indicator, scroll-to-bottom
- [ ] Multi-select + forward picker + message info
- [ ] Media viewer
- [ ] Chat list: sort, filters with counts, search, swipe/hover actions, action sheet, skeleton
- [ ] Accessibility pass (keyboard, screen reader, reduced motion, RTL)
- [ ] Responsive two-pane layout
