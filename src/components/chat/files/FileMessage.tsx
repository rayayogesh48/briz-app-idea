import { Check, Download, RotateCw } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import { getToneColors, type Theme } from '../../../theme/theme';
import type { FilePayload, FileTransferState } from '../../../types/messages';
import { formatFileSize } from '../../../utils/format';
import { useBubble } from '../primitives/BubbleContext';
import { ChatText } from '../primitives/ChatText';
import { ProgressBar } from '../primitives/ProgressBar';
import { MediaCaption } from '../shared/MediaCaption';
import { FILE_VARIANTS } from './fileVariants';

export interface FileMessageProps {
  file: FilePayload;
  /**
   * Tap handler. The app decides what a tap means for the current
   * `transferState`: start a download, cancel it, open the file, or retry.
   */
  onPress?: () => void;
}

const HINTS: Record<FileTransferState, string> = {
  idle: 'Downloads the file',
  downloading: 'Download in progress',
  completed: 'Opens the file',
  error: 'Retries the download',
};

function describeFile(file: FilePayload): string {
  const parts = [file.extension.toUpperCase(), formatFileSize(file.sizeBytes)];
  if (file.pageCount !== undefined) {
    parts.push(`${file.pageCount} ${file.pageCount === 1 ? 'page' : 'pages'}`);
  }
  return parts.join(' · ');
}

/**
 * File attachment row shared by every file kind. The icon and tint come from
 * `FILE_VARIANTS`; the trailing control reflects the transfer state.
 */
export function FileMessage({ file, onPress }: FileMessageProps) {
  const { colors } = useTheme();
  const { contentWidth, tone } = useBubble();
  const styles = useThemedStyles(createStyles);
  const variant = FILE_VARIANTS[file.kind];
  const kindColors = getToneColors(colors, variant.tone);
  const accent = getToneColors(colors, tone).foreground;
  const Icon = variant.icon;
  const failed = file.transferState === 'error';
  const progress = Math.min(1, Math.max(0, file.progress ?? 0));

  const renderTrailing = () => {
    switch (file.transferState) {
      case 'idle':
        return <Download size={18} color={accent} strokeWidth={2.25} />;
      case 'downloading':
        return <ActivityIndicator size="small" color={accent} />;
      case 'completed':
        return <Check size={18} color={colors.accentSuccess} strokeWidth={2.5} />;
      case 'error':
        return <RotateCw size={18} color={colors.accentDanger} strokeWidth={2.25} />;
    }
  };

  const renderMeta = () => {
    if (failed) {
      return (
        <ChatText variant="bodyXSmall" color="accentDanger" numberOfLines={1}>
          Failed · Tap to retry
        </ChatText>
      );
    }
    if (file.transferState === 'downloading') {
      return (
        <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
          {`Downloading… ${Math.round(progress * 100)}%`}
        </ChatText>
      );
    }
    return (
      <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1}>
        {describeFile(file)}
      </ChatText>
    );
  };

  return (
    <View style={{ width: Math.min(contentWidth, 264) }}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel={`${variant.typeLabel}, ${file.fileName}, ${describeFile(file)}`}
        accessibilityHint={HINTS[file.transferState]}
        accessibilityState={{ busy: file.transferState === 'downloading' }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={[styles.iconTile, { backgroundColor: kindColors.container }]}>
          <Icon size={22} color={kindColors.foreground} strokeWidth={1.75} />
        </View>
        <View style={styles.body}>
          <ChatText variant="titleSmall" numberOfLines={1} ellipsizeMode="middle">
            {file.fileName}
          </ChatText>
          {renderMeta()}
          {file.transferState === 'downloading' ? (
            <View style={styles.progress}>
              <ProgressBar progress={progress} color={accent} height={3} accessibilityLabel="Download progress" />
            </View>
          ) : null}
        </View>
        <View style={[styles.trailing, { backgroundColor: colors.surfaceOverlay }]}>{renderTrailing()}</View>
      </Pressable>
      {file.caption ? <MediaCaption text={file.caption} /> : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      minHeight: theme.layout.touchTarget,
      paddingVertical: theme.spacing.xxs,
    },
    pressed: { opacity: 0.7 },
    iconTile: {
      width: 44,
      height: 44,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: { flex: 1, gap: theme.spacing.xxs },
    progress: { marginTop: theme.spacing.xxs },
    trailing: {
      width: 32,
      height: 32,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
