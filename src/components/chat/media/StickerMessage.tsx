import { Pressable } from 'react-native';

import { useBubble } from '../primitives/BubbleContext';
import { ChatImage } from '../shared/ChatImage';

export interface StickerMessageProps {
  uri: string;
  /** Edge length in points. Clamped to the available width. */
  size?: number;
  alt?: string;
  onPress?: () => void;
}

/** Sticker on a transparent background. Render inside a `bare` bubble. */
export function StickerMessage({ uri, size = 128, alt, onPress }: StickerMessageProps) {
  const { contentWidth } = useBubble();
  const edge = Math.min(size, contentWidth);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="image"
      accessibilityLabel={alt ? `Sticker: ${alt}` : 'Sticker'}
      style={({ pressed }) => pressed && { transform: [{ scale: 0.96 }] }}
    >
      <ChatImage uri={uri} width={edge} height={edge} contentFit="contain" transparent />
    </Pressable>
  );
}
