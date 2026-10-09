import { ExternalLink } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { LinkPreviewPayload } from '../../../types/messages';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { ChatImage } from '../shared/ChatImage';
import { LinkifiedText } from './LinkifiedText';

export interface LinkPreviewMessageProps {
  preview: LinkPreviewPayload;
  /** Called with the URL when the card or an inline link is tapped. */
  onOpenLink?: (url: string) => void;
}

const THUMBNAIL_RATIO = 1.91;

/** Optional message text plus a website preview card. */
export function LinkPreviewMessage({ preview, onOpenLink }: LinkPreviewMessageProps) {
  const { colors } = useTheme();
  const { contentWidth, direction } = useBubble();
  const styles = useThemedStyles(createStyles);
  const { text, url, title, description, domain, thumbnailUri } = preview;

  return (
    <View style={[styles.container, { width: contentWidth }]}>
      {text ? <LinkifiedText text={text} onLinkPress={onOpenLink} selectable /> : null}
      <Pressable
        onPress={onOpenLink ? () => onOpenLink(url) : undefined}
        disabled={!onOpenLink}
        accessibilityRole="link"
        accessibilityLabel={`${title}, ${domain}`}
        accessibilityHint="Opens the link"
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: direction === 'incoming' ? colors.surfaceOverlay : colors.surfaceDim },
          pressed && styles.pressed,
        ]}
      >
        {thumbnailUri ? (
          <ChatImage
            uri={thumbnailUri}
            width={contentWidth}
            height={Math.round(contentWidth / THUMBNAIL_RATIO)}
            alt=""
          />
        ) : null}
        <View style={styles.body}>
          <ChatText variant="titleSmall" numberOfLines={2}>
            {title}
          </ChatText>
          {description ? (
            <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={2}>
              {description}
            </ChatText>
          ) : null}
          <View style={styles.domain}>
            <ExternalLink size={12} color={colors.textSecondary} strokeWidth={2} />
            <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1} style={styles.domainText}>
              {domain}
            </ChatText>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { gap: theme.spacing.md },
    card: { borderRadius: theme.radius.md, overflow: 'hidden' },
    pressed: { opacity: 0.8 },
    body: { padding: theme.spacing.lg, gap: theme.spacing.xs },
    domain: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
    domainText: { flexShrink: 1 },
  });
