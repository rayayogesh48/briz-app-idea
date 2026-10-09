import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface FilterChipOption<TId extends string = string> {
  id: TId;
  label: string;
  /** Shown after the label, e.g. how many conversations match. */
  count?: number;
}

export interface ConversationFilterChipsProps<TId extends string = string> {
  options: readonly FilterChipOption<TId>[];
  selectedId: TId;
  onSelect: (id: TId) => void;
}

/** Horizontal single-select filter row above the chat list. */
export function ConversationFilterChips<TId extends string = string>({
  options,
  selectedId,
  onSelect,
}: ConversationFilterChipsProps<TId>) {
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      accessibilityRole="tablist"
    >
      {options.map(({ id, label, count }) => {
        const selected = id === selectedId;
        return (
          <Pressable
            key={id}
            onPress={() => onSelect(id)}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={count !== undefined ? `${label}, ${count}` : label}
            testID={`conversation-filter-${id}`}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
          >
            <ChatText variant="labelMedium" color={selected ? 'textOnAccent' : 'textSecondary'}>
              {count !== undefined && count > 0 ? `${label} · ${count}` : label}
            </ChatText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: { paddingHorizontal: theme.spacing.xl, gap: theme.spacing.md },
    chip: {
      minHeight: 32,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surfaceContainer,
    },
    chipSelected: { backgroundColor: theme.colors.accentPrimary },
    pressed: { opacity: 0.7 },
  });
