import { orderRequestWithProposal } from '../mocks/commerce';
import type { ChatMessage, PollPayload } from '../types/messages';
import { applyPollVote, chatReducer, toggleReaction } from '../utils/chatReducer';
import { isOrderLinkedMessage } from '../utils/orderLinked';

const base = { senderId: 'maya', direction: 'incoming', createdAt: '2026-08-31T09:00:00' } as const;

const poll: PollPayload = {
  question: 'Pickup slot?',
  closed: false,
  options: [
    { id: 'a', label: 'Morning', votes: 2 },
    { id: 'b', label: 'Afternoon', votes: 1 },
  ],
};

const messages: ChatMessage[] = [
  { ...base, id: 'text', type: 'text', payload: { text: 'Hello' } },
  { ...base, id: 'poll', type: 'poll', payload: poll },
  { ...base, id: 'order', type: 'order-request', payload: orderRequestWithProposal },
  {
    ...base,
    id: 'file',
    type: 'file',
    payload: { kind: 'pdf', fileName: 'a.pdf', extension: 'pdf', sizeBytes: 10, transferState: 'idle' },
  },
];

function find<T extends ChatMessage['type']>(list: ChatMessage[], id: string, type: T) {
  const message = list.find((candidate) => candidate.id === id);
  if (message?.type !== type) throw new Error(`Expected ${id} to be a ${type} message`);
  return message as Extract<ChatMessage, { type: T }>;
}

describe('toggleReaction', () => {
  it('adds a new reaction from the current user', () => {
    expect(toggleReaction([], '👍')).toEqual([{ emoji: '👍', count: 1, reactedByMe: true }]);
  });

  it("joins someone else's reaction", () => {
    expect(toggleReaction([{ emoji: '👍', count: 2 }], '👍')).toEqual([{ emoji: '👍', count: 3, reactedByMe: true }]);
  });

  it('withdraws the reaction and drops empty entries', () => {
    expect(toggleReaction([{ emoji: '👍', count: 1, reactedByMe: true }], '👍')).toEqual([]);
    expect(toggleReaction([{ emoji: '👍', count: 3, reactedByMe: true }], '👍')).toEqual([
      { emoji: '👍', count: 2, reactedByMe: false },
    ]);
  });
});

describe('applyPollVote', () => {
  it('casts a vote', () => {
    const voted = applyPollVote(poll, 'b');
    expect(voted.selectedOptionId).toBe('b');
    expect(voted.options.map((option) => option.votes)).toEqual([2, 2]);
  });

  it('moves a vote between options', () => {
    const moved = applyPollVote(applyPollVote(poll, 'b'), 'a');
    expect(moved.selectedOptionId).toBe('a');
    expect(moved.options.map((option) => option.votes)).toEqual([3, 1]);
  });

  it('retracts a vote when the same option is chosen again', () => {
    const retracted = applyPollVote(applyPollVote(poll, 'a'), 'a');
    expect(retracted.selectedOptionId).toBeUndefined();
    expect(retracted.options.map((option) => option.votes)).toEqual([2, 1]);
  });

  it('ignores closed polls and unknown options', () => {
    const closed = { ...poll, closed: true };
    expect(applyPollVote(closed, 'a')).toBe(closed);
    expect(applyPollVote(poll, 'missing')).toBe(poll);
  });
});

describe('chatReducer', () => {
  it('appends and deletes messages', () => {
    const appended = chatReducer(messages, {
      type: 'append',
      message: { ...base, id: 'new', type: 'text', payload: { text: 'New' } },
    });
    expect(appended.map((message) => message.id)).toEqual(['text', 'poll', 'order', 'file', 'new']);
    expect(chatReducer(appended, { type: 'delete', messageId: 'poll' })).toHaveLength(4);
  });

  it('deleting for everyone leaves a placeholder in the same position', () => {
    const reacted = chatReducer(messages, { type: 'toggle-reaction', messageId: 'text', emoji: '👍' });
    const next = chatReducer(reacted, { type: 'delete-for-everyone', messageId: 'text', deletedAt: '2026-08-31T10:00:00' });

    expect(next).toHaveLength(messages.length);
    expect(next[0]).toEqual({
      id: 'text',
      type: 'deleted',
      senderId: 'maya',
      direction: 'incoming',
      createdAt: '2026-08-31T09:00:00',
      payload: { deletedAt: '2026-08-31T10:00:00' },
    });
  });

  it('edits text messages and marks them edited', () => {
    const edited = find(chatReducer(messages, { type: 'edit-text', messageId: 'text', text: 'Hi' }), 'text', 'text');
    expect(edited.payload.text).toBe('Hi');
    expect(edited.edited).toBe(true);
  });

  it('does not edit non-text messages', () => {
    expect(chatReducer(messages, { type: 'edit-text', messageId: 'poll', text: 'Hi' })[1]).toBe(messages[1]);
  });

  it('routes poll votes to the poll payload', () => {
    const next = chatReducer(messages, { type: 'poll-vote', messageId: 'poll', optionId: 'a' });
    expect(find(next, 'poll', 'poll').payload.selectedOptionId).toBe('a');
  });

  it('records an order outcome on commerce messages only', () => {
    const next = chatReducer(messages, { type: 'set-order-outcome', messageId: 'order', outcome: 'accepted' });
    expect(find(next, 'order', 'order-request').payload.outcome).toBe('accepted');

    const untouched = chatReducer(messages, { type: 'set-order-outcome', messageId: 'text', outcome: 'expired' });
    expect(untouched[0]).toBe(messages[0]);
  });

  it('tracks file transfer progress', () => {
    const next = chatReducer(messages, {
      type: 'set-file-transfer',
      messageId: 'file',
      state: 'downloading',
      progress: 0.4,
    });
    expect(find(next, 'file', 'file').payload).toMatchObject({ transferState: 'downloading', progress: 0.4 });
  });

  it('leaves other messages referentially untouched', () => {
    const next = chatReducer(messages, { type: 'toggle-reaction', messageId: 'text', emoji: '👍' });
    expect(next[1]).toBe(messages[1]);
    expect(next[0]?.reactions).toEqual([{ emoji: '👍', count: 1, reactedByMe: true }]);
  });

  it('prepends messages at the start of the list for pagination', () => {
    const older: ChatMessage[] = [{ ...base, id: 'old-1', type: 'text', payload: { text: 'Old message' } }];
    const next = chatReducer(messages, { type: 'prepend', messages: older });
    expect(next).toHaveLength(messages.length + 1);
    expect(next[0]?.id).toBe('old-1');
    expect(next[1]?.id).toBe('text');
  });

  it('never deletes an order-linked card', () => {
    const before = find(messages, 'order', 'order-request');
    const deletedAt = '2026-08-31T10:00:00';

    expect(chatReducer(messages, { type: 'delete', messageId: 'order' })).toHaveLength(messages.length);
    expect(find(chatReducer(messages, { type: 'delete-for-everyone', messageId: 'order', deletedAt }), 'order', 'order-request')).toEqual(before);

    const batched = chatReducer(messages, { type: 'batch-delete', messageIds: ['text', 'order'] });
    expect(batched.map((message) => message.id)).toContain('order');
    expect(batched.map((message) => message.id)).not.toContain('text');
  });

  it('locks every commerce card type, products included', () => {
    const locked: ChatMessage['type'][] = [
      'order-request',
      'order-confirmation',
      'offer-review',
      'pickup-information',
      'order-status',
      'order-timeline',
      'order-receipt',
      'rating-prompt',
      'product',
    ];
    for (const type of locked) expect(isOrderLinkedMessage({ type } as ChatMessage)).toBe(true);
    expect(isOrderLinkedMessage({ type: 'text' } as ChatMessage)).toBe(false);
  });

  it('batch-deletes multiple messages at once', () => {
    const next = chatReducer(messages, { type: 'batch-delete', messageIds: ['text', 'poll'] });
    expect(next).toHaveLength(messages.length - 2);
    expect(next.map((m) => m.id)).toEqual(['order', 'file']);
  });

  it('submits rating on rating-prompt messages', () => {
    const ratingMessage: ChatMessage = {
      ...base,
      id: 'rating-1',
      type: 'rating-prompt',
      payload: { orderId: '12', storeName: 'Store', tags: ['Fast'] },
    };
    const list = [...messages, ratingMessage];
    const next = chatReducer(list, {
      type: 'submit-rating',
      messageId: 'rating-1',
      rating: 5,
      tags: ['Fast'],
    });
    const updated = find(next, 'rating-1', 'rating-prompt');
    expect(updated.payload.submitted).toBe(true);
    expect(updated.payload.rating).toBe(5);
    expect(updated.payload.selectedTags).toEqual(['Fast']);
  });

  it('is a no-op for unknown ids', () => {
    expect(chatReducer(messages, { type: 'toggle-reaction', messageId: 'nope', emoji: '👍' })).toEqual(messages);
  });
});
