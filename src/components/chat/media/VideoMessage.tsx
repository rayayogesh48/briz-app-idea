import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import type { ImageAsset } from '../../../types/messages';
import { formatDuration } from '../../../utils/format';
import { fitMediaSize } from '../../../utils/media';
import { useBubble } from '../primitives/BubbleContext';
import { ChatImage } from '../shared/ChatImage';
import { MediaCaption } from '../shared/MediaCaption';
import { MediaBadge } from './MediaBadge';
import { PlayPauseButton } from './PlayPauseButton';

export interface VideoMessageProps {
  thumbnail: ImageAsset;
  durationSeconds: number;
  caption?: string;
  /** Tap handler; open your video player here. */
  onPress?: () => void;
}

/** Video presentation: thumbnail, play affordance and duration. Playback is delegated to the app. */
export function VideoMessage({ thumbnail, durationSeconds, caption, onPress }: VideoMessageProps) {
  const { radius, spacing } = useTheme();
  const { contentWidth } = useBubble();
  const size = fitMediaSize(thumbnail, { maxWidth: contentWidth });
  const duration = formatDuration(durationSeconds);

  return (
    <View>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel={`Video, ${duration}`}
        accessibilityHint={onPress ? 'Plays the video' : undefined}
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <ChatImage uri={thumbnail.uri} width={size.width} height={size.height} borderRadius={radius.media} alt="" />
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <PlayPauseButton isPlaying={false} size={48} appearance="overlay" />
        </View>
        <MediaBadge label={duration} style={{ left: spacing.sm, bottom: spacing.sm }} />
      </Pressable>
      {caption ? <MediaCaption text={caption} maxWidth={size.width} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
