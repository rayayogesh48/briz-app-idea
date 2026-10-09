import { Image, type ImageContentFit } from 'expo-image';
import { ImageOff } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import { ChatText } from '../primitives/ChatText';

export type ImageLoadState = 'loading' | 'loaded' | 'error';

export interface ChatImageProps {
  uri: string;
  width: number;
  height: number;
  borderRadius?: number;
  contentFit?: ImageContentFit;
  /** Screen-reader description. */
  alt?: string;
  /** Hide the skeleton fill, for transparent assets such as stickers. */
  transparent?: boolean;
  /** Pins the visual state, for previews and tests. */
  forcedState?: ImageLoadState;
  style?: StyleProp<ViewStyle>;
}

/** Cached remote image that reserves its layout and shows loading / error states. */
export function ChatImage({
  uri,
  width,
  height,
  borderRadius = 0,
  contentFit = 'cover',
  alt,
  transparent = false,
  forcedState,
  style,
}: ChatImageProps) {
  const { colors } = useTheme();
  const [loadState, setLoadState] = useState<ImageLoadState>('loading');
  const state = forcedState ?? loadState;

  return (
    <View
      style={[
        styles.frame,
        { width, height, borderRadius, backgroundColor: transparent ? 'transparent' : colors.skeleton },
        style,
      ]}
    >
      {forcedState === undefined || forcedState === 'loaded' ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          transition={150}
          recyclingKey={uri}
          accessibilityLabel={alt}
          onLoad={() => setLoadState('loaded')}
          onError={() => setLoadState('error')}
        />
      ) : null}
      {state === 'loading' ? <ActivityIndicator color={colors.textSecondary} accessibilityLabel="Loading image" /> : null}
      {state === 'error' ? (
        <View style={styles.error} accessible accessibilityRole="image" accessibilityLabel="Image failed to load">
          <ImageOff size={22} color={colors.textSecondary} strokeWidth={1.75} />
          {height >= 96 ? (
            <ChatText variant="bodyXSmall" color="textSecondary">
              {"Couldn't load image"}
            </ChatText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  error: { alignItems: 'center', gap: 6 },
});
