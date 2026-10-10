import { CheckSquare, Copy, CornerUpLeft, Flag, Forward, Info, Pencil, Pin, Plus, SmilePlus, Trash2, type LucideIcon } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { MessageMenuActionId } from '../../../types/actions';
import type { MessageDirection } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { computePopoverLayout, type AnchorRect } from '../../../utils/popoverLayout';
import { ChatText } from '../primitives/ChatText';

export const DEFAULT_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

interface MenuActionMeta {
  label: string;
  icon: LucideIcon;
  destructive?: boolean;
}

const MENU_ACTIONS: Record<MessageMenuActionId, MenuActionMeta> = {
  reply: { label: 'Reply', icon: CornerUpLeft },
  forward: { label: 'Forward', icon: Forward },
  copy: { label: 'Copy', icon: Copy },
  pin: { label: 'Pin', icon: Pin },
  react: { label: 'Add reaction', icon: SmilePlus },
  edit: { label: 'Edit', icon: Pencil },
  info: { label: 'Message info', icon: Info },
  select: { label: 'Select messages', icon: CheckSquare },
  report: { label: 'Report', icon: Flag, destructive: true },
  delete: { label: 'Delete', icon: Trash2, destructive: true },
};

export interface MessageActionsProps {
  visible: boolean;
  /** Menu entries, in display order. Omit `edit` where editing isn't permitted. */
  actions: readonly MessageMenuActionId[];
  /**
   * Window rectangle of the pressed bubble (from the `long-press` action).
   * The popover is centred on screen when omitted.
   */
  anchor?: AnchorRect;
  /** Side the bubble sits on; the popover aligns to the same edge. */
  direction?: MessageDirection;
  /** Copy of the bubble drawn above the backdrop so the message stays in focus. */
  preview?: ReactNode;
  /** Quick-reaction emoji row. Pass an empty array to hide it. */
  reactionEmojis?: readonly string[];
  /** Emoji the current user has already reacted with. */
  selectedEmojis?: readonly string[];
  /** Safe-area insets the popover must stay clear of. */
  insets?: { top: number; bottom: number };
  onSelectAction: (action: MessageMenuActionId) => void;
  onSelectReaction?: (emoji: string) => void;
  onOpenFullEmojiPicker?: () => void;
  onClose: () => void;
}

const REACTION_BAR_HEIGHT = 52;
const MENU_ITEM_HEIGHT = 46;
const MENU_WIDTH = 232;
const EDGE_MARGIN = 12;
const ENTER_MS = 160;

/**
 * Long-press message menu, presented as a popover anchored to the bubble:
 * quick reactions above it, actions below it, the rest of the chat dimmed.
 */
export function MessageActions({
  visible,
  actions,
  anchor,
  direction = 'incoming',
  preview,
  reactionEmojis = DEFAULT_REACTION_EMOJIS,
  selectedEmojis = [],
  insets,
  onSelectAction,
  onSelectReaction,
  onOpenFullEmojiPicker,
  onClose,
}: MessageActionsProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const window = useWindowDimensions();

  // Fade and grow in from the bubble. Reanimated skips this under reduced motion.
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(visible ? withTiming(1, { duration: ENTER_MS }) : 0);
  }, [visible, progress]);
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const floatingStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.92 + progress.value * 0.08 }],
  }));

  const hasReactions = onSelectReaction !== undefined && reactionEmojis.length > 0;
  const menuHeight = actions.length * MENU_ITEM_HEIGHT;
  const isOutgoing = direction === 'outgoing';

  // Without an anchor, stack the bar and the list around the screen centre.
  const resolvedAnchor: AnchorRect = anchor ?? {
    x: (window.width - MENU_WIDTH) / 2,
    y: (window.height - menuHeight) / 2,
    width: MENU_WIDTH,
    height: 0,
  };
  const layout = computePopoverLayout({
    anchor: resolvedAnchor,
    window,
    insets,
    aboveHeight: hasReactions ? REACTION_BAR_HEIGHT : 0,
    belowHeight: menuHeight,
    gap: anchor ? 8 : 4,
    margin: EDGE_MARGIN,
  });

  // Align to the bubble's own edge, kept inside the screen margins.
  const sideStyle = isOutgoing
    ? { right: Math.max(EDGE_MARGIN, window.width - (resolvedAnchor.x + resolvedAnchor.width)) }
    : { left: Math.max(EDGE_MARGIN, resolvedAnchor.x) };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, backdropStyle]} />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close message actions"
        />

        {anchor && preview ? (
          <View
            pointerEvents="none"
            style={[
              styles.preview,
              { top: layout.previewTop, left: anchor.x, width: anchor.width, height: layout.previewHeight },
            ]}
          >
            {preview}
          </View>
        ) : null}

        {hasReactions ? (
          <Animated.View style={[styles.reactions, { top: layout.aboveTop }, sideStyle, floatingStyle]}>
            {reactionEmojis.map((emoji) => {
              const selected = selectedEmojis.includes(emoji);
              return (
                <Pressable
                  key={emoji}
                  onPress={() => {
                    triggerHaptic('selection');
                    onSelectReaction(emoji);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`React with ${emoji}`}
                  testID={`message-reaction-${emoji}`}
                  style={({ pressed }) => [
                    styles.reaction,
                    selected && { backgroundColor: colors.accentPrimaryContainer },
                    pressed && styles.reactionPressed,
                  ]}
                >
                  <ChatText style={styles.reactionEmoji} allowFontScaling={false}>
                    {emoji}
                  </ChatText>
                </Pressable>
              );
            })}
            {onOpenFullEmojiPicker ? (
              <Pressable
                onPress={() => {
                  triggerHaptic('selection');
                  onOpenFullEmojiPicker();
                }}
                accessibilityRole="button"
                accessibilityLabel="More reactions"
                testID="message-reaction-more"
                style={({ pressed }) => [styles.reaction, pressed && styles.reactionPressed]}
              >
                <Plus size={20} color={colors.textSecondary} strokeWidth={2} />
              </Pressable>
            ) : null}
          </Animated.View>
        ) : null}

        <Animated.View
          style={[styles.menu, { top: layout.belowTop }, sideStyle, floatingStyle]}
          accessibilityRole="menu"
          accessibilityViewIsModal
        >
          {actions.map((id, index) => {
            const { label, icon: Icon, destructive } = MENU_ACTIONS[id];
            const color = destructive ? colors.accentDanger : colors.textPrimary;
            return (
              <Pressable
                key={id}
                onPress={() => onSelectAction(id)}
                accessibilityRole="menuitem"
                accessibilityLabel={label}
                testID={`message-action-${id}`}
                style={({ pressed }) => [
                  styles.item,
                  index > 0 && styles.itemDivider,
                  pressed && { backgroundColor: colors.surfaceContainer },
                ]}
              >
                <ChatText variant="bodySmall" style={[styles.itemLabel, { color }]}>
                  {label}
                </ChatText>
                <Icon size={18} color={color} strokeWidth={2} />
              </Pressable>
            );
          })}
        </Animated.View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1 },
    preview: { position: 'absolute', overflow: 'hidden', borderRadius: theme.radius.bubble },
    reactions: {
      position: 'absolute',
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xxs,
      height: REACTION_BAR_HEIGHT,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: REACTION_BAR_HEIGHT / 2,
      backgroundColor: theme.colors.surface,
      boxShadow: theme.shadows.lg,
    },
    reaction: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    reactionPressed: { transform: [{ scale: 1.25 }] },
    reactionEmoji: { fontSize: 26, lineHeight: 32 },
    menu: {
      position: 'absolute',
      width: MENU_WIDTH,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
      boxShadow: theme.shadows.lg,
    },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      height: MENU_ITEM_HEIGHT,
      paddingHorizontal: theme.spacing.xl,
    },
    itemDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.outline },
    itemLabel: { flex: 1 },
  });
