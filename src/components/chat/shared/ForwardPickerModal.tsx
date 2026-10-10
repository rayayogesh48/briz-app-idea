import { Check, Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ConversationSummary } from '../../../types/conversations';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';
import { MessageActionButton } from '../primitives/MessageActionButton';

export interface ForwardPickerModalProps {
  visible: boolean;
  conversations: readonly ConversationSummary[];
  messageCount?: number;
  onForward: (targetConversationIds: string[]) => void;
  onClose: () => void;
}

export function ForwardPickerModal({
  visible,
  conversations,
  messageCount = 1,
  onForward,
  onClose,
}: ForwardPickerModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = conversations.filter((c) =>
    c.participant.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const toggleSelect = (id: string) => {
    triggerHaptic('selection');
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleForward = () => {
    if (selectedIds.length === 0) return;
    triggerHaptic('success');
    onForward(selectedIds);
    setSelectedIds([]);
    onClose();
  };

  const forwardLabel =
    selectedIds.length === 0
      ? 'Select a chat'
      : `Forward to ${selectedIds.length} ${selectedIds.length === 1 ? 'chat' : 'chats'}`;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ChatText variant="title">Forward Message</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Select chats to forward {messageCount} {messageCount === 1 ? 'message' : 'messages'}
              </ChatText>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close forward picker">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.searchWrapper}>
            <Search size={18} color={colors.textSecondary} strokeWidth={2} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search conversations..."
              placeholderTextColor={colors.textSecondary}
              style={styles.searchInput}
            />
          </View>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {filtered.map((item) => {
              const selected = selectedIds.includes(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => toggleSelect(item.id)}
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                >
                  <MessageAvatar name={item.participant.name} uri={item.participant.avatarUri} size={42} />
                  <View style={styles.rowInfo}>
                    <ChatText variant="titleSmall" numberOfLines={1}>
                      {item.participant.name}
                    </ChatText>
                    <ChatText variant="bodySmall" color="textSecondary" numberOfLines={1}>
                      {item.preview.text}
                    </ChatText>
                  </View>

                  <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                    {selected ? <Check size={14} color={colors.textOnAccent} strokeWidth={3} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.footer}>
            <MessageActionButton
              label={forwardLabel}
              variant="primary"
              disabled={selectedIds.length === 0}
              onPress={handleForward}
            />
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
      maxHeight: '80%',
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
      height: 40,
      gap: theme.spacing.xs,
    },
    searchInput: {
      flex: 1,
      color: theme.colors.textPrimary,
      ...theme.typography.bodySmall,
    },
    list: {
      maxHeight: 320,
    },
    listContent: {
      paddingVertical: theme.spacing.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.md,
    },
    rowPressed: {
      backgroundColor: theme.colors.surfaceContainer,
    },
    rowInfo: {
      flex: 1,
      gap: 2,
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: theme.colors.outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxSelected: {
      backgroundColor: theme.colors.accentPrimary,
      borderColor: theme.colors.accentPrimary,
    },
    footer: {
      padding: theme.spacing.xl,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
    },
  });

