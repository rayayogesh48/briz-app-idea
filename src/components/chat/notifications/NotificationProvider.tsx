import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../../theme/ThemeProvider';
import { InAppNotificationBanner } from './InAppNotificationBanner';
import type {
  InAppNotificationContextValue,
  InAppNotificationPayload,
} from './types';

const AUTO_DISMISS_MS = 5000;

const NotificationContext = createContext<InAppNotificationContextValue | null>(null);

export interface NotificationProviderProps extends PropsWithChildren {
  /** Optional callback when the user taps a notification to open the chat */
  onOpenConversation?: (conversationId: string) => void;
  /** Initial state for message preview privacy */
  defaultPreviewDisabled?: boolean;
  /** Initial reduced motion preference */
  defaultReducedMotion?: boolean;
}

export function NotificationProvider({
  children,
  onOpenConversation,
  defaultPreviewDisabled = false,
  defaultReducedMotion = false,
}: NotificationProviderProps) {
  const insets = useSafeAreaInsets();
  const { spacing } = useTheme();

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [previewDisabled, setPreviewDisabled] = useState(defaultPreviewDisabled);
  const [reducedMotion, setReducedMotion] = useState(defaultReducedMotion);

  const [current, setCurrent] = useState<InAppNotificationPayload | null>(null);
  const currentRef = useRef<InAppNotificationPayload | null>(null);
  const queueRef = useRef<InAppNotificationPayload[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInteractingRef = useRef(false);
  // A ref, so muting takes effect for notifications already queued without re-creating the callbacks.
  const mutedIdsRef = useRef(new Set<string>());

  const isConversationMuted = useCallback((conversationId: string) => mutedIdsRef.current.has(conversationId), []);
  const isSuppressed = useCallback(
    (payload: InAppNotificationPayload) => payload.isMuted === true || mutedIdsRef.current.has(payload.conversationId),
    [],
  );

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissCurrent = useCallback(() => {
    clearTimer();
    currentRef.current = null;
    setCurrent(null);
  }, [clearTimer]);

  const scheduleAutoDismiss = useCallback(() => {
    clearTimer();
    if (isInteractingRef.current) return;

    timerRef.current = setTimeout(() => {
      // Auto-dismiss current banner
      dismissCurrent();
    }, AUTO_DISMISS_MS);
  }, [clearTimer, dismissCurrent]);

  // Clean up auto-dismiss timer on unmount
  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  // When current notification clears, check queue for the next one
  useEffect(() => {
    if (current === null && queueRef.current.length > 0) {
      // Find the next eligible notification from the queue (skip if now viewing that chat)
      while (queueRef.current.length > 0) {
        const next = queueRef.current.shift()!;
        if (next.conversationId !== activeConversationId && !isSuppressed(next)) {
          currentRef.current = next;
          setCurrent(next);
          scheduleAutoDismiss();
          break;
        }
      }
    }
  }, [current, activeConversationId, isSuppressed, scheduleAutoDismiss]);

  const showNotification = useCallback(
    (payload: InAppNotificationPayload) => {
      // 1. Suppress if currently viewing this conversation
      if (activeConversationId !== null && payload.conversationId === activeConversationId) {
        return;
      }

      // 2. Suppress if chat is muted
      if (isSuppressed(payload)) {
        return;
      }

      const active = currentRef.current;

      // 3. If a banner is currently showing
      if (active !== null) {
        // Rapid message grouping: if it's the SAME conversation, group and update
        if (active.conversationId === payload.conversationId) {
          const mergedUnread = (active.unreadCount ?? 1) + 1;
          const updated: InAppNotificationPayload = {
            ...payload,
            id: payload.id,
            unreadCount: mergedUnread,
          };
          currentRef.current = updated;
          setCurrent(updated);
          // Reset 5s timer for the updated message
          scheduleAutoDismiss();
          return;
        }

        // Different conversation: check if already in queue to group there, or push to queue
        const existingQueuedIndex = queueRef.current.findIndex(
          (item) => item.conversationId === payload.conversationId
        );

        if (existingQueuedIndex >= 0) {
          const existing = queueRef.current[existingQueuedIndex];
          if (existing) {
            queueRef.current[existingQueuedIndex] = {
              ...payload,
              unreadCount: (existing.unreadCount ?? 1) + 1,
            };
          }
        } else {
          queueRef.current.push(payload);
        }
        return;
      }

      // 4. No current banner: display immediately
      currentRef.current = payload;
      setCurrent(payload);
      scheduleAutoDismiss();
    },
    [activeConversationId, isSuppressed, scheduleAutoDismiss]
  );

  const setConversationMuted = useCallback(
    (conversationId: string, muted: boolean) => {
      if (muted) mutedIdsRef.current.add(conversationId);
      else mutedIdsRef.current.delete(conversationId);
      // A banner already on screen for that chat goes away, and so does anything queued for it.
      if (!muted) return;
      queueRef.current = queueRef.current.filter((item) => item.conversationId !== conversationId);
      if (currentRef.current?.conversationId === conversationId) dismissCurrent();
    },
    [dismissCurrent],
  );

  const handleInteractionStart = useCallback(() => {
    isInteractingRef.current = true;
    clearTimer();
  }, [clearTimer]);

  const handleInteractionEnd = useCallback(() => {
    isInteractingRef.current = false;
    scheduleAutoDismiss();
  }, [scheduleAutoDismiss]);

  const handleBannerPress = useCallback(
    (conversationId: string) => {
      clearTimer();
      currentRef.current = null;
      setCurrent(null);
      onOpenConversation?.(conversationId);
    },
    [clearTimer, onOpenConversation]
  );

  const handleBannerDismiss = useCallback(() => {
    dismissCurrent();
  }, [dismissCurrent]);

  const contextValue: InAppNotificationContextValue = {
    showNotification,
    dismissCurrent,
    activeConversationId,
    setActiveConversationId,
    setConversationMuted,
    isConversationMuted,
    previewDisabled,
    setPreviewDisabled,
    reducedMotion,
    setReducedMotion,
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}

      {/* Floating overlay container that does not shift screen content */}
      {current ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.overlay,
            {
              top: Math.max(insets.top, 16) + spacing.xs,
              left: spacing.md,
              right: spacing.md,
            },
          ]}
        >
          <InAppNotificationBanner
            key={current.id}
            notification={current}
            onPress={handleBannerPress}
            onDismiss={handleBannerDismiss}
            onInteractionStart={handleInteractionStart}
            onInteractionEnd={handleInteractionEnd}
            previewDisabled={previewDisabled}
            reducedMotion={reducedMotion}
          />
        </View>
      ) : null}
    </NotificationContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
});

export function useInAppNotification(): InAppNotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useInAppNotification must be used within a NotificationProvider');
  }
  return context;
}
