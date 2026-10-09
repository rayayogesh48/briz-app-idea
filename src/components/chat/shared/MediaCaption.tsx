import { StyleSheet } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';

export interface MediaCaptionProps {
  text: string;
  /** Constrains the caption to the media width so it wraps under the image. */
  maxWidth?: number;
}

/** Caption shown under media or files inside the same bubble. */
export function MediaCaption({ text, maxWidth }: MediaCaptionProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <ChatText selectable style={[styles.caption, maxWidth !== undefined && { maxWidth }]}>
      {text}
    </ChatText>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    caption: {
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.xs,
    },
  });
