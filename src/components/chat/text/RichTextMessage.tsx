import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import type { RichTextSegment } from '../../../types/messages';
import { assertNever } from '../../../utils/assertNever';
import { ChatText } from '../primitives/ChatText';

export interface RichTextMessageProps {
  segments: readonly RichTextSegment[];
  onLinkPress?: (url: string) => void;
  onMentionPress?: (userId: string) => void;
  onHashtagPress?: (tag: string) => void;
}

/** Formatted text built from typed segments: bold, italic, links, mentions and hashtags. */
export function RichTextMessage({ segments, onLinkPress, onMentionPress, onHashtagPress }: RichTextMessageProps) {
  const { typography } = useTheme();

  const renderSegment = (segment: RichTextSegment, key: number): ReactNode => {
    switch (segment.kind) {
      case 'text':
        return (
          <ChatText
            key={key}
            style={[
              segment.bold && { fontFamily: typography.labelLarge.fontFamily },
              segment.italic && styles.italic,
            ]}
          >
            {segment.text}
          </ChatText>
        );
      case 'link':
        return (
          <ChatText
            key={key}
            color="accentPrimary"
            style={styles.link}
            accessibilityRole="link"
            onPress={onLinkPress ? () => onLinkPress(segment.url) : undefined}
          >
            {segment.text}
          </ChatText>
        );
      case 'mention':
        return (
          <ChatText
            key={key}
            variant="titleSmall"
            color="accentPrimary"
            accessibilityRole="link"
            onPress={onMentionPress ? () => onMentionPress(segment.userId) : undefined}
          >
            {segment.text}
          </ChatText>
        );
      case 'hashtag':
        return (
          <ChatText
            key={key}
            color="accentPrimary"
            accessibilityRole="link"
            onPress={onHashtagPress ? () => onHashtagPress(segment.tag) : undefined}
          >
            {segment.text}
          </ChatText>
        );
      default:
        return assertNever(segment, 'rich text segment');
    }
  };

  return <ChatText selectable>{segments.map(renderSegment)}</ChatText>;
}

const styles = StyleSheet.create({
  italic: { fontStyle: 'italic' },
  link: { textDecorationLine: 'underline' },
});
