import { Pressable } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import type { ImageAsset } from '../../../types/messages';
import { fitMediaSize } from '../../../utils/media';
import { useBubble } from '../primitives/BubbleContext';
import { ChatImage, type ImageLoadState } from '../shared/ChatImage';
import { MediaBadge } from './MediaBadge';

export interface GIFMessageProps {
  image: ImageAsset;
  onPress?: () => void;
  /** Pins the loading / error visuals, for previews and tests. */
  forcedState?: ImageLoadState;
}

/** Animated image with a "GIF" indicator. Animation is handled by the image view. */
export function GIFMessage({ image, onPress, forcedState }: GIFMessageProps) {
  const { radius, spacing } = useTheme();
  const { contentWidth } = useBubble();
  const size = fitMediaSize(image, { maxWidth: Math.min(contentWidth, 240), maxHeight: 240 });

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="imagebutton"
      accessibilityLabel={image.alt ? `GIF: ${image.alt}` : 'GIF'}
      style={({ pressed }) => pressed && { opacity: 0.85 }}
    >
      <ChatImage
        uri={image.uri}
        width={size.width}
        height={size.height}
        borderRadius={radius.media}
        forcedState={forcedState}
      />
      <MediaBadge label="GIF" style={{ left: spacing.sm, top: spacing.sm }} />
    </Pressable>
  );
}
