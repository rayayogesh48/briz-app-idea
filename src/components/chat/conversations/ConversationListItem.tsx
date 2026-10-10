import {
  Archive,
  ArchiveRestore,
  BellOff,
  FileText,
  Image as ImageIcon,
  Mail,
  MailOpen,
  Mic,
  Pin,
  PinOff,
  ShoppingBag,
  Trash2,
  Volume2,
  type LucideIcon,
} from 'lucide-react-native';
import { memo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../../theme/theme';
import type { ConversationPreviewKind, ConversationSummary } from '../../../types/conversations';
import { isUnread } from '../../../utils/conversations';
import { formatConversationTime } from '../../../utils/format';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { DELIVERY_STATUS_LABELS, DeliveryStatus } from '../primitives/DeliveryStatus';
import { MessageAvatar } from '../primitives/MessageAvatar';
import { SwipeActionsRow, type SwipeSide } from './SwipeActionsRow';

const PREVIEW_ICONS: Record<ConversationPreviewKind, LucideIcon | undefined> = {
  text: undefined,
  photo: ImageIcon,
  order: ShoppingBag,
  voice: Mic,
  file: FileText,
};

const AVATAR_SIZE = 48;
const ACTION_WIDTH = 64;
/** On web a drag ends with a click on the row; ignore presses this soon after a swipe settles. */
const PRESS_GUARD_MS = 250;
const MAX_BADGE_COUNT = 99;

type ConversationCallback = (conversation: ConversationSummary) => void;

export interface ConversationListItemProps {
  conversation: ConversationSummary;
  onPress?: ConversationCallback;
  /** Long press, e.g. to open the conversation's action sheet. */
  onLongPress?: ConversationCallback;
  /** Swipe right reveals "Read / Unread". */
  onToggleRead?: ConversationCallback;
  /** Swipe right reveals "Pin / Unpin". */
  onTogglePin?: ConversationCallback;
  /** Swipe left reveals "Mute / Unmute". */
  onToggleMute?: ConversationCallback;
  /** Swipe left reveals "Archive / Unarchive". */
  onToggleArchive?: ConversationCallback;
  /** Swipe left reveals "Delete". */
  onDelete?: ConversationCallback;
  /** Search term to highlight in participant name and preview text. */
  highlightQuery?: string;
  /** Which side's actions are revealed. Control it to keep one row open at a time. */
  swipeOpenSide?: SwipeSide | null;
  onSwipeOpenSideChange?: (conversation: ConversationSummary, side: SwipeSide | null) => void;
  /** Formats `updatedAt`. Defaults to a clock time today, "Yesterday", or a short date. */
  formatTime?: (iso: string) => string;
}

interface SwipeActionProps {
  label: string;
  icon: LucideIcon;
  tone: Tone;
  onPress: () => void;
  testID: string;
}

function SwipeAction({ label, icon: Icon, tone, onPress, testID }: SwipeActionProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, tone);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={({ pressed }) => [styles.action, { backgroundColor: container }, pressed && styles.actionPressed]}
    >
      <Icon size={20} color={foreground} strokeWidth={2} />
      <ChatText variant="labelSmall" numberOfLines={1} style={{ color: foreground }} allowFontScaling={false}>
        {label}
      </ChatText>
    </Pressable>
  );
}

function ConversationListItemComponent({
  conversation,
  onPress,
  onLongPress,
  onToggleRead,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
  onDelete,
  highlightQuery,
  swipeOpenSide = null,
  onSwipeOpenSideChange,
  formatTime = formatConversationTime,
}: ConversationListItemProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const swipeSettledAt = useRef(0);

  const { participant, preview, updatedAt, isOnline, isTyping, draft, isPinned, isMuted } = conversation;
  const unreadCount = conversation.unreadCount ?? 0;
  const unread = isUnread(conversation);
  const time = formatTime(updatedAt);
  const showsDraft = !isTyping && draft !== undefined && draft.length > 0;
  const showsOwnStatus = !isTyping && !showsDraft && preview.fromMe === true;
  const PreviewIcon = isTyping || showsDraft ? undefined : PREVIEW_ICONS[preview.kind];
  const previewText = isTyping ? 'Typing…' : showsDraft ? draft : preview.text;
  const emphasised = unread && !isTyping && !showsDraft;

  const close = () => onSwipeOpenSideChange?.(conversation, null);
  /** Quick actions apply immediately and close the row; delete stays open behind its confirmation. */
  const quick = (handler: ConversationCallback) => () => {
    triggerHaptic('selection');
    handler(conversation);
    close();
  };

  const spokenParts = [
    participant.name,
    isOnline ? 'online' : null,
    unreadCount > 0 ? `${unreadCount} unread ${unreadCount === 1 ? 'message' : 'messages'}` : unread ? 'unread' : null,
    isTyping
      ? 'typing'
      : showsDraft
        ? `draft: ${draft}`
        : `${showsOwnStatus ? 'You: ' : ''}${preview.text}${
            showsOwnStatus && preview.deliveryStatus ? `, ${DELIVERY_STATUS_LABELS[preview.deliveryStatus]}` : ''
          }`,
    time,
    isPinned ? 'pinned' : null,
    isMuted ? 'muted' : null,
  ];

  const accessibilityActions = [
    ...(onLongPress ? [{ name: 'longpress', label: 'More options' }] : []),
    ...(onToggleRead ? [{ name: 'toggle-read', label: unread ? 'Mark as read' : 'Mark as unread' }] : []),
    ...(onTogglePin ? [{ name: 'toggle-pin', label: isPinned ? 'Unpin' : 'Pin' }] : []),
    ...(onToggleMute ? [{ name: 'toggle-mute', label: isMuted ? 'Unmute' : 'Mute' }] : []),
    ...(onToggleArchive ? [{ name: 'toggle-archive', label: conversation.isArchived ? 'Unarchive' : 'Archive' }] : []),
    ...(onDelete ? [{ name: 'delete', label: 'Delete conversation' }] : []),
  ];
  const accessibilityHandlers: Record<string, ConversationCallback | undefined> = {
    longpress: onLongPress,
    'toggle-read': onToggleRead,
    'toggle-pin': onTogglePin,
    'toggle-mute': onToggleMute,
    'toggle-archive': onToggleArchive,
    delete: onDelete,
  };

  const renderHighlighted = (text: string) => {
    const needle = highlightQuery?.trim().toLowerCase();
    if (!needle) return text;
    const lower = text.toLowerCase();
    const index = lower.indexOf(needle);
    if (index === -1) return text;

    const before = text.slice(0, index);
    const matched = text.slice(index, index + needle.length);
    const after = text.slice(index + needle.length);

    return (
      <>
        {before}
        <ChatText style={{ backgroundColor: colors.accentPrimaryContainer, color: colors.accentPrimary, fontWeight: '700' }}>
          {matched}
        </ChatText>
        {after}
      </>
    );
  };

  const row = (
    <Pressable
      onPress={() => {
        if (Date.now() - swipeSettledAt.current < PRESS_GUARD_MS) return;
        // A tap on an open row closes it instead of opening the conversation.
        if (swipeOpenSide !== null) return close();
        onPress?.(conversation);
      }}
      onLongPress={
        onLongPress
          ? () => {
              triggerHaptic('impact');
              onLongPress(conversation);
            }
          : undefined
      }
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={spokenParts.filter(Boolean).join(', ')}
      accessibilityHint={onLongPress ? 'Double tap and hold for more options' : undefined}
      // Swipe and long press aren't reachable with a screen reader, so offer them as actions.
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={({ nativeEvent }) => accessibilityHandlers[nativeEvent.actionName]?.(conversation)}
      testID={`conversation-${conversation.id}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceContainer }]}
    >
      <MessageAvatar
        name={participant.name}
        uri={participant.avatarUri}
        size={AVATAR_SIZE}
        online={isOnline}
        ringColor={colors.surfaceDim}
      />

      <View style={styles.body}>
        <View style={styles.text}>
          <View style={styles.nameRow}>
            <ChatText variant="title" numberOfLines={1} style={styles.name}>
              {renderHighlighted(participant.name)}
            </ChatText>
            {isPinned ? <Pin size={14} color={colors.textSecondary} strokeWidth={2} /> : null}
          </View>

          <View style={styles.preview}>
            {showsOwnStatus && preview.deliveryStatus ? <DeliveryStatus status={preview.deliveryStatus} size={16} /> : null}
            {PreviewIcon ? <PreviewIcon size={16} color={colors.textSecondary} strokeWidth={2} /> : null}
            <ChatText
              variant={emphasised ? 'titleSmall' : 'bodySmall'}
              color={isTyping ? 'accentPrimary' : emphasised ? 'textPrimary' : 'textSecondary'}
              numberOfLines={1}
              style={styles.previewText}
            >
              {showsDraft ? (
                <ChatText variant="bodySmall" color="accentDanger">
                  Draft:{' '}
                </ChatText>
              ) : null}
              {showsOwnStatus ? 'You: ' : null}
              {renderHighlighted(previewText)}
            </ChatText>
            <View style={styles.dot} />
            <ChatText
              variant="bodySmall"
              color={unread ? 'accentPrimary' : 'textSecondary'}
              numberOfLines={1}
              style={styles.time}
            >
              {time}
            </ChatText>
          </View>
        </View>

        {isMuted || unread ? (
          <View style={styles.trailing}>
            {isMuted ? <BellOff size={16} color={colors.textSecondary} strokeWidth={2} /> : null}
            {unread ? (
              <View
                style={[
                  styles.badge,
                  unreadCount === 0 && styles.badgeDot,
                  // Muted chats still show what's unread, without the accent that asks for attention.
                  { backgroundColor: isMuted ? colors.textSecondary : colors.accentPrimary },
                ]}
              >
                {unreadCount > 0 ? (
                  <ChatText variant="labelSmall" color="textOnAccent" allowFontScaling={false}>
                    {unreadCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unreadCount}
                  </ChatText>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );

  const id = conversation.id;
  const leadingActions = [
    onToggleRead ? (
      <SwipeAction
        key="read"
        label={unread ? 'Read' : 'Unread'}
        icon={unread ? MailOpen : Mail}
        tone="primary"
        onPress={quick(onToggleRead)}
        testID={`conversation-read-${id}`}
      />
    ) : null,
    onTogglePin ? (
      <SwipeAction
        key="pin"
        label={isPinned ? 'Unpin' : 'Pin'}
        icon={isPinned ? PinOff : Pin}
        tone="warning"
        onPress={quick(onTogglePin)}
        testID={`conversation-pin-${id}`}
      />
    ) : null,
  ].filter(Boolean);
  const trailingActions = [
    onToggleArchive ? (
      <SwipeAction
        key="archive"
        label={conversation.isArchived ? 'Unarchive' : 'Archive'}
        icon={conversation.isArchived ? ArchiveRestore : Archive}
        tone="neutral"
        onPress={quick(onToggleArchive)}
        testID={`conversation-archive-${id}`}
      />
    ) : null,
    onToggleMute ? (
      <SwipeAction
        key="mute"
        label={isMuted ? 'Unmute' : 'Mute'}
        icon={isMuted ? Volume2 : BellOff}
        tone="neutral"
        onPress={quick(onToggleMute)}
        testID={`conversation-mute-${id}`}
      />
    ) : null,
    onDelete ? (
      <SwipeAction
        key="delete"
        label="Delete"
        icon={Trash2}
        tone="danger"
        onPress={() => onDelete(conversation)}
        testID={`conversation-delete-${id}`}
      />
    ) : null,
  ].filter(Boolean);

  if (leadingActions.length === 0 && trailingActions.length === 0) return row;

  return (
    <SwipeActionsRow
      openSide={swipeOpenSide}
      onOpenSideChange={(side) => {
        swipeSettledAt.current = Date.now();
        onSwipeOpenSideChange?.(conversation, side);
      }}
      leading={leadingActions.length > 0 ? leadingActions : undefined}
      leadingWidth={leadingActions.length * ACTION_WIDTH}
      trailing={trailingActions.length > 0 ? trailingActions : undefined}
      trailingWidth={trailingActions.length * ACTION_WIDTH}
    >
      {row}
    </SwipeActionsRow>
  );
}

/**
 * One conversation in the chat list: avatar with presence, name, latest
 * activity (or typing / draft), time, and unread, pinned and muted markers.
 * Swipe right for read and pin, swipe left for mute and delete.
 */
export const ConversationListItem = memo(ConversationListItemComponent);

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.lg,
      paddingStart: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
      // Opaque, so the row covers the swipe actions while it is closed.
      backgroundColor: theme.colors.surfaceDim,
    },
    body: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingEnd: theme.spacing.xl,
      paddingBottom: theme.spacing.lg,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    text: { flex: 1, gap: theme.spacing.xs },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    name: { flexShrink: 1 },
    preview: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    previewText: { flexShrink: 1 },
    // The time never truncates; the preview text gives way instead.
    time: { flexShrink: 0 },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      marginHorizontal: theme.spacing.xs,
      flexShrink: 0,
      backgroundColor: theme.colors.outline,
    },
    trailing: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
    badge: {
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      paddingHorizontal: theme.spacing.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeDot: { minWidth: 10, width: 10, height: 10, borderRadius: 5, paddingHorizontal: 0 },
    action: {
      width: ACTION_WIDTH,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
    },
    actionPressed: { opacity: 0.6 },
  });
