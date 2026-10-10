import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface LoadOlderSpinnerProps {
  loading: boolean;
  hasMore?: boolean;
}

export function LoadOlderSpinner({ loading, hasMore = true }: LoadOlderSpinnerProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  if (!hasMore && !loading) return null;

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.accentPrimary} />
          <ChatText variant="labelSmall" color="textSecondary">
            Loading older messages...
          </ChatText>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: theme.spacing.sm,
      minHeight: 32,
    },
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
  });

