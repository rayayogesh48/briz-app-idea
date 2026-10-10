import { fireEvent, render, screen } from '@testing-library/react-native';
import { Info } from 'lucide-react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { getConversationActions } from '../components/chat/conversations/conversationActions';
import { ConversationList } from '../components/chat/conversations/ConversationList';
import {
  ConversationListItem,
  type ConversationListItemProps,
} from '../components/chat/conversations/ConversationListItem';
import { ActionSheet } from '../components/chat/shared/ActionSheet';
import { CONVERSATIONS } from '../mocks/conversations';
import type { ConversationSummary } from '../types/conversations';
import {
  conversationsReducer,
  countByFilter,
  filterConversations,
  isUnread,
  sortConversations,
} from '../utils/conversations';
import { formatConversationTime } from '../utils/format';

const base: ConversationSummary = {
  id: 'c1',
  participant: { id: 'sagar', name: 'Sagar Mobile Hub' },
  preview: { kind: 'text', text: 'Yes, the charger is in stock.' },
  updatedAt: '2026-08-31T11:14:00',
};

function renderItem(conversation: ConversationSummary, props: Partial<ConversationListItemProps> = {}) {
  return render(
    <GestureHandlerRootView>
      <ConversationListItem conversation={conversation} formatTime={() => '11.14 am'} {...props} />
    </GestureHandlerRootView>,
  );
}

describe('ConversationListItem', () => {
  it('shows the preview and time', async () => {
    await renderItem(base);
    expect(screen.getByText('Yes, the charger is in stock.')).toBeTruthy();
    expect(screen.getByText('11.14 am')).toBeTruthy();
  });

  it('shows the unread count, capped at 99+', async () => {
    const view = await renderItem({ ...base, unreadCount: 3 });
    expect(screen.getByText('3')).toBeTruthy();

    await view.unmount();
    await renderItem({ ...base, unreadCount: 128 });
    expect(screen.getByText('99+')).toBeTruthy();
  });

  it('replaces the preview while the other party is typing', async () => {
    await renderItem({ ...base, isTyping: true, draft: 'Hold one for me' });
    expect(screen.getByText('Typing…')).toBeTruthy();
    expect(screen.queryByText(base.preview.text)).toBeNull();
  });

  it('shows a draft in place of the preview', async () => {
    await renderItem({ ...base, draft: 'Hold one for me' });
    expect(screen.getByText(/Hold one for me/)).toBeTruthy();
    expect(screen.getByText(/Draft:/)).toBeTruthy();
  });

  it('prefixes the user’s own latest message and announces its delivery state', async () => {
    await renderItem({ ...base, preview: { kind: 'text', text: 'On my way.', fromMe: true, deliveryStatus: 'read' } });
    expect(screen.getByText(/You: On my way\./)).toBeTruthy();
    expect(screen.getByLabelText(/You: On my way\., Read/)).toBeTruthy();
  });

  it('describes presence, unread, pinned and muted state to screen readers', async () => {
    await renderItem({ ...base, isOnline: true, unreadCount: 2, isPinned: true, isMuted: true });
    expect(
      screen.getByLabelText(
        'Sagar Mobile Hub, online, 2 unread messages, Yes, the charger is in stock., 11.14 am, pinned, muted',
      ),
    ).toBeTruthy();
  });

  it('reports press and long press with the conversation', async () => {
    const onPress = jest.fn();
    const onLongPress = jest.fn();
    await renderItem(base, { onPress, onLongPress });

    await fireEvent.press(screen.getByTestId('conversation-c1'));
    await fireEvent(screen.getByTestId('conversation-c1'), 'longPress');

    expect(onPress).toHaveBeenCalledWith(base);
    expect(onLongPress).toHaveBeenCalledWith(base);
  });

  it('keeps swipe actions out of reach until their side is open', async () => {
    const onDelete = jest.fn();
    const onToggleMute = jest.fn();
    const view = await renderItem(base, { onDelete, onToggleMute });
    expect(screen.queryByTestId('conversation-delete-c1')).toBeNull();

    await view.unmount();
    await renderItem(base, { onDelete, onToggleMute, swipeOpenSide: 'trailing' });
    await fireEvent.press(screen.getByTestId('conversation-delete-c1'));
    expect(onDelete).toHaveBeenCalledWith(base);
  });

  it('applies a quick action and closes the row', async () => {
    const onToggleRead = jest.fn();
    const onSwipeOpenSideChange = jest.fn();
    await renderItem(base, { onToggleRead, swipeOpenSide: 'leading', onSwipeOpenSideChange });

    await fireEvent.press(screen.getByTestId('conversation-read-c1'));

    expect(onToggleRead).toHaveBeenCalledWith(base);
    expect(onSwipeOpenSideChange).toHaveBeenCalledWith(base, null);
  });

  it('closes an open row on tap instead of opening the conversation', async () => {
    const onPress = jest.fn();
    const onSwipeOpenSideChange = jest.fn();
    await renderItem(base, { onPress, onDelete: jest.fn(), swipeOpenSide: 'trailing', onSwipeOpenSideChange });

    await fireEvent.press(screen.getByTestId('conversation-c1'));

    expect(onPress).not.toHaveBeenCalled();
    expect(onSwipeOpenSideChange).toHaveBeenCalledWith(base, null);
  });
});

describe('ConversationList', () => {
  const renderList = (props: Partial<Parameters<typeof ConversationList>[0]> = {}) =>
    render(
      <GestureHandlerRootView>
        <ConversationList conversations={CONVERSATIONS} formatTime={() => 'now'} {...props} />
      </GestureHandlerRootView>,
    );

  it('shows placeholder rows while loading', async () => {
    await renderList({ loading: true });
    expect(screen.getByTestId('conversation-list-skeleton')).toBeTruthy();
    expect(screen.queryByTestId('conversation-conv-maya')).toBeNull();
  });

  it('filters to unread conversations', async () => {
    await renderList();
    await fireEvent.press(screen.getByTestId('conversation-filter-unread'));

    expect(screen.getByTestId('conversation-conv-maya')).toBeTruthy();
    expect(screen.getByTestId('conversation-conv-kanti')).toBeTruthy();
    expect(screen.queryByTestId('conversation-conv-arjun')).toBeNull();
  });

  it('searches by name and explains an empty result', async () => {
    await renderList();
    await fireEvent.changeText(screen.getByLabelText('Search conversations'), 'pooja');
    expect(screen.getByTestId('conversation-conv-pooja')).toBeTruthy();
    expect(screen.queryByTestId('conversation-conv-maya')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Search conversations'), 'zzz');
    expect(screen.getByText('No conversations found')).toBeTruthy();
  });

  it('lists who is online, and hides that row while searching', async () => {
    await renderList();
    expect(screen.getByTestId('active-now-conv-maya')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Search conversations'), 'maya');
    expect(screen.queryByTestId('active-now-conv-maya')).toBeNull();
  });
});

describe('conversation state', () => {
  it('sorts pinned first, then by most recent activity', () => {
    const sorted = sortConversations([
      { ...base, id: 'old', updatedAt: '2026-08-29T10:00:00' },
      { ...base, id: 'new', updatedAt: '2026-08-31T10:00:00' },
      { ...base, id: 'pinned', updatedAt: '2026-08-01T10:00:00', isPinned: true },
    ]);
    expect(sorted.map((conversation) => conversation.id)).toEqual(['pinned', 'new', 'old']);
  });

  it('filters by query and by built-in filter', () => {
    expect(filterConversations(CONVERSATIONS, { query: 'SAGAR' }).map((item) => item.id)).toEqual(['conv-sagar']);
    expect(filterConversations(CONVERSATIONS, { query: 'hold one' }).map((item) => item.id)).toEqual(['conv-bishal']);
    expect(filterConversations(CONVERSATIONS, { filter: 'orders' }).map((item) => item.id)).toEqual([
      'conv-sagar',
      'conv-kanti',
    ]);
    expect(countByFilter(CONVERSATIONS)).toEqual({ all: 7, unread: 3, orders: 2, requests: 1, archived: 1 });
    const withExtra = [
      ...CONVERSATIONS,
      { ...base, id: 'req-1', isRequest: true },
      { ...base, id: 'arch-1', isArchived: true },
    ];
    expect(filterConversations(withExtra, { filter: 'requests' })).toHaveLength(2);
    expect(filterConversations(withExtra, { filter: 'archived' })).toHaveLength(2);
    expect(countByFilter(withExtra)).toEqual({ all: 7, unread: 3, orders: 2, requests: 2, archived: 2 });
  });

  it('toggles read state both ways', () => {
    const unread = conversationsReducer([{ ...base, unreadCount: 4 }], { type: 'toggle-read', conversationId: 'c1' });
    expect(unread[0]).toMatchObject({ unreadCount: 0, markedUnread: false });

    const marked = conversationsReducer([base], { type: 'toggle-read', conversationId: 'c1' });
    expect(marked[0]?.markedUnread).toBe(true);
    expect(marked[0] && isUnread(marked[0])).toBe(true);
  });

  it('marks read on open without flagging an already-read conversation', () => {
    expect(conversationsReducer([base], { type: 'mark-read', conversationId: 'c1' })[0]).toBe(base);
  });

  it('pins, mutes and deletes', () => {
    const pinned = conversationsReducer([base], { type: 'toggle-pin', conversationId: 'c1' });
    expect(pinned[0]?.isPinned).toBe(true);
    const muted = conversationsReducer(pinned, { type: 'toggle-mute', conversationId: 'c1' });
    expect(muted[0]).toMatchObject({ isPinned: true, isMuted: true });
    expect(conversationsReducer(muted, { type: 'delete', conversationId: 'c1' })).toEqual([]);
    expect(conversationsReducer(muted, { type: 'delete', conversationId: 'missing' })).toHaveLength(1);
  });

  it('words the sheet toggles for the conversation’s current state', () => {
    const labels = (conversation: ConversationSummary) =>
      getConversationActions({ conversation, counterpart: 'Customer' }).map((action) => action.label);

    expect(labels(base)).toEqual([
      'Mark as Unread',
      'Pin to Top',
      'Mute Notifications',
      'Archive Chat',
      'View Customer Profile',
      'View Order History',
      'Report Customer',
      'Block Customer',
      'Delete Conversation',
    ]);
    expect(labels({ ...base, unreadCount: 1, isPinned: true, isMuted: true }).slice(0, 3)).toEqual([
      'Mark as Read',
      'Unpin',
      'Unmute',
    ]);
    expect(getConversationActions().map((action) => action.id)).toEqual([
      'view-profile',
      'view-order-history',
      'report',
      'block',
      'delete',
    ]);
  });

  it('formats chat-list times relative to now', () => {
    const now = new Date('2026-08-31T12:00:00');
    expect(formatConversationTime('2026-08-31T11:14:00', now)).toBe('11.14 am');
    expect(formatConversationTime('2026-08-31T00:05:00', now)).toBe('12.05 am');
    expect(formatConversationTime('2026-08-30T18:22:00', now)).toBe('Yesterday');
    expect(formatConversationTime('2026-08-27T15:10:00', now)).toBe('Aug 27');
    expect(formatConversationTime('2025-12-01T15:10:00', now)).toBe('Dec 1, 2025');
  });
});

describe('ActionSheet', () => {
  it('reports the selected item', async () => {
    const onSelect = jest.fn();
    await render(
      <ActionSheet visible items={[{ id: 'info', label: 'Info', icon: Info }]} onSelect={onSelect} onClose={jest.fn()} />,
    );

    await fireEvent.press(screen.getByTestId('action-sheet-info'));

    expect(onSelect).toHaveBeenCalledWith('info');
  });
});
