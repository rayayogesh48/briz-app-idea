import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatText } from '../../components/chat/primitives/ChatText';
import { useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';

const VISIBLE_MS = 2200;

export interface CallbackToastState {
  message: string | null;
  notify: (text: string) => void;
}

/** Holds the most recent demo note and clears it after a short delay. */
export function useCallbackToast(): CallbackToastState {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const notify = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), VISIBLE_MS);
  }, []);

  return { message, notify };
}

export interface CallbackToastProps {
  message: string | null;
  /** Distance from the bottom of the screen. */
  bottom?: number;
}

/** Floating note that surfaces callbacks the demo doesn't act on (opening links, maps, viewers…). */
export function CallbackToast({ message, bottom = 24 }: CallbackToastProps) {
  const styles = useThemedStyles(createStyles);
  if (!message) return null;

  return (
    <View style={[styles.container, { bottom }]} pointerEvents="none" accessibilityLiveRegion="polite">
      <View style={styles.toast}>
        <ChatText variant="labelSmall" style={styles.label}>
          CALLBACK
        </ChatText>
        <ChatText variant="bodyXSmall" style={styles.text} numberOfLines={2}>
          {message}
        </ChatText>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: theme.spacing.xl },
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      maxWidth: 420,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.textPrimary,
      boxShadow: theme.shadows.lg,
    },
    label: { color: theme.colors.background, opacity: 0.6 },
    text: { color: theme.colors.background, flexShrink: 1 },
  });
