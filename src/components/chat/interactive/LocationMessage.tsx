import { Navigation } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { LocationPayload } from '../../../types/messages';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';
import { ChatImage } from '../shared/ChatImage';
import { MapPlaceholder } from './MapPlaceholder';

export interface LocationMessageProps {
  location: LocationPayload;
  /** Open the coordinates in a maps app. */
  onOpenMaps?: () => void | Promise<void>;
}

const MAP_HEIGHT = 124;

/** Shared location: static map preview, place name, address and an "Open in Maps" action. */
export function LocationMessage({ location, onOpenMaps }: LocationMessageProps) {
  const { radius } = useTheme();
  const { contentWidth } = useBubble();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={{ width: contentWidth }}>
      {location.mapPreviewUri ? (
        <ChatImage
          uri={location.mapPreviewUri}
          width={contentWidth}
          height={MAP_HEIGHT}
          borderRadius={radius.media}
          alt={`Map of ${location.name}`}
        />
      ) : (
        <MapPlaceholder width={contentWidth} height={MAP_HEIGHT} borderRadius={radius.media} />
      )}
      <View style={styles.body}>
        <View style={styles.text}>
          <ChatText variant="titleSmall">{location.name}</ChatText>
          <ChatText variant="bodyXSmall" color="textSecondary">
            {location.address}
          </ChatText>
        </View>
        <MessageActionButton
          label="Open in Maps"
          icon={Navigation}
          variant="secondary"
          onPress={onOpenMaps}
          disabled={!onOpenMaps}
          accessibilityLabel={`Open ${location.name} in Maps`}
        />
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    body: { padding: theme.spacing.md, gap: theme.spacing.lg },
    text: { gap: theme.spacing.xxs },
  });
