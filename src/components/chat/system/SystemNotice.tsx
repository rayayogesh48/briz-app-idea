import { Ban, CircleCheck, CircleX, ClockAlert, Info, Lock, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import type { SystemNoticeIcon, SystemNoticePayload } from '../../../types/messages';
import { ChatText } from '../primitives/ChatText';

export interface SystemNoticeProps {
  text: string;
  tone?: SystemNoticePayload['tone'];
  icon?: SystemNoticePayload['icon'];
}

const ICONS: Record<SystemNoticeIcon, LucideIcon> = {
  lock: Lock,
  info: Info,
  check: CircleCheck,
  x: CircleX,
  clock: ClockAlert,
  ban: Ban,
};

/** Centered, low-emphasis conversation notice ("Messages are encrypted", "Order #12 has been accepted."). */
export function SystemNotice({ text, tone = 'neutral', icon }: SystemNoticeProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { foreground, container } = getToneColors(colors, tone);
  const Icon = icon ? ICONS[icon] : undefined;

  return (
    <View style={styles.row}>
      <View
        style={[styles.notice, { backgroundColor: tone === 'neutral' ? colors.surfaceDim : container }]}
        accessible
        accessibilityRole="text"
        accessibilityLabel={text}
      >
        {Icon ? <Icon size={14} color={foreground} strokeWidth={2} /> : null}
        <ChatText variant="bodyXSmall" style={[styles.text, { color: foreground }]}>
          {text}
        </ChatText>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: { alignItems: 'center', paddingHorizontal: theme.spacing.xxl, paddingVertical: theme.spacing.md },
    notice: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
      maxWidth: 320,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.md,
    },
    text: { flexShrink: 1, textAlign: 'center' },
  });
