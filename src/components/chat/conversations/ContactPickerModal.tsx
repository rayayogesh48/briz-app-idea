import { Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Contact } from '../../../types/conversations';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';

export interface ContactPickerModalProps {
  visible: boolean;
  contacts: readonly Contact[];
  onSelectContact: (contact: Contact) => void;
  onClose: () => void;
}

export function ContactPickerModal({
  visible,
  contacts,
  onSelectContact,
  onClose,
}: ContactPickerModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [query, setQuery] = useState('');

  const filtered = contacts.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase()) ||
    (c.phone && c.phone.includes(query.trim())),
  );

  const handleSelect = (contact: Contact) => {
    triggerHaptic('selection');
    onSelectContact(contact);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ChatText variant="title">New Chat</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                Select a contact to message
              </ChatText>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close new chat modal">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.searchWrapper}>
            <Search size={18} color={colors.textSecondary} strokeWidth={2} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search contacts..."
              placeholderTextColor={colors.textSecondary}
              style={styles.searchInput}
            />
          </View>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {filtered.map((contact) => (
              <Pressable
                key={contact.id}
                onPress={() => handleSelect(contact)}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <MessageAvatar
                  name={contact.name}
                  uri={contact.avatarUri}
                  size={44}
                  online={contact.isOnline}
                />
                <View style={styles.rowInfo}>
                  <ChatText variant="titleSmall" numberOfLines={1}>
                    {contact.name}
                  </ChatText>
                  <ChatText variant="bodySmall" color="textSecondary" numberOfLines={1}>
                    {contact.status ?? contact.phone}
                  </ChatText>
                </View>
              </Pressable>
            ))}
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
      maxHeight: 360,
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
  });
