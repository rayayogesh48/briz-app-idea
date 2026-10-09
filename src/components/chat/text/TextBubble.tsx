import { isEmojiOnly } from '../../../utils/format';
import { ChatText } from '../primitives/ChatText';
import { LinkifiedText } from './LinkifiedText';

export interface TextBubbleProps {
  text: string;
  /** Called when a detected URL is tapped. */
  onLinkPress?: (url: string) => void;
  /**
   * Render one to three emoji at display size. Detected automatically when omitted;
   * pair with a `bare` bubble for the classic jumbo-emoji look.
   */
  emojiOnly?: boolean;
  selectable?: boolean;
}

/** Plain text message content: wraps, linkifies URLs, and supports selection. */
export function TextBubble({ text, onLinkPress, emojiOnly, selectable = true }: TextBubbleProps) {
  if (emojiOnly ?? isEmojiOnly(text)) {
    return (
      <ChatText variant="emoji" accessibilityLabel={text}>
        {text.trim()}
      </ChatText>
    );
  }
  return <LinkifiedText text={text} onLinkPress={onLinkPress} selectable={selectable} />;
}
