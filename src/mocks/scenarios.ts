import type { ChatMessage, Money, ProductPayload, SystemNoticePayload } from '../types/messages';
import {
  offerModifiedBySeller,
  orderConfirmationForCustomer,
  orderConfirmedStatus,
  orderDeliveredStatus,
  orderPickedUpStatus,
  orderReceipt,
  orderRequestDeclined,
  orderRequestSingleItem,
  orderRequestWithProposal,
  pickupInformation,
  productShare,
  ratingPrompt,
} from './commerce';
import {
  CONVERSATION,
  FIRST_UNREAD_MESSAGE_ID,
  OLDER_MESSAGES,
  UNREAD_COUNT,
} from './conversation';
import { npr, stamp } from './fixtures';
import { sellerProfile } from './profile';

/** Whose phone the preview is on. The other person in the chat is the opposite role. */
export type ScenarioViewer = 'seller' | 'customer';

/** A conversation state the Playground can be opened in, as the seller or as the customer sees it. */
export interface PlaygroundScenario {
  id: string;
  viewer: ScenarioViewer;
  label: string;
  description: string;
  messages: ChatMessage[];
  /** Earlier messages loaded on scroll. Without them the chat starts at its intro. */
  olderMessages?: readonly ChatMessage[];
  unread?: { firstUnreadMessageId: string; count: number };
  pinnedId?: string;
  /** The order shown in the banner under the header. */
  activeOrder?: { orderId: string; status: string; itemCount: number; total: Money; messageId: string };
  /** The listing the chat was opened from. */
  product?: ProductPayload;
  /** First contact that hasn't been accepted yet. */
  isRequest?: boolean;
  muted?: boolean;
  blocked?: boolean;
}

const AUG_12 = '2026-08-12';
const AUG_29 = '2026-08-29';

const text = (id: string, direction: 'incoming' | 'outgoing', time: string, body: string, day?: string): ChatMessage => ({
  ...stamp(id, direction, time, day),
  ...(direction === 'outgoing' ? { deliveryStatus: 'read' as const } : {}),
  type: 'text',
  payload: { text: body },
});

const notice = (id: string, time: string, payload: SystemNoticePayload, day?: string): ChatMessage => ({
  ...stamp(id, 'incoming', time, day),
  senderId: 'system',
  type: 'system-notice',
  payload,
});

/** In the customer's view, what arrives comes from the store rather than from Maya. */
const SELLER_ID = sellerProfile.participant.id;

function fromSeller(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((message) =>
    message.direction === 'incoming' && message.senderId !== 'system' ? { ...message, senderId: SELLER_ID } : message,
  );
}

/** Common fields for a message from one side of the deal, placed left or right for the viewer. */
function side(viewer: ScenarioViewer, from: ScenarioViewer, id: string, time: string, day?: string) {
  const mine = viewer === from;
  return { ...stamp(id, mine ? 'outgoing' : 'incoming', time, day), ...(mine ? { deliveryStatus: 'read' as const } : {}) };
}

/** One finished order, from request to receipt, on a given day. */
function completedOrder(
  viewer: ScenarioViewer,
  prefix: string,
  orderId: string,
  day: string,
  dayLabel: string,
  total: Money,
  delivered: boolean,
): ChatMessage[] {
  const request = {
    ...orderRequestSingleItem,
    orderId,
    // One line that adds up to the order total.
    items: [{ id: 'earbuds', name: 'Wireless Earbuds Pro', quantity: 1, unitPrice: total }],
    total,
    actions: undefined,
    outcome: 'accepted' as const,
  };
  const closing = delivered ? orderDeliveredStatus : orderPickedUpStatus;
  const pickupWindow = `${dayLabel} · 2:30 – 3:00 PM`;
  return [
    { ...side(viewer, 'customer', `${prefix}-1`, '10:02', day), type: 'text', payload: { text: 'Hi! I’d like to place an order.' } },
    { ...side(viewer, 'customer', `${prefix}-2`, '10:04', day), type: 'order-request', payload: request },
    notice(`${prefix}-3`, '10:10', { text: `Order #${orderId} has been accepted.`, tone: 'success', icon: 'check' }, day),
    // The seller keeps a confirmation; the customer gets where and when to collect.
    viewer === 'seller'
      ? {
          ...side(viewer, 'seller', `${prefix}-4`, '10:11', day),
          type: 'order-status',
          payload: {
            ...orderConfirmedStatus,
            orderId,
            total,
            schedule: { label: 'Customer wants pickup at', value: pickupWindow },
          },
        }
      : {
          ...side(viewer, 'seller', `${prefix}-4`, '10:11', day),
          type: 'pickup-information',
          payload: {
            ...pickupInformation,
            orderId,
            total,
            schedule: { label: 'Be there on', value: pickupWindow },
            outcome: delivered ? 'delivered' : 'picked-up',
          },
        },
    { ...side(viewer, 'customer', `${prefix}-5`, '10:15', day), type: 'text', payload: { text: 'Thanks, see you then.' } },
    {
      ...side(viewer, 'seller', `${prefix}-6`, '14:45', day),
      type: 'order-status',
      payload: {
        ...closing,
        orderId,
        total,
        schedule: { label: delivered ? 'Delivered on' : 'Picked up on', value: `${dayLabel} · 2:45 PM` },
      },
    },
    {
      ...side(viewer, 'seller', `${prefix}-7`, '14:50', day),
      type: 'order-receipt',
      // The receipt restates this order, so its lines and total match the request above.
      payload: {
        ...orderReceipt,
        orderId,
        invoiceNumber: `INV-${day}-${orderId}`,
        date: `${dayLabel}, 2026`,
        items: request.items,
        subtotal: total,
        discount: undefined,
        tax: undefined,
        total,
        notes: delivered ? 'Delivered to the customer.' : 'Customer picked up at Lazimpat branch.',
      },
    },
  ];
}

const requestWaiting: ChatMessage[] = [
  text('w-1', 'incoming', '09:20', 'Hi! Is the 20W charger in stock?'),
  text('w-2', 'outgoing', '09:21', 'Yes, we have six left.'),
  text('w-3', 'incoming', '09:21', 'Could you do Rs. 300 for the cable?'),
  { ...stamp('w-4', 'incoming', '09:22'), type: 'order-request', payload: orderRequestWithProposal },
];

const confirmed: ChatMessage[] = [
  ...requestWaiting.slice(0, 3),
  {
    ...stamp('p-4', 'incoming', '09:22'),
    type: 'order-request',
    payload: { ...orderRequestWithProposal, actions: undefined, outcome: 'accepted' },
  },
  notice('p-5', '09:34', { text: 'Order #12 has been accepted.', tone: 'success', icon: 'check' }),
  { ...stamp('p-6', 'outgoing', '09:34'), deliveryStatus: 'read', type: 'order-status', payload: orderConfirmedStatus },
  { ...stamp('p-7', 'incoming', '09:50'), type: 'pickup-information', payload: pickupInformation },
  text('p-8', 'incoming', '09:52', 'Perfect, see you at 10:30!'),
];

const ORDER_12 = { orderId: '12', itemCount: 4, total: npr(4250) };

/* ------------------------------- Customer side ------------------------------ */

const mine = (id: string, time: string, body: string, day?: string) => text(id, 'outgoing', time, body, day);
const theirs = (id: string, time: string, body: string, day?: string) => text(id, 'incoming', time, body, day);

/** The customer's own request: sent, with nothing to act on until the seller answers. */
const sentRequest = { ...orderRequestWithProposal, actions: undefined };

const customerAsked: ChatMessage[] = [
  mine('cw-1', '09:20', 'Hi! Is the 20W charger in stock?'),
  theirs('cw-2', '09:21', 'Yes, we have six left.'),
  mine('cw-3', '09:21', 'Could you do Rs. 300 for the cable?'),
];

const customerWaiting: ChatMessage[] = [
  ...customerAsked,
  { ...stamp('cw-4', 'outgoing', '09:22'), deliveryStatus: 'delivered', type: 'order-request', payload: sentRequest },
];

const customerConfirmed: ChatMessage[] = [
  ...customerAsked,
  {
    ...stamp('cp-4', 'outgoing', '09:22'),
    deliveryStatus: 'read',
    type: 'order-request',
    payload: { ...sentRequest, outcome: 'accepted' },
  },
  notice('cp-5', '09:34', { text: 'The seller accepted order #12.', tone: 'success', icon: 'check' }),
  { ...stamp('cp-6', 'incoming', '09:35'), type: 'pickup-information', payload: pickupInformation },
  {
    ...stamp('cp-7', 'outgoing', '09:36'),
    deliveryStatus: 'read',
    type: 'order-confirmation',
    payload: orderConfirmationForCustomer,
  },
  mine('cp-8', '09:52', 'Perfect, see you at 10:30!'),
];

const customerScenario = (scenario: Omit<PlaygroundScenario, 'viewer'>): PlaygroundScenario => ({
  ...scenario,
  viewer: 'customer',
  messages: fromSeller(scenario.messages),
});

const CUSTOMER_DRAFTS: Omit<PlaygroundScenario, 'viewer'>[] = [
  {
    id: 'customer-new',
    label: 'Start of conversation',
    description: 'A new chat with a store: the intro and the compulsory Deal Safely notice.',
    messages: [],
  },
  {
    id: 'customer-from-listing',
    label: 'Opened from a listing',
    description: 'The product sits under the header with one-tap questions. The first one sends the product with it.',
    product: productShare,
    messages: [],
  },
  {
    id: 'customer-order-waiting',
    label: 'Order request sent',
    description: 'The customer’s own request with a proposed price, waiting on the seller. Nothing to act on.',
    messages: customerWaiting,
    activeOrder: { ...ORDER_12, status: 'Waiting for seller', messageId: 'cw-4' },
  },
  {
    id: 'customer-order-confirmed',
    label: 'Order confirmed',
    description: 'The seller accepted: pickup information with directions and call, and the option to cancel.',
    messages: customerConfirmed,
    pinnedId: 'cp-6',
    unread: { firstUnreadMessageId: 'cp-6', count: 1 },
    activeOrder: { ...ORDER_12, status: 'Ready for Pickup', messageId: 'cp-6' },
  },
  {
    id: 'customer-order-modified',
    label: 'Seller modified the order',
    description: 'The seller changed the order. Review Offer opens the sheet to accept or decline.',
    messages: [
      ...customerWaiting,
      theirs('co-5', '09:30', 'The cable is Rs. 320 at best, and I can do two. I’ve updated the order.'),
      { ...stamp('co-6', 'incoming', '09:31'), type: 'offer-review', payload: offerModifiedBySeller },
    ],
    unread: { firstUnreadMessageId: 'co-5', count: 2 },
    activeOrder: { ...ORDER_12, status: 'Waiting for you', messageId: 'co-6' },
  },
  {
    id: 'customer-order-completed',
    label: 'Order completed',
    description: 'One order through delivery and receipt, then the prompt to rate the seller.',
    messages: [
      ...completedOrder('customer', 'cd', '12', '2026-08-31', 'Aug 31', npr(4250), true),
      { ...stamp('cd-8', 'incoming', '14:55'), type: 'rating-prompt', payload: ratingPrompt },
    ],
  },
  {
    id: 'customer-orders-completed',
    label: 'Multiple orders completed',
    description: 'A returning customer’s history with one store: three finished orders, then a new question.',
    messages: [
      ...completedOrder('customer', 'cm1', '7', AUG_12, 'Aug 12', npr(2800), true),
      ...completedOrder('customer', 'cm2', '9', AUG_29, 'Aug 29', npr(3100), false),
      ...completedOrder('customer', 'cm3', '12', '2026-08-31', 'Aug 31', npr(4250), true),
      mine('cm4-1', '16:20', 'Hi again! Do you have the braided cable back in stock?'),
    ],
  },
  {
    id: 'customer-order-declined',
    label: 'Order declined',
    description: 'The seller declined the request. The customer’s card shows the outcome.',
    messages: [
      ...customerAsked,
      { ...stamp('cx-4', 'outgoing', '09:22'), deliveryStatus: 'read', type: 'order-request', payload: orderRequestDeclined },
      notice('cx-5', '09:40', { text: 'The seller declined your request.', tone: 'danger', icon: 'x' }),
      theirs('cx-6', '09:41', 'Sorry, the cable is out of stock until next week.'),
    ],
  },
  {
    id: 'customer-risky',
    label: 'Risky messages',
    description: 'Cautions under a seller’s messages asking for a call, an outside payment, or a move off the app.',
    messages: [
      mine('ck-1', '09:19', 'Is the charger available?'),
      theirs('ck-2', '09:20', 'Yes. Call me on 9801234567 and we can settle it.'),
      theirs('ck-3', '09:21', 'Pay the advance here first: https://esewa-pay.example.com/send/4821'),
      theirs('ck-4', '09:22', 'Or message me on WhatsApp, it is easier.'),
    ],
  },
  {
    id: 'customer-muted',
    label: 'Muted',
    description: 'The customer muted this store: muted bell in the header and no in-app banners.',
    muted: true,
    messages: customerConfirmed,
  },
  {
    id: 'customer-blocked',
    label: 'Blocked',
    description: 'The customer blocked this store: no calls, and the composer is replaced by an Unblock bar.',
    blocked: true,
    messages: customerConfirmed,
  },
];

const CUSTOMER_SCENARIOS: readonly PlaygroundScenario[] = CUSTOMER_DRAFTS.map(customerScenario);

export const PLAYGROUND_SCENARIOS: readonly PlaygroundScenario[] = [
  {
    id: 'full',
    viewer: 'seller',
    label: 'Full conversation',
    description: 'A long chat with most message types, unread divider, pinned message and an active order.',
    messages: CONVERSATION,
    olderMessages: OLDER_MESSAGES,
    unread: { firstUnreadMessageId: FIRST_UNREAD_MESSAGE_ID, count: UNREAD_COUNT },
    pinnedId: 'c-12',
    activeOrder: { ...ORDER_12, status: 'Ready for Pickup', messageId: 'c-12' },
  },
  {
    id: 'new',
    viewer: 'seller',
    label: 'Start of conversation',
    description: 'Nothing sent yet: the intro and the compulsory Deal Safely notice.',
    messages: [],
  },
  {
    id: 'from-listing',
    viewer: 'seller',
    label: 'Opened from a listing',
    description: 'The customer asked about a product. It stays under the header and arrives with the first message.',
    product: productShare,
    messages: [
      { ...stamp('l-1', 'incoming', '09:20'), type: 'product', payload: { ...productShare, actions: undefined } },
      text('l-2', 'incoming', '09:20', 'Is this available?'),
    ],
    unread: { firstUnreadMessageId: 'l-1', count: 2 },
  },
  {
    id: 'request',
    viewer: 'seller',
    label: 'Message request',
    description: 'First contact from a stranger. The composer is replaced until the request is accepted.',
    isRequest: true,
    messages: [
      text('r-1', 'incoming', '11:00', 'Hello, do you accept wholesale supply orders?'),
      text('r-2', 'incoming', '11:00', 'For bulk rates, message me on Viber: 9801234567.'),
    ],
  },
  {
    id: 'order-waiting',
    viewer: 'seller',
    label: 'Order request waiting',
    description: 'A request with a proposed price, waiting for the seller to review it.',
    messages: requestWaiting,
    unread: { firstUnreadMessageId: 'w-3', count: 2 },
    activeOrder: { ...ORDER_12, status: 'Awaiting your review', messageId: 'w-4' },
  },
  {
    id: 'order-confirmed',
    viewer: 'seller',
    label: 'Order confirmed',
    description: 'Accepted and confirmed, with pickup details sent. Nothing completed yet.',
    messages: confirmed,
    pinnedId: 'p-6',
    activeOrder: { ...ORDER_12, status: 'Ready for Pickup', messageId: 'p-6' },
  },
  {
    id: 'order-completed',
    viewer: 'seller',
    label: 'Order completed',
    description: 'One order from request to delivery, receipt and rating. No active order remains.',
    messages: [
      ...completedOrder('seller', 'd', '12', '2026-08-31', 'Aug 31', npr(4250), true),
      { ...stamp('d-8', 'incoming', '14:55'), type: 'rating-prompt', payload: ratingPrompt },
      text('d-9', 'incoming', '15:02', 'Got everything, thank you!'),
    ],
  },
  {
    id: 'orders-completed',
    viewer: 'seller',
    label: 'Multiple orders completed',
    description: 'A returning customer: three finished orders on different days, then a new enquiry.',
    messages: [
      ...completedOrder('seller', 'm1', '7', AUG_12, 'Aug 12', npr(2800), true),
      ...completedOrder('seller', 'm2', '9', AUG_29, 'Aug 29', npr(3100), false),
      ...completedOrder('seller', 'm3', '12', '2026-08-31', 'Aug 31', npr(4250), true),
      text('m4-1', 'incoming', '16:20', 'Hi again! Do you have the braided cable back in stock?'),
    ],
    unread: { firstUnreadMessageId: 'm4-1', count: 1 },
  },
  {
    id: 'order-declined',
    viewer: 'seller',
    label: 'Order declined',
    description: 'The seller declined the request. The card keeps the outcome and loses its actions.',
    messages: [
      ...requestWaiting.slice(0, 3),
      { ...stamp('x-4', 'incoming', '09:22'), type: 'order-request', payload: orderRequestDeclined },
      notice('x-5', '09:40', { text: 'You have declined this request.', tone: 'danger', icon: 'x' }),
      text('x-6', 'outgoing', '09:41', 'Sorry, the cable is out of stock until next week.'),
    ],
  },
  {
    id: 'risky',
    viewer: 'seller',
    label: 'Risky messages',
    description: 'Cautions under messages with a phone number, an outside payment link, or a request to leave the app.',
    messages: [
      text('k-1', 'incoming', '09:20', 'Sure, call me on 9801234567 and we can settle it.'),
      text('k-2', 'incoming', '09:21', 'Pay the advance here first: https://esewa-pay.example.com/send/4821'),
      text('k-3', 'incoming', '09:22', 'Let’s continue on WhatsApp, it is easier.'),
      text('k-4', 'outgoing', '09:25', 'I’d rather keep it here, thanks.'),
    ],
  },
  {
    id: 'muted',
    viewer: 'seller',
    label: 'Muted',
    description: 'Notifications are off for this chat: the header shows a muted bell and banners are suppressed.',
    muted: true,
    messages: confirmed,
  },
  {
    id: 'blocked',
    viewer: 'seller',
    label: 'Blocked',
    description: 'The customer is blocked: calls are disabled and the composer is replaced by an Unblock bar.',
    blocked: true,
    messages: confirmed,
  },
  ...CUSTOMER_SCENARIOS,
];

export const DEFAULT_SCENARIO_ID = 'full';

export function getScenariosFor(viewer: ScenarioViewer): PlaygroundScenario[] {
  return PLAYGROUND_SCENARIOS.filter((scenario) => scenario.viewer === viewer);
}

/** The same situation on the other person's phone, or that side's first preview when there is no match. */
export function getCounterpartId(scenario: PlaygroundScenario): string {
  const viewer: ScenarioViewer = scenario.viewer === 'seller' ? 'customer' : 'seller';
  const id = viewer === 'customer' ? `customer-${scenario.id}` : scenario.id.replace(/^customer-/, '');
  const others = getScenariosFor(viewer);
  return (others.find((candidate) => candidate.id === id) ?? others[0] ?? scenario).id;
}

export function getScenario(id: string): PlaygroundScenario {
  const scenario = PLAYGROUND_SCENARIOS.find((candidate) => candidate.id === id) ?? PLAYGROUND_SCENARIOS[0];
  if (!scenario) throw new Error('No playground scenarios are defined');
  return scenario;
}
