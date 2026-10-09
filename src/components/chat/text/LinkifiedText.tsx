import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { ChatText, type ChatTextProps } from '../primitives/ChatText';

const URL_PATTERN = /((?:https?:\/\/|www\.)[^\s<]+[^\s<.,:;"')\]!?])/gi;

interface TextPart {
  text: string;
  url?: string;
}

/** Splits plain text into runs of text and detected URLs. */
export function splitLinks(text: string): TextPart[] {
  return text
    .split(URL_PATTERN)
    .filter((part) => part.length > 0)
    .map((part) => {
      URL_PATTERN.lastIndex = 0;
      if (!URL_PATTERN.test(part)) return { text: part };
      return { text: part, url: part.startsWith('www.') ? `https://${part}` : part };
    });
}

export interface LinkifiedTextProps extends Omit<ChatTextProps, 'children'> {
  text: string;
  onLinkPress?: (url: string) => void;
}

/** Plain text with URLs rendered as pressable links. */
export function LinkifiedText({ text, onLinkPress, ...rest }: LinkifiedTextProps) {
  const parts = useMemo(() => splitLinks(text), [text]);

  return (
    <ChatText {...rest}>
      {parts.map((part, index) => {
        const { url } = part;
        return url ? (
          <ChatText
            key={index}
            color="accentPrimary"
            style={styles.link}
            accessibilityRole="link"
            onPress={onLinkPress ? () => onLinkPress(url) : undefined}
          >
            {part.text}
          </ChatText>
        ) : (
          part.text
        );
      })}
    </ChatText>
  );
}

const styles = StyleSheet.create({
  link: { textDecorationLine: 'underline' },
});
