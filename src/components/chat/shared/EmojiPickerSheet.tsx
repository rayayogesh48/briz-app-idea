import { Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';

export interface EmojiCategory {
  id: string;
  name: string;
  emojis: readonly string[];
}

export const EMOJI_CATEGORIES: readonly EmojiCategory[] = [
  {
    id: 'smileys',
    name: 'Smileys',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '🥹', '😅', '😂', '🤣', '😊',
      '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😋', '😛',
      '😜', '🤪', '🧐', '🤓', '😎', '🥳', '🤩', '😏', '😒', '😞',
      '😔', '😟', '😕', '🙁', '🥺', '😢', '😭', '😤', '😠', '😡',
    ],
  },
  {
    id: 'gestures',
    name: 'Gestures',
    emojis: [
      '👍', '👎', '👏', '🙌', '👐', '🤝', '🙏', '✌️', '🤞', '🤟',
      '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👋', '🤚', '✋',
      '✍️', '🤳', '💪', '👌', '🤌', '🤏', '🙋‍♂️', '🙋‍♀️', '🤷‍♂️', '🤷‍♀️',
    ],
  },
  {
    id: 'hearts',
    name: 'Hearts',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔',
      '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '💌',
    ],
  },
  {
    id: 'commerce',
    name: 'Commerce',
    emojis: [
      '🛍️', '🛒', '🎁', '📦', '🏷️', '💳', '💵', '💰', '🧾', '📱',
      '💻', '⌚', '🛵', '🚗', '🚲', '🏠', '🏬', '📍', '🎯', '⭐️',
      '🌟', '✨', '🔥', '💯', '✅', '❌', '⚡️', '🎉', '🎊', '🎈',
    ],
  },
];

export interface EmojiPickerSheetProps {
  visible: boolean;
  onSelectEmoji: (emoji: string) => void;
  onClose: () => void;
}

export function EmojiPickerSheet({ visible, onSelectEmoji, onClose }: EmojiPickerSheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [activeTab, setActiveTab] = useState('smileys');
  const [search, setSearch] = useState('');

  const currentCategory = EMOJI_CATEGORIES.find((cat) => cat.id === activeTab) ?? EMOJI_CATEGORIES[0];

  const emojisToDisplay = search.trim()
    ? EMOJI_CATEGORIES.flatMap((cat) => cat.emojis)
    : currentCategory?.emojis ?? [];

  const handlePick = (emoji: string) => {
    triggerHaptic('selection');
    onSelectEmoji(emoji);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ChatText variant="title">Emojis</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Pick a reaction or insert emoji
              </ChatText>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close emoji picker">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.searchWrapper}>
            <Search size={18} color={colors.textSecondary} strokeWidth={2} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search emoji..."
              placeholderTextColor={colors.textSecondary}
              style={styles.searchInput}
            />
          </View>

          {!search.trim() ? (
            <View style={styles.tabsRow}>
              {EMOJI_CATEGORIES.map((cat) => {
                const active = cat.id === activeTab;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => {
                      triggerHaptic('selection');
                      setActiveTab(cat.id);
                    }}
                    style={[styles.tabChip, active && styles.tabChipActive]}
                  >
                    <ChatText
                      variant="labelMedium"
                      color={active ? 'accentPrimary' : 'textSecondary'}
                    >
                      {cat.name}
                    </ChatText>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <ScrollView style={styles.emojiGrid} contentContainerStyle={styles.gridContent}>
            <View style={styles.gridRow}>
              {emojisToDisplay.map((emoji, index) => (
                <Pressable
                  key={`${emoji}-${index}`}
                  onPress={() => handlePick(emoji)}
                  style={({ pressed }) => [styles.emojiCell, pressed && styles.emojiCellPressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`Emoji ${emoji}`}
                >
                  <ChatText style={styles.emojiText}>{emoji}</ChatText>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    scrim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.colors.scrim,
    },
    sheet: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      maxHeight: '65%',
      paddingTop: theme.spacing.xl,
      boxShadow: theme.shadows.lg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.md,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    headerText: {
      gap: theme.spacing.xxs,
    },
    searchWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: theme.spacing.xl,
      marginTop: theme.spacing.md,
      backgroundColor: theme.colors.surfaceContainer,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      height: 38,
      gap: theme.spacing.xs,
    },
    searchInput: {
      flex: 1,
      color: theme.colors.textPrimary,
      ...theme.typography.bodySmall,
    },
    tabsRow: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
      gap: theme.spacing.xs,
    },
    tabChip: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    tabChipActive: {
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    emojiGrid: {
      maxHeight: 280,
      marginTop: theme.spacing.md,
    },
    gridContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxxl,
    },
    gridRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-start',
    },
    emojiCell: {
      width: '12.5%',
      aspectRatio: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.md,
    },
    emojiCellPressed: {
      backgroundColor: theme.colors.surfaceContainer,
      transform: [{ scale: 1.2 }],
    },
    emojiText: {
      fontSize: 26,
      lineHeight: 32,
    },
  });
