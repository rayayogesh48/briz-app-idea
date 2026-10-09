import type {
  OfferReviewPayload,
  OrderConfirmationPayload,
  OrderItem,
  OrderRequestPayload,
  OrderStatusPayload,
  OrderTimelinePayload,
  PickupInformationPayload,
  ProductPayload,
} from '../types/messages';
import { npr, photo } from './fixtures';

/** Order data mirroring the Briz Figma reference (node 10809:447). */

const CABLE: OrderItem = {
  id: 'cable',
  name: 'USB-C to USB-C Fast Charging Cable 1.5m',
  quantity: 1,
  unitPrice: npr(350),
};
const CHARGER: OrderItem = { id: 'charger', name: '20W Fast Charger', quantity: 1, unitPrice: npr(1200) };

const NOTES = 'Please pack both items together.';

export const orderRequestWithProposal: OrderRequestPayload = {
  orderId: '12',
  items: [{ ...CABLE, proposedUnitPrice: npr(300) }, CHARGER],
  totalItemCount: 4,
  total: npr(4250),
  notes: NOTES,
  actions: [{ id: 'review-order' }, { id: 'decline', variant: 'dangerGhost' }],
};

export const orderRequestAccepted: OrderRequestPayload = {
  ...orderRequestWithProposal,
  actions: undefined,
  outcome: 'accepted',
};

export const orderRequestDeclined: OrderRequestPayload = {
  ...orderRequestWithProposal,
  actions: undefined,
  outcome: 'declined-by-seller',
};

export const orderRequestDeclinedByCustomer: OrderRequestPayload = {
  ...orderRequestWithProposal,
  actions: undefined,
  outcome: 'declined-by-customer',
};

export const orderRequestExpired: OrderRequestPayload = {
  ...orderRequestWithProposal,
  actions: undefined,
  outcome: 'expired',
};

export const orderRequestAcceptDecline: OrderRequestPayload = {
  orderId: '18',
  items: [{ id: 'earbuds', name: 'Wireless Earbuds Pro', quantity: 2, unitPrice: npr(2800) }],
  total: npr(5600),
  actions: [{ id: 'accept' }, { id: 'decline' }],
};

export const offerReview: OfferReviewPayload = {
  orderId: '12',
  items: [{ ...CABLE, quantity: 2, unitPrice: npr(320) }, CHARGER],
  totalItemCount: 4,
  total: npr(4250),
  notes: NOTES,
  actions: [{ id: 'review-offer' }, { id: 'decline' }],
};

/** A non-final outcome: the notice appears and the customer can still respond. */
export const offerModifiedBySeller: OfferReviewPayload = { ...offerReview, outcome: 'modified-by-seller' };

export const orderConfirmation: OrderConfirmationPayload = {
  orderId: '12',
  items: [{ ...CABLE, unitPrice: npr(320) }, CHARGER],
  totalItemCount: 4,
  total: npr(3950),
  notes: NOTES,
  actions: [{ id: 'modify-order' }, { id: 'cancel-order' }],
};

export const orderConfirmationCancelled: OrderConfirmationPayload = {
  ...orderConfirmation,
  outcome: 'cancelled-by-customer',
};

export const orderConfirmationViewOnly: OrderConfirmationPayload = {
  ...orderConfirmation,
  actions: [{ id: 'view-order-details' }],
};

export const pickupInformation: PickupInformationPayload = {
  orderId: '12',
  total: npr(4250),
  storeName: 'Downtown Electronics Store',
  schedule: { label: 'Be there today at', value: '10:30–11:00 AM' },
  address: 'Lazimpat, Kathmandu',
  phone: '+977 9812345678',
  actions: [{ id: 'get-directions' }, { id: 'call-phone' }],
};

export const pickupCompleted: PickupInformationPayload = { ...pickupInformation, outcome: 'picked-up' };

export const orderConfirmedStatus: OrderStatusPayload = {
  heading: 'Order Confirmed',
  orderId: '12',
  total: npr(4250),
  schedule: { label: 'Customer wants pickup at', value: 'Aug 31 · 10:30 – 11:00 AM' },
  notice: 'Pickup info sent to the customer. Coordinate payment with the customer yourself.',
};

export const orderDeliveredStatus: OrderStatusPayload = {
  heading: 'Order Delivered',
  tone: 'neutral',
  orderId: '12',
  total: npr(4250),
  schedule: { label: 'Delivered on', value: 'Aug 31 · 2:45 PM' },
  outcome: 'delivered',
};

export const orderReadyStatus: OrderStatusPayload = {
  heading: 'Ready for Pickup',
  tone: 'warning',
  orderId: '12',
  total: npr(4250),
  schedule: { label: 'Pickup window', value: 'Today · 10:30 – 11:00 AM' },
  notice: 'Bring your order ID. The store holds orders for 24 hours.',
  actions: [{ id: 'get-directions' }],
};

export const orderTimeline: OrderTimelinePayload = {
  orderId: '12',
  steps: [
    { id: 'requested', label: 'Order requested', state: 'done', time: 'Aug 31 · 9:22 AM' },
    { id: 'accepted', label: 'Accepted by seller', state: 'done', time: 'Aug 31 · 9:34 AM' },
    { id: 'ready', label: 'Ready for pickup', state: 'current', time: 'Expected by 10:30 AM' },
    { id: 'picked-up', label: 'Picked up', state: 'upcoming' },
  ],
  actions: [{ id: 'get-directions' }],
};

export const orderTimelineCompleted: OrderTimelinePayload = {
  orderId: '9',
  steps: [
    { id: 'requested', label: 'Order requested', state: 'done', time: 'Aug 28 · 2:10 PM' },
    { id: 'accepted', label: 'Accepted by seller', state: 'done', time: 'Aug 28 · 2:25 PM' },
    { id: 'ready', label: 'Ready for pickup', state: 'done', time: 'Aug 29 · 11:00 AM' },
    { id: 'picked-up', label: 'Picked up', state: 'done', time: 'Aug 29 · 4:40 PM' },
  ],
  outcome: 'picked-up',
};

export const productShare: ProductPayload = {
  productId: 'earbuds-pro',
  name: 'Wireless Earbuds Pro with Charging Case',
  description: 'Active noise cancellation · 24-hour battery',
  price: npr(2800),
  originalPrice: npr(3400),
  imageUri: photo('briz-earbuds', 640, 400).uri,
  inStock: true,
  actions: [
    { id: 'add-to-order', label: 'Add to Order', variant: 'primary' },
    { id: 'view-product', label: 'View Product' },
  ],
};

export const productOutOfStock: ProductPayload = {
  productId: 'case-clear',
  name: 'Clear Protective Case',
  price: npr(450),
  inStock: false,
  actions: [{ id: 'notify-me', label: 'Notify Me' }],
};
