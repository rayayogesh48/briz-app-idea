import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Participant, Reaction } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';

export interface Reactor {
  participant: Participant;
  emoji: string;
  reactedAt?: string;
}

export interface ReactionsDetailSheetProps {
  visible: boolean;
  reactions: readonly Reaction[];
  reactors?: readonly Reactor[];
  onClose: () => void;
}

export function ReactionsDetailSheet({
  visible,
  reactions,
  reactors = [],
  onClose,
}: ReactionsDetailSheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [activeTab, setActiveTab] = useState<string>('all');

  const totalCount = reactions.reduce((sum, r) => sum + r.count, 0);

  const filteredReactors = activeTab === 'all'
    ? reactors
    : reactors.filter((r) => r.emoji === activeTab);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <ChatText variant="title">Reactions</ChatText>
              <ChatText variant="bodySmall" color="textSecondary">
                {totalCount} {totalCount === 1 ? 'reaction' : 'reactions'}
              </ChatText>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close reactions">
              <X size={20} color={colors.textPrimary} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.tabsRow}>
            <Pressable
              onPress={() => {
                triggerHaptic('selection');
                setActiveTab('all');
              }}
              style={[styles.tabChip, activeTab === 'all' && styles.tabChipActive]}
            >
              <ChatText variant="labelMedium" color={activeTab === 'all' ? 'accentPrimary' : 'textSecondary'}>
                All {totalCount}
              </ChatText>
            </Pressable>

            {reactions.map((reaction) => {
              const active = activeTab === reaction.emoji;
              return (
                <Pressable
                  key={reaction.emoji}
                  onPress={() => {
                    triggerHaptic('selection');
                    setActiveTab(reaction.emoji);
                  }}
                  style={[styles.tabChip, active && styles.tabChipActive]}
                >
                  <ChatText style={styles.tabEmoji}>{reaction.emoji}</ChatText>
                  <ChatText
                    variant="labelMedium"
                    color={active ? 'accentPrimary' : 'textSecondary'}
                  >
                    {reaction.count}
                  </ChatText>
                </Pressable>
              );
            })}
          </View>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {filteredReactors.length > 0 ? (
              filteredReactors.map((reactor, index) => (
                <View key={`${reactor.participant.id}-${index}`} style={styles.reactorRow}>
                  <MessageAvatar
                    name={reactor.participant.name}
                    uri={reactor.participant.avatarUri}
                    size={38}
                  />
                  <View style={styles.reactorName}>
                    <ChatText variant="titleSmall" numberOfLines={1}>
                      {reactor.participant.name}
                    </ChatText>
                    {reactor.reactedAt ? (
                      <ChatText variant="caption" color="textSecondary">
                        {reactor.reactedAt}
                      </ChatText>
                    ) : null}
                  </View>
                  <View style={styles.emojiBadge}>
                    <ChatText style={styles.badgeEmoji}>{reactor.emoji}</ChatText>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.empty}>
                <ChatText variant="bodySmall" color="textSecondary">
                  Tap reactions to view details.
                </ChatText>
              </View>
            )}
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
    tabsRow: {
      flexDirection: 'row',
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.xs,
    },
    tabChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    tabChipActive: {
      backgroundColor: theme.colors.accentPrimaryContainer,
    },
    tabEmoji: {
      fontSize: 16,
    },
    list: {
      maxHeight: 280,
    },
    listContent: {
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.xl,
      gap: theme.spacing.md,
    },
    reactorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    reactorName: {
      flex: 1,
      gap: 2,
    },
    emojiBadge: {
      padding: theme.spacing.xs,
    },
    badgeEmoji: {
      fontSize: 20,
    },
    empty: {
      alignItems: 'center',
      paddingVertical: theme.spacing.xl,
    },
  });

