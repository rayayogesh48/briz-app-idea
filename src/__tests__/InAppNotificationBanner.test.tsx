import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactElement } from 'react';
import { Pressable, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  InAppNotificationBanner,
  NotificationProvider,
  formatNotificationPreview,
  useInAppNotification,
  type InAppNotificationPayload,
} from '../components/chat/notifications';
import { ThemeProvider } from '../theme/ThemeProvider';
import { lightTheme } from '../theme/theme';

const MOCK_SENDER = { id: 's1', name: 'Maya Patel' };
const MOCK_GROUP = { id: 'g1', name: 'Briz Bakers' };

const BASE_PAYLOAD: InAppNotificationPayload = {
  id: 'notif-1',
  conversationId: 'conv-1',
  sender: MOCK_SENDER,
  previewKind: 'text',
  text: 'Hello from Maya!',
  timestamp: 'Now',
};

const initialMetrics = {
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
  frame: { x: 0, y: 0, width: 390, height: 844 },
};

async function renderWithTheme(component: ReactElement) {
  return await render(
    <GestureHandlerRootView>
      <SafeAreaProvider initialMetrics={initialMetrics}>
        <ThemeProvider theme={lightTheme}>{component}</ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

describe('formatNotificationPreview', () => {
  it('formats standard text previews correctly', () => {
    const res = formatNotificationPreview(BASE_PAYLOAD);
    expect(res.title).toBe('Maya Patel');
    expect(res.previewText).toBe('Hello from Maya!');
    expect(res.timeLabel).toBe('Now');
    expect(res.unreadCount).toBeUndefined();
  });

  it('formats group attribution correctly', () => {
    const res = formatNotificationPreview({
      ...BASE_PAYLOAD,
      group: MOCK_GROUP,
    });
    expect(res.title).toBe('Maya Patel in Briz Bakers');
  });

  it('formats photo messages with fallback or text', () => {
    const resPhoto = formatNotificationPreview({
      ...BASE_PAYLOAD,
      previewKind: 'photo',
      text: undefined,
      attachmentThumbnailUri: 'https://example.com/photo.jpg',
    });
    expect(resPhoto.previewText).toBe('Sent a photo');
    expect(resPhoto.thumbnailUri).toBe('https://example.com/photo.jpg');
    expect(resPhoto.icon).toBeDefined();

    const resWithCaption = formatNotificationPreview({
      ...BASE_PAYLOAD,
      previewKind: 'photo',
      text: 'Check out the bread',
    });
    expect(resWithCaption.previewText).toBe('Check out the bread');
  });

  it('formats multi-photo messages with count', () => {
    const res = formatNotificationPreview({
      ...BASE_PAYLOAD,
      previewKind: 'multi_photo',
      attachmentCount: 4,
    });
    expect(res.previewText).toBe('Sent 4 photos');
    expect(res.icon).toBeDefined();
  });

  it('formats video messages', () => {
    const res = formatNotificationPreview({
      ...BASE_PAYLOAD,
      previewKind: 'video',
      text: undefined,
    });
    expect(res.previewText).toBe('Sent a video');
    expect(res.icon).toBeDefined();
  });

  it('formats voice messages with duration', () => {
    const res = formatNotificationPreview({
      ...BASE_PAYLOAD,
      previewKind: 'voice',
      durationMs: 24000,
    });
    expect(res.previewText).toBe('Voice message · 0:24');
    expect(res.icon).toBeDefined();
  });

  it('formats document messages with file name', () => {
    const res = formatNotificationPreview({
      ...BASE_PAYLOAD,
      previewKind: 'file',
      fileName: 'invoice-902.pdf',
    });
    expect(res.previewText).toBe('Document · invoice-902.pdf');
    expect(res.icon).toBeDefined();
  });

  it('formats order updates with status text', () => {
    const res = formatNotificationPreview({
      ...BASE_PAYLOAD,
      previewKind: 'order',
      orderStatusText: 'Your order is ready for pickup',
    });
    expect(res.previewText).toBe('Your order is ready for pickup');
    expect(res.icon).toBeDefined();
  });

  it('masks preview to "New message" when previewDisabled is true', () => {
    const res = formatNotificationPreview(BASE_PAYLOAD, true);
    expect(res.previewText).toBe('New message');
  });

  it('includes unreadCount badge only when count > 1', () => {
    const resSingle = formatNotificationPreview({ ...BASE_PAYLOAD, unreadCount: 1 });
    expect(resSingle.unreadCount).toBeUndefined();

    const resMultiple = formatNotificationPreview({ ...BASE_PAYLOAD, unreadCount: 3 });
    expect(resMultiple.unreadCount).toBe(3);
  });
});

describe('InAppNotificationBanner', () => {
  it('renders title, timestamp, and message preview', async () => {
    await renderWithTheme(<InAppNotificationBanner notification={BASE_PAYLOAD} />);

    expect(screen.getByText('Maya Patel')).toBeTruthy();
    expect(screen.getByText('Now')).toBeTruthy();
    expect(screen.getByText('Hello from Maya!')).toBeTruthy();
  });

  it('renders unread count badge when count is greater than 1', async () => {
    await renderWithTheme(<InAppNotificationBanner notification={{ ...BASE_PAYLOAD, unreadCount: 3 }} />);
    expect(screen.getByText('+3')).toBeTruthy();
  });

  it('renders thumbnail when thumbnail URI is provided', async () => {
    await renderWithTheme(
      <InAppNotificationBanner
        notification={{
          ...BASE_PAYLOAD,
          previewKind: 'photo',
          attachmentThumbnailUri: 'https://example.com/thumb.jpg',
        }}
      />
    );
    expect(screen.getByLabelText('Attachment preview')).toBeTruthy();
  });

  it('fires onPress with conversation ID when banner is tapped', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<InAppNotificationBanner notification={BASE_PAYLOAD} onPress={onPress} />);

    const bannerButton = screen.getByLabelText(/Notification from Maya Patel/);
    fireEvent.press(bannerButton);
    expect(onPress).toHaveBeenCalledWith('conv-1');
  });

  it('fires onDismiss when accessible close button is tapped', async () => {
    const onDismiss = jest.fn();
    await renderWithTheme(<InAppNotificationBanner notification={BASE_PAYLOAD} onDismiss={onDismiss} />);

    const closeButton = screen.getByLabelText('Dismiss notification');
    fireEvent.press(closeButton);
    expect(onDismiss).toHaveBeenCalled();
  });

  it('renders masked preview when previewDisabled is true', async () => {
    await renderWithTheme(<InAppNotificationBanner notification={BASE_PAYLOAD} previewDisabled />);

    expect(screen.getByText('New message')).toBeTruthy();
    expect(screen.queryByText('Hello from Maya!')).toBeNull();
  });
});

describe('NotificationProvider', () => {
  function TestConsumer({
    onTrigger,
  }: {
    onTrigger?: (ctx: ReturnType<typeof useInAppNotification>) => void;
  }) {
    const ctx = useInAppNotification();
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => onTrigger?.(ctx)}
      >
        <Text>Trigger Action</Text>
      </Pressable>
    );
  }

  it('presents banner when showNotification is called', async () => {
    await renderWithTheme(
      <NotificationProvider>
        <TestConsumer
          onTrigger={(ctx) => {
            ctx.showNotification(BASE_PAYLOAD);
          }}
        />
      </NotificationProvider>
    );

    fireEvent.press(screen.getByText('Trigger Action'));

    expect(await screen.findByText('Maya Patel')).toBeTruthy();
    expect(await screen.findByText('Hello from Maya!')).toBeTruthy();
  });

  it('suppresses notification when conversation is currently active', async () => {
    await renderWithTheme(
      <NotificationProvider>
        <TestConsumer
          onTrigger={(ctx) => {
            ctx.setActiveConversationId('conv-1');
            ctx.showNotification(BASE_PAYLOAD);
          }}
        />
      </NotificationProvider>
    );

    fireEvent.press(screen.getByText('Trigger Action'));

    expect(screen.queryByText('Hello from Maya!')).toBeNull();
  });

  it('suppresses banners for a conversation muted through the provider', async () => {
    await renderWithTheme(
      <NotificationProvider>
        <TestConsumer
          onTrigger={(ctx) => {
            ctx.setConversationMuted(BASE_PAYLOAD.conversationId, true);
            ctx.showNotification(BASE_PAYLOAD);
          }}
        />
      </NotificationProvider>
    );

    fireEvent.press(screen.getByText('Trigger Action'));

    expect(screen.queryByText('Hello from Maya!')).toBeNull();
  });

  it('shows banners again once the conversation is unmuted', async () => {
    await renderWithTheme(
      <NotificationProvider>
        <TestConsumer
          onTrigger={(ctx) => {
            ctx.setConversationMuted(BASE_PAYLOAD.conversationId, true);
            ctx.setConversationMuted(BASE_PAYLOAD.conversationId, false);
            ctx.showNotification(BASE_PAYLOAD);
          }}
        />
      </NotificationProvider>
    );

    fireEvent.press(screen.getByText('Trigger Action'));

    expect(await screen.findByText('Hello from Maya!')).toBeTruthy();
  });

  it('suppresses notification when chat is muted', async () => {
    await renderWithTheme(
      <NotificationProvider>
        <TestConsumer
          onTrigger={(ctx) => {
            ctx.showNotification({ ...BASE_PAYLOAD, isMuted: true });
          }}
        />
      </NotificationProvider>
    );

    fireEvent.press(screen.getByText('Trigger Action'));

    expect(screen.queryByText('Hello from Maya!')).toBeNull();
  });

  it('groups rapid messages from the same conversation and increments count', async () => {
    await renderWithTheme(
      <NotificationProvider>
        <TestConsumer
          onTrigger={(ctx) => {
            ctx.showNotification(BASE_PAYLOAD);
            ctx.showNotification({
              ...BASE_PAYLOAD,
              id: 'notif-2',
              text: 'Second rapid message!',
            });
          }}
        />
      </NotificationProvider>
    );

    fireEvent.press(screen.getByText('Trigger Action'));

    expect(await screen.findByText('Second rapid message!')).toBeTruthy();
    expect(screen.queryByText('Hello from Maya!')).toBeNull();
    expect(await screen.findByText('+2')).toBeTruthy();
  });

  it('queues messages from different conversations and presents next upon dismiss', async () => {
    await renderWithTheme(
      <NotificationProvider>
        <TestConsumer
          onTrigger={(ctx) => {
            ctx.showNotification(BASE_PAYLOAD);
            ctx.showNotification({
              id: 'notif-other',
              conversationId: 'conv-other',
              sender: { id: 's2', name: 'Arjun Karki' },
              previewKind: 'text',
              text: 'Invoice is attached',
            });
          }}
        />
      </NotificationProvider>
    );

    fireEvent.press(screen.getByText('Trigger Action'));

    expect(await screen.findByText('Maya Patel')).toBeTruthy();
    expect(screen.queryByText('Arjun Karki')).toBeNull();

    // Dismiss current banner
    fireEvent.press(screen.getByLabelText('Dismiss notification'));

    // Next queued banner should now appear
    expect(await screen.findByText('Arjun Karki')).toBeTruthy();
    expect(await screen.findByText('Invoice is attached')).toBeTruthy();
  });
});
