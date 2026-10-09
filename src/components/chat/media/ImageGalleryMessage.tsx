import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import type { ImageAsset } from '../../../types/messages';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { ChatImage } from '../shared/ChatImage';
import { MediaCaption } from '../shared/MediaCaption';

export interface ImageGalleryMessageProps {
  images: readonly ImageAsset[];
  caption?: string;
  /** Called with the index of the tapped image (into `images`). */
  onImagePress?: (index: number) => void;
}

interface Tile {
  x: number;
  y: number;
  width: number;
  height: number;
}

const MAX_TILES = 4;

/**
 * Adaptive grid: one tile fills the frame, two split it, three use a hero plus
 * a stacked pair, four or more form a 2 × 2 grid.
 */
export function computeGalleryTiles(count: number, width: number, gap: number): Tile[] {
  const half = (width - gap) / 2;
  switch (Math.min(count, MAX_TILES)) {
    case 0:
      return [];
    case 1:
      return [{ x: 0, y: 0, width, height: width * 0.75 }];
    case 2:
      return [
        { x: 0, y: 0, width: half, height: half * 1.25 },
        { x: half + gap, y: 0, width: half, height: half * 1.25 },
      ];
    case 3: {
      const hero = Math.round(width * 0.62);
      const side = width - hero - gap;
      const total = hero;
      const cell = (total - gap) / 2;
      return [
        { x: 0, y: 0, width: hero, height: total },
        { x: hero + gap, y: 0, width: side, height: cell },
        { x: hero + gap, y: cell + gap, width: side, height: cell },
      ];
    }
    default:
      return [
        { x: 0, y: 0, width: half, height: half },
        { x: half + gap, y: 0, width: half, height: half },
        { x: 0, y: half + gap, width: half, height: half },
        { x: half + gap, y: half + gap, width: half, height: half },
      ];
  }
}

/** Multiple images in an adaptive grid with a "+N" overflow tile. */
export function ImageGalleryMessage({ images, caption, onImagePress }: ImageGalleryMessageProps) {
  const { colors, radius, spacing } = useTheme();
  const { contentWidth } = useBubble();
  const tiles = computeGalleryTiles(images.length, contentWidth, spacing.xxs);
  const overflow = images.length - tiles.length;
  const height = tiles.reduce((max, tile) => Math.max(max, tile.y + tile.height), 0);

  return (
    <View>
      <View style={{ width: contentWidth, height, borderRadius: radius.media, overflow: 'hidden' }}>
        {tiles.map((tile, index) => {
          const image = images[index];
          if (!image) return null;
          const showsOverflow = overflow > 0 && index === tiles.length - 1;
          return (
            <Pressable
              key={`${image.uri}-${index}`}
              onPress={onImagePress ? () => onImagePress(index) : undefined}
              disabled={!onImagePress}
              accessibilityRole="imagebutton"
              accessibilityLabel={
                showsOverflow
                  ? `Photo ${index + 1} of ${images.length}, ${overflow} more`
                  : (image.alt ?? `Photo ${index + 1} of ${images.length}`)
              }
              style={({ pressed }) => [
                styles.tile,
                { left: tile.x, top: tile.y, width: tile.width, height: tile.height },
                pressed && { opacity: 0.85 },
              ]}
            >
              <ChatImage uri={image.uri} width={tile.width} height={tile.height} />
              {showsOverflow ? (
                <View style={[StyleSheet.absoluteFill, styles.overflow, { backgroundColor: colors.mediaOverlay }]}>
                  <ChatText variant="display" color="textOnMedia" allowFontScaling={false}>
                    +{overflow}
                  </ChatText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {caption ? <MediaCaption text={caption} maxWidth={contentWidth} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { position: 'absolute' },
  overflow: { alignItems: 'center', justifyContent: 'center' },
});
