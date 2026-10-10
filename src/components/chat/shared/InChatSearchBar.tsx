import { ChevronDown, ChevronUp, Search, X } from 'lucide-react-native';
import { useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';

export interface InChatSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  matchCount?: number;
  currentMatchIndex?: number;
  onNextMatch?: () => void;
  onPrevMatch?: () => void;
  onClose: () => void;
}

export function InChatSearchBar({
  value,
  onChangeText,
  matchCount = 0,
  currentMatchIndex = 0,
  onNextMatch,
  onPrevMatch,
  onClose,
}: InChatSearchBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const inputRef = useRef<TextInput>(null);

  const hasMatches = matchCount > 0;
  const matchLabel = value.trim().length === 0 ? '' : hasMatches ? `${currentMatchIndex + 1} of ${matchCount}` : 'No matches';

  return (
    <View style={styles.container}>
      <View style={styles.inputWrapper}>
        <Search size={18} color={colors.textSecondary} strokeWidth={2} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder="Search in conversation..."
          placeholderTextColor={colors.textSecondary}
          returnKeyType="search"
          autoFocus
          style={styles.input}
        />
        {value.length > 0 ? (
          <Pressable
            onPress={() => onChangeText('')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search text"
            style={styles.iconButton}
          >
            <X size={16} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      {matchLabel ? (
        <ChatText variant="labelSmall" color={hasMatches ? 'textSecondary' : 'accentDanger'} style={styles.matchText}>
          {matchLabel}
        </ChatText>
      ) : null}

      <View style={styles.navButtons}>
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            onPrevMatch?.();
          }}
          disabled={!hasMatches}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Previous match"
          style={[styles.navButton, !hasMatches && styles.navButtonDisabled]}
        >
          <ChevronUp size={20} color={hasMatches ? colors.textPrimary : colors.outline} strokeWidth={2} />
        </Pressable>
        <Pressable
          onPress={() => {
            triggerHaptic('selection');
            onNextMatch?.();
          }}
          disabled={!hasMatches}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Next match"
          style={[styles.navButton, !hasMatches && styles.navButtonDisabled]}
        >
          <ChevronDown size={20} color={hasMatches ? colors.textPrimary : colors.outline} strokeWidth={2} />
        </Pressable>
      </View>

      <Pressable
        onPress={() => {
          triggerHaptic('selection');
          onClose();
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Close search"
        style={styles.closeButton}
      >
        <ChatText variant="titleSmall" color="accentPrimary">
          Done
        </ChatText>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
      gap: theme.spacing.sm,
    },
    inputWrapper: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceContainer,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      height: 38,
      gap: theme.spacing.xs,
    },
    input: {
      flex: 1,
      paddingVertical: 0,
      color: theme.colors.textPrimary,
      ...theme.typography.bodySmall,
    },
    iconButton: {
      padding: theme.spacing.xxs,
    },
    matchText: {
      marginHorizontal: 2,
    },
    navButtons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    navButton: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.sm,
    },
    navButtonDisabled: {
      opacity: 0.35,
    },
    closeButton: {
      paddingHorizontal: theme.spacing.xs,
      paddingVertical: theme.spacing.xxs,
    },
  });

