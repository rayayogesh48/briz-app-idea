import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../../theme/theme';
import { ChatText } from './ChatText';

export interface StatusBadgeProps {
  label: string;
  tone?: Tone;
  icon?: LucideIcon;
  /** `sm` is the compact tag (e.g. "Proposed"); `md` is the status pill. */
  size?: 'sm' | 'md';
}

/** Tinted label for statuses. Always includes text, so it never relies on color alone. */
export function StatusBadge({ label, tone = 'neutral', icon: Icon, size = 'md' }: StatusBadgeProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, tone);

  return (
    <View style={[styles.base, size === 'sm' ? styles.sm : styles.md, { backgroundColor: container }]}>
      {Icon ? <Icon size={size === 'sm' ? 12 : 16} color={foreground} strokeWidth={2} /> : null}
      <ChatText
        variant={size === 'sm' ? 'labelSmall' : 'bodyXSmall'}
        style={[styles.label, { color: foreground }]}
      >
        {label}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    base: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%' },
    sm: {
      minHeight: 20,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
      borderRadius: theme.radius.sm,
      gap: theme.spacing.xs,
    },
    md: {
      minHeight: 24,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.md,
      gap: theme.spacing.sm,
    },
    label: { flexShrink: 1 },
  });
