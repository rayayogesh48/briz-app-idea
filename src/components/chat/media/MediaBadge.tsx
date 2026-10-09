import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface MediaBadgeProps {
  label: string;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Small dark pill drawn over media: durations, "GIF", and similar. */
export function MediaBadge({ label, icon, style }: MediaBadgeProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.badge, style]}>
      {icon}
      <ChatText variant="labelSmall" color="textOnMedia" allowFontScaling={false}>
        {label}
      </ChatText>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    badge: {
      position: 'absolute',
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.mediaOverlay,
    },
  });
