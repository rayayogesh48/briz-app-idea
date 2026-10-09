import { Check, WifiOff, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme, type Tone } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export type ConnectionStatus = 'offline' | 'connecting' | 'restored';

export interface ConnectionBannerProps {
  status: ConnectionStatus;
  /** Replaces the default wording for this status. */
  message?: string;
}

const STATUS: Record<ConnectionStatus, { message: string; tone: Tone; icon?: LucideIcon }> = {
  offline: { message: 'No connection. Messages will send when you’re back online.', tone: 'warning', icon: WifiOff },
  connecting: { message: 'Connecting…', tone: 'neutral' },
  restored: { message: 'Back online.', tone: 'success', icon: Check },
};

/** Strip under the chat header that says why messages aren't going through. */
export function ConnectionBanner({ status, message }: ConnectionBannerProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const meta = STATUS[status];
  const { foreground, container } = getToneColors(colors, meta.tone);
  const Icon = meta.icon;

  return (
    <View
      style={[styles.banner, { backgroundColor: container }]}
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityLabel={message ?? meta.message}
    >
      {Icon ? <Icon size={16} color={foreground} strokeWidth={2} /> : <ActivityIndicator size="small" color={foreground} />}
      <ChatText variant="bodyXSmall" style={[styles.text, { color: foreground }]}>
        {message ?? meta.message}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    text: { flex: 1 },
  });
