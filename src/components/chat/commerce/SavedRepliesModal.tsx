import { MessageSquare, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';

export interface SavedReplyCategory {
  id: string;
  name: string;
  replies: string[];
}

export const DEFAULT_SAVED_REPLY_CATEGORIES: SavedReplyCategory[] = [
  {
    id: 'stock',
    name: 'Stock',
    replies: [
      'Yes, in stock and ready for you.',
      'We have limited stock remaining (2 left).',
      'Out of stock currently, arriving next week.',
    ],
  },
  {
    id: 'pickup',
    name: 'Pickup',
    replies: [
      'Your order is packed and ready for pickup!',
      'Store hours today: 10:00 AM – 7:30 PM.',
      'Please show your order number at the counter.',
    ],
  },
  {
    id: 'payment',
    name: 'Payment',
    replies: [
      'We accept Cash on pickup, eSewa, and Khalti.',
      'Payment verified, thank you!',
      'Receipt has been generated and attached.',
    ],
  },
];

export interface SavedRepliesModalProps {
  visible: boolean;
  categories?: SavedReplyCategory[];
  onSelect: (replyText: string) => void;
  onClose: () => void;
}

export function SavedRepliesModal({
  visible,
  categories = DEFAULT_SAVED_REPLY_CATEGORIES,
  onSelect,
  onClose,
}: SavedRepliesModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [activeCategory, setActiveCategory] = useState(categories[0]?.id ?? 'stock');
  const [customReply, setCustomReply] = useState('');
  const [localCategories, setLocalCategories] = useState<SavedReplyCategory[]>(categories);

  const selectedCat = localCategories.find((cat) => cat.id === activeCategory) ?? localCategories[0];

  const handleSelect = (reply: string) => {
    triggerHaptic('selection');
    onSelect(reply);
    onClose();
  };

  const handleAddCustom = () => {
    const text = customReply.trim();
    if (!text) return;
    triggerHaptic('success');
    setLocalCategories((prev) =>
      prev.map((cat) =>
        cat.id === activeCategory ? { ...cat, replies: [text, ...cat.replies] } : cat,
      ),
    );
    setCustomReply('');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ChatText variant="title">Saved Replies</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Quick canned responses for customers
              </ChatText>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close saved replies">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.categoryTabs}>
            {localCategories.map((cat) => {
              const active = cat.id === activeCategory;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    triggerHaptic('selection');
                    setActiveCategory(cat.id);
                  }}
                  style={[styles.categoryTab, active && styles.categoryTabActive]}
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

          <ScrollView style={styles.repliesList} contentContainerStyle={styles.repliesContent}>
            {selectedCat?.replies.map((reply, index) => (
              <Pressable
                key={`${selectedCat.id}-${index}`}
                onPress={() => handleSelect(reply)}
                style={({ pressed }) => [styles.replyItem, pressed && styles.replyItemPressed]}
              >
                <MessageSquare size={16} color={colors.accentPrimary} strokeWidth={2} style={styles.replyIcon} />
                <ChatText variant="bodySmall" style={styles.replyText}>
                  {reply}
                </ChatText>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.addSection}>
            <TextInput
              value={customReply}
              onChangeText={setCustomReply}
              placeholder={`Add new ${selectedCat?.name.toLowerCase()} reply...`}
              placeholderTextColor={colors.textSecondary}
              style={styles.addInput}
            />
            <Pressable
              onPress={handleAddCustom}
              disabled={!customReply.trim()}
              style={[styles.addButton, !customReply.trim() && styles.addButtonDisabled]}
            >
              <Plus size={18} color={colors.textOnAccent} strokeWidth={2.5} />
            </Pressable>
          </View>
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
      maxHeight: '75%',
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
    categoryTabs: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
      gap: theme.spacing.xs,
    },
    categoryTab: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    categoryTabActive: {
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    repliesList: {
      maxHeight: 280,
    },
    repliesContent: {
      padding: theme.spacing.xl,
      gap: theme.spacing.sm,
    },
    replyItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: theme.spacing.md,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
      gap: theme.spacing.md,
    },
    replyItemPressed: {
      opacity: 0.8,
    },
    replyIcon: {
      marginTop: 2,
    },
    replyText: {
      flex: 1,
    },
    addSection: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: theme.spacing.xl,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
      gap: theme.spacing.sm,
    },
    addInput: {
      flex: 1,
      height: 40,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
      color: theme.colors.textPrimary,
      ...theme.typography.bodySmall,
    },
    addButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentPrimary,
    },
    addButtonDisabled: {
      opacity: 0.4,
    },
  });
