import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInUp,
  SlideOutUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import { ChatText } from '../primitives/ChatText';
import { MessageAvatar } from '../primitives/MessageAvatar';
import { formatNotificationPreview } from './formatPreview';
import type { InAppNotificationPayload } from './types';

export interface InAppNotificationBannerProps {
  notification: InAppNotificationPayload;
  /** Fired when the user taps the banner to open the conversation */
  onPress?: (conversationId: string) => void;
  /** Fired when dismissed via swipe-up, close button, or auto-dismiss */
  onDismiss?: () => void;
  /** Pauses the auto-dismiss timer while user is touching or dragging */
  onInteractionStart?: () => void;
  /** Resumes the auto-dismiss timer */
  onInteractionEnd?: () => void;
  /** When true, masks message preview text as "New message" */
  previewDisabled?: boolean;
  /** Reduced motion skips the vertical translation spring */
  reducedMotion?: boolean;
  testID?: string;
}

const AVATAR_SIZE = 40;
const THUMBNAIL_SIZE = 40;
const DISMISS_HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };
const SPRING_CONFIG = { damping: 16, stiffness: 140 };

/**
 * Chat / Notifications / In-App Banner
 *
 * Instagram-style floating notification banner for the Briz mobile app.
 * Matches Briz colors, typography, icons, spacing, and corner radius.
 */
export function InAppNotificationBanner({
  notification,
  onPress,
  onDismiss,
  onInteractionStart,
  onInteractionEnd,
  previewDisabled = false,
  reducedMotion = false,
  testID = 'in-app-notification-banner',
}: InAppNotificationBannerProps) {
  const { colors, radius, layout } = useTheme();
  const styles = useThemedStyles(createStyles);

  const translateY = useSharedValue(0);

  const formatted = useMemo(
    () => formatNotificationPreview(notification, previewDisabled),
    [notification, previewDisabled]
  );

  const notifyDismiss = () => onDismiss?.();
  const notifyPress = () => onPress?.(notification.conversationId);
  const notifyStart = () => onInteractionStart?.();
  const notifyEnd = () => onInteractionEnd?.();

  // Pan gesture for upward swipe-to-dismiss
  const pan = Gesture.Pan()
    .onBegin(() => {
      scheduleOnRN(notifyStart);
    })
    .onUpdate((event) => {
      if (reducedMotion) return;
      if (event.translationY < 0) {
        translateY.value = event.translationY;
      } else {
        translateY.value = event.translationY * 0.2;
      }
    })
    .onEnd((event) => {
      scheduleOnRN(notifyEnd);
      if (event.translationY < -25 || event.velocityY < -350) {
        scheduleOnRN(notifyDismiss);
      } else {
        translateY.value = withSpring(0, SPRING_CONFIG);
      }
    })
    .onFinalize(() => {
      scheduleOnRN(notifyEnd);
    });

  const gestureStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const IconComponent = formatted.icon;

  const enteringAnimation = reducedMotion
    ? FadeIn.duration(160)
    : SlideInUp.springify().damping(16).stiffness(140);
  const exitingAnimation = reducedMotion ? FadeOut.duration(140) : SlideOutUp.duration(180);

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        entering={enteringAnimation}
        exiting={exitingAnimation}
        style={[
          styles.container,
          gestureStyle,
          {
            borderRadius: radius.xl,
            backgroundColor: colors.surface,
            borderColor: colors.outline,
            // Cross-platform elevation & shadow
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.14,
            shadowRadius: 16,
            elevation: 10,
          },
        ]}
        testID={testID}
      >
        <Pressable
          onPress={notifyPress}
          onPressIn={notifyStart}
          onPressOut={notifyEnd}
          accessibilityRole="button"
          accessibilityLabel={`Notification from ${formatted.title}. ${formatted.previewText}. Tap to open conversation.`}
          style={styles.innerPressable}
        >
          {/* Sender Avatar */}
          <View style={styles.avatarWrap}>
            <MessageAvatar
              name={notification.sender.name}
              uri={notification.sender.avatarUri}
              size={AVATAR_SIZE}
            />
          </View>

          {/* Content Column */}
          <View style={styles.contentCol}>
            {/* Header: Sender/Group Name + Dot + Timestamp + Optional Unread Count */}
            <View style={styles.headerRow}>
              <ChatText
                variant="titleSmall"
                color="textPrimary"
                numberOfLines={1}
                style={styles.senderName}
              >
                {formatted.title}
              </ChatText>

              <ChatText variant="caption" color="textSecondary" style={styles.dotSeparator}>
                ·
              </ChatText>

              <ChatText variant="caption" color="textSecondary" style={styles.timeLabel}>
                {formatted.timeLabel}
              </ChatText>

              {formatted.unreadCount ? (
                <View style={[styles.unreadBadge, { backgroundColor: colors.accentPrimary }]}>
                  <ChatText
                    variant="labelSmall"
                    color="textOnAccent"
                    allowFontScaling={false}
                    style={styles.unreadBadgeText}
                  >
                    +{formatted.unreadCount}
                  </ChatText>
                </View>
              ) : null}
            </View>

            {/* Message Preview (max 2 lines) */}
            <View style={styles.previewRow}>
              {IconComponent ? (
                <View style={styles.iconWrap}>
                  <IconComponent size={14} color={colors.textSecondary} strokeWidth={2} />
                </View>
              ) : null}

              <ChatText
                variant="bodySmall"
                color="textSecondary"
                numberOfLines={2}
                style={styles.previewText}
              >
                {formatted.previewText}
              </ChatText>
            </View>
          </View>

          {/* Optional Attachment Thumbnail */}
          {formatted.thumbnailUri ? (
            <Image
              source={{ uri: formatted.thumbnailUri }}
              style={[
                styles.thumbnail,
                {
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceContainer,
                },
              ]}
              contentFit="cover"
              accessibilityLabel="Attachment preview"
            />
          ) : null}

          {/* Accessible Dismiss Button (≥ 44×44px touch target) */}
          <Pressable
            onPress={notifyDismiss}
            accessibilityRole="button"
            accessibilityLabel="Dismiss notification"
            hitSlop={DISMISS_HIT_SLOP}
            style={({ pressed }) => [
              styles.dismissButton,
              { width: layout.touchTarget, height: layout.touchTarget, borderRadius: layout.touchTarget / 2 },
              pressed && { backgroundColor: colors.surfaceOverlay },
            ]}
          >
            <X size={18} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

function createStyles({ spacing }: Theme) {
  return StyleSheet.create({
    container: {
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
      borderWidth: 1,
      overflow: 'hidden',
    },
    innerPressable: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      minHeight: 64,
    },
    avatarWrap: {
      marginRight: spacing.sm + 4,
    },
    contentCol: {
      flex: 1,
      justifyContent: 'center',
      marginRight: spacing.sm,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 2,
    },
    senderName: {
      flexShrink: 1,
      fontWeight: '600',
    },
    dotSeparator: {
      marginHorizontal: spacing.xs,
    },
    timeLabel: {
      flexShrink: 0,
    },
    unreadBadge: {
      marginLeft: spacing.xs + 2,
      paddingHorizontal: spacing.xs + 2,
      paddingVertical: 1,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
    },
    unreadBadgeText: {
      fontSize: 10,
      lineHeight: 14,
      fontWeight: '700',
    },
    previewRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginTop: 1,
    },
    iconWrap: {
      marginRight: spacing.xs + 1,
      marginTop: 2,
    },
    previewText: {
      flex: 1,
      lineHeight: 18,
    },
    thumbnail: {
      width: THUMBNAIL_SIZE,
      height: THUMBNAIL_SIZE,
      marginRight: spacing.xs,
    },
    dismissButton: {
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 2,
    },
  });
}

