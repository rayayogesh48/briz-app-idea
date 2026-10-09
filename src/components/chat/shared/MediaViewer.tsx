import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ImageAsset } from '../../../types/messages';
import { ChatText } from '../primitives/ChatText';

export interface MediaViewerProps {
  visible: boolean;
  images: readonly ImageAsset[];
  /** Image shown first. */
  initialIndex?: number;
  /** Top safe-area inset, so the controls clear the status bar. */
  topInset?: number;
  onClose: () => void;
}

/**
 * Full-screen image viewer: swipe sideways between images, with a position
 * counter and a close button. It does not zoom.
 */
export function MediaViewer({ visible, images, initialIndex = 0, topInset = 0, onClose }: MediaViewerProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(initialIndex);
  const current = Math.min(index, Math.max(0, images.length - 1));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent onShow={() => setIndex(initialIndex)}>
      <View style={styles.root} accessibilityViewIsModal>
        <FlatList
          data={images}
          // Remount per opening so `initialScrollIndex` applies to the image that was tapped.
          key={`${initialIndex}-${width}`}
          keyExtractor={(image, position) => `${image.uri}-${position}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={Math.min(initialIndex, Math.max(0, images.length - 1))}
          getItemLayout={(_, position) => ({ length: width, offset: width * position, index: position })}
          onMomentumScrollEnd={({ nativeEvent }) => setIndex(Math.round(nativeEvent.contentOffset.x / width))}
          onScroll={({ nativeEvent }) => setIndex(Math.round(nativeEvent.contentOffset.x / width))}
          scrollEventThrottle={64}
          renderItem={({ item, index: position }) => (
            <View style={{ width, height }}>
              <Image
                source={{ uri: item.uri }}
                style={StyleSheet.absoluteFill}
                contentFit="contain"
                accessibilityLabel={item.alt ?? `Photo ${position + 1} of ${images.length}`}
              />
            </View>
          )}
        />

        <View style={[styles.bar, { paddingTop: topInset + 8 }]}>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            testID="media-viewer-close"
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          >
            <X size={22} color={colors.textOnMedia} strokeWidth={2} />
          </Pressable>
          {images.length > 1 ? (
            <ChatText variant="titleSmall" color="textOnMedia" accessibilityLiveRegion="polite">
              {current + 1} / {images.length}
            </ChatText>
          ) : null}
          <View style={styles.spacer} />
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.colors.mediaBackdrop },
    bar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      paddingBottom: theme.spacing.md,
      backgroundColor: theme.colors.mediaOverlay,
    },
    close: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      borderRadius: theme.layout.touchTarget / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    spacer: { width: theme.layout.touchTarget },
    pressed: { opacity: 0.6 },
  });
