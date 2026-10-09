import { Pressable, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import type { ImageAsset } from '../../../types/messages';
import { fitMediaSize } from '../../../utils/media';
import { useBubble } from '../primitives/BubbleContext';
import { ChatImage, type ImageLoadState } from '../shared/ChatImage';
import { MediaCaption } from '../shared/MediaCaption';

export interface ImageMessageProps {
  image: ImageAsset;
  caption?: string;
  /** Tap handler, e.g. to open a full-screen viewer. */
  onPress?: () => void;
  /** Pins the loading / error visuals, for previews and tests. */
  forcedState?: ImageLoadState;
}

/** Single image sized from its intrinsic dimensions, with optional caption. */
export function ImageMessage({ image, caption, onPress, forcedState }: ImageMessageProps) {
  const { radius } = useTheme();
  const { contentWidth } = useBubble();
  const size = fitMediaSize(image, { maxWidth: contentWidth });

  return (
    <View>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="imagebutton"
        accessibilityLabel={image.alt ?? 'Photo'}
        accessibilityHint={onPress ? 'Opens the photo' : undefined}
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <ChatImage
          uri={image.uri}
          width={size.width}
          height={size.height}
          borderRadius={radius.media}
          forcedState={forcedState}
        />
      </Pressable>
      {caption ? <MediaCaption text={caption} maxWidth={size.width} /> : null}
    </View>
  );
}
