import { View } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import { MessageHeader } from '../shared/MessageHeader';
import { TextBubble } from './TextBubble';

export interface ForwardedMessageProps {
  /** Original author. */
  forwardedFrom: string;
  text: string;
  onLinkPress?: (url: string) => void;
}

/** A forwarded text message: attribution line followed by the regular content. */
export function ForwardedMessage({ forwardedFrom, text, onLinkPress }: ForwardedMessageProps) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <MessageHeader forwardedFrom={forwardedFrom} />
      <TextBubble text={text} onLinkPress={onLinkPress} emojiOnly={false} />
    </View>
  );
}
