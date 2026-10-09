import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../../theme/theme';
import { ChatText } from './ChatText';

export interface MessageDividerProps {
  label: string;
  /** `pill` floats a chip in the centre; `line` draws rules either side of the label. */
  variant?: 'pill' | 'line';
  tone?: Tone;
  accessibilityLabel?: string;
}

/** Centered, low-emphasis separator between groups of messages. */
export function MessageDivider({ label, variant = 'pill', tone = 'neutral', accessibilityLabel }: MessageDividerProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground } = getToneColors(colors, tone);
  const lineColor = tone === 'neutral' ? colors.outline : foreground;

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="header"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      {variant === 'line' ? <View style={[styles.line, { backgroundColor: lineColor }]} /> : null}
      <View style={variant === 'pill' ? [styles.pill, { backgroundColor: colors.surfaceContainer }] : null}>
        <ChatText variant="bodyXSmall" style={{ color: foreground }}>
          {label}
        </ChatText>
      </View>
      {variant === 'line' ? <View style={[styles.line, { backgroundColor: lineColor }]} /> : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    line: { flex: 1, height: StyleSheet.hairlineWidth * 2, borderRadius: theme.radius.pill },
    pill: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
      borderRadius: theme.radius.pill,
    },
  });
