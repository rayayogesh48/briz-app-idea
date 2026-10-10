import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet, View, type ListRenderItem } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ConversationFilterId, ConversationSummary } from '../../../types/conversations';
import { countByFilter, filterConversations, sortConversations } from '../../../utils/conversations';
import { ChatText } from '../primitives/ChatText';
import { ActiveNowStrip } from './ActiveNowStrip';
import { ConversationFilterChips, type FilterChipOption } from './ConversationFilterChips';
import { ConversationListItem } from './ConversationListItem';
import { ConversationListSkeleton } from './ConversationListSkeleton';
import { ConversationSearchBar } from './ConversationSearchBar';
import type { SwipeSide } from './SwipeActionsRow';

type ConversationCallback = (conversation: ConversationSummary) => void;

export interface ConversationListProps {
  conversations: readonly ConversationSummary[];
  /** Shows placeholder rows instead of the list (first load). */
  loading?: boolean;
  /** Enables pull-to-refresh. */
  onRefresh?: () => void;
  refreshing?: boolean;

  onOpen?: ConversationCallback;
  /** Long press on a row, e.g. to open the action sheet. */
  onLongPress?: ConversationCallback;
  /** Each of these enables the matching swipe action. */
  onToggleRead?: ConversationCallback;
  onTogglePin?: ConversationCallback;
  onToggleMute?: ConversationCallback;
  onToggleArchive?: ConversationCallback;
  onDelete?: ConversationCallback;

  showSearch?: boolean;
  showFilters?: boolean;
  /** Row of online people above the list. Hidden while searching or filtering. */
  showActiveNow?: boolean;
  formatTime?: (iso: string) => string;
  /** Extra space under the last row, e.g. the bottom safe-area inset. */
  bottomInset?: number;
  /** Shown when there are no conversations at all. */
  emptyTitle?: string;
  emptyMessage?: string;
}

const keyExtractor = (conversation: ConversationSummary) => conversation.id;

interface SwipeState {
  id: string;
  side: SwipeSide;
}

/**
 * The chat list: search, filters, an "active now" row and conversation rows
 * with swipe actions. It owns the view state (query, filter, which row is
 * swiped open) and sorts pinned conversations first; the conversations
 * themselves and every change to them stay with the caller.
 */
export function ConversationList({
  conversations,
  loading = false,
  onRefresh,
  refreshing = false,
  onOpen,
  onLongPress,
  onToggleRead,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
  onDelete,
  showSearch = true,
  showFilters = true,
  showActiveNow = true,
  formatTime,
  bottomInset = 0,
  emptyTitle = 'No conversations yet',
  emptyMessage = 'New chats will appear here.',
}: ConversationListProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ConversationFilterId>('all');
  const [swipe, setSwipe] = useState<SwipeState>();

  const sorted = useMemo(() => sortConversations(conversations), [conversations]);
  const visible = useMemo(() => filterConversations(sorted, { query, filter }), [sorted, query, filter]);
  const online = useMemo(() => sorted.filter((conversation) => conversation.isOnline), [sorted]);

  const filterOptions = useMemo<FilterChipOption<ConversationFilterId>[]>(() => {
    const counts = countByFilter(conversations);
    const options: FilterChipOption<ConversationFilterId>[] = [
      { id: 'all', label: 'All' },
      { id: 'unread', label: 'Unread', count: counts.unread },
      { id: 'orders', label: 'Orders', count: counts.orders },
    ];
    if (counts.requests > 0 || filter === 'requests') {
      options.push({ id: 'requests', label: 'Requests', count: counts.requests });
    }
    if (counts.archived > 0 || filter === 'archived') {
      options.push({ id: 'archived', label: 'Archived', count: counts.archived });
    }
    return options;
  }, [conversations, filter]);

  const handleSwipeChange = useCallback((conversation: ConversationSummary, side: SwipeSide | null) => {
    setSwipe((current) => {
      // Opening a row closes whichever was open; a settle to closed only clears its own row.
      if (side) return { id: conversation.id, side };
      return current?.id === conversation.id ? undefined : current;
    });
  }, []);

  const renderItem = useCallback<ListRenderItem<ConversationSummary>>(
    ({ item }) => (
      <ConversationListItem
        conversation={item}
        formatTime={formatTime}
        highlightQuery={query}
        swipeOpenSide={swipe?.id === item.id ? swipe.side : null}
        onSwipeOpenSideChange={handleSwipeChange}
        onPress={onOpen}
        onLongPress={onLongPress}
        onToggleRead={onToggleRead}
        onTogglePin={onTogglePin}
        onToggleMute={onToggleMute}
        onToggleArchive={onToggleArchive}
        onDelete={onDelete}
      />
    ),
    [formatTime, handleSwipeChange, onDelete, onLongPress, onOpen, onToggleArchive, onToggleMute, onTogglePin, onToggleRead, query, swipe],
  );

  const isNarrowed = query.trim().length > 0 || filter !== 'all';

  const header: ReactElement = (
    <View style={styles.header}>
      {showSearch ? (
        <View style={styles.inset}>
          <ConversationSearchBar value={query} onChangeText={setQuery} />
        </View>
      ) : null}
      {showFilters ? (
        <ConversationFilterChips options={filterOptions} selectedId={filter} onSelect={setFilter} />
      ) : null}
      {showActiveNow && !isNarrowed && !loading ? <ActiveNowStrip conversations={online} onPress={onOpen} /> : null}
    </View>
  );

  const renderEmpty = () => {
    if (loading) return <ConversationListSkeleton />;
    const [title, message] = query.trim()
      ? ['No conversations found', `Nothing matches "${query.trim()}".`]
      : filter === 'unread'
        ? ["You're all caught up", 'No unread conversations.']
        : filter === 'orders'
          ? ['No order conversations', 'Chats about orders will appear here.']
          : filter === 'requests'
            ? ['No message requests', 'Message requests will appear here.']
            : filter === 'archived'
              ? ['No archived chats', 'Archived conversations will appear here.']
              : [emptyTitle, emptyMessage];
    return (
      <View style={styles.empty}>
        <ChatText variant="titleSmall">{title}</ChatText>
        <ChatText variant="bodySmall" color="textSecondary" style={styles.emptyText}>
          {message}
        </ChatText>
      </View>
    );
  };

  return (
    <FlatList
      data={loading ? [] : visible}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={renderEmpty}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onScrollBeginDrag={() => setSwipe(undefined)}
      contentContainerStyle={{ paddingBottom: bottomInset + 24 }}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textSecondary} />
        ) : undefined
      }
    />
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: { gap: theme.spacing.lg, paddingTop: theme.spacing.xl, paddingBottom: theme.spacing.xs },
    inset: { paddingHorizontal: theme.spacing.xl },
    empty: { alignItems: 'center', gap: theme.spacing.xs, padding: theme.spacing.xxxl },
    emptyText: { textAlign: 'center' },
  });
