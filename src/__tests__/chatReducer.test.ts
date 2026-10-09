import { orderRequestWithProposal } from '../mocks/commerce';
import type { ChatMessage, PollPayload } from '../types/messages';
import { applyPollVote, chatReducer, toggleReaction } from '../utils/chatReducer';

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

  it('is a no-op for unknown ids', () => {
    expect(chatReducer(messages, { type: 'toggle-reaction', messageId: 'nope', emoji: '👍' })).toEqual(messages);
  });
});
