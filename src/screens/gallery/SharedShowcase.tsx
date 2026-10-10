import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ChatText,
  CommerceInfoNotice,
  ConnectionBanner,
  DeliveryStatus,
  ImageMessage,
  InAppNotificationBanner,
  MediaCaption,
  MessageActionButton,
  MessageActions,
  MessageAvatar,
  MessageBubble,
  MessageDivider,
  MessageFooter,
  MessageHeader,
  MessageReactions,
  MessageTimestamp,
  PinnedMessageBar,
  QuickReplies,
  ScrollToBottomButton,
  TypingIndicator,
  PriceComparison,
  ReplyPreview,
  ScheduleInfo,
  StatusBadge,
  TextBubble,
  toggleReaction,
  useInAppNotification,
  useThemedStyles,
  type InAppNotificationPayload,
  type MessageDeliveryStatus,
  type Reaction,
  type Theme,
  type Tone,
} from '../..';
import { MAYA, npr, photo } from '../../mocks/fixtures';

const DELIVERY_STATES: readonly MessageDeliveryStatus[] = ['sending', 'sent', 'delivered', 'read', 'failed'];
const TONES: readonly Tone[] = ['neutral', 'primary', 'success', 'warning', 'danger'];
const SAMPLE_TIME = '2026-08-31T09:34:00';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ChatText variant="titleSmall">{title}</ChatText>
        {description ? (
          <ChatText variant="bodyXSmall" color="textSecondary">
            {description}
          </ChatText>
        ) : null}
      </View>
      <View style={styles.stage}>{children}</View>
    </View>
  );
}

const SPECIMEN_TEXT: InAppNotificationPayload = {
  id: 'notif-spec-1',
  conversationId: 'conv-maya',
  sender: MAYA,
  previewKind: 'text',
  text: 'Hey! Are you still picking up the sourdough bread today?',
  timestamp: 'Now',
};

const SPECIMEN_PHOTO: InAppNotificationPayload = {
  id: 'notif-spec-2',
  conversationId: 'conv-himal',
  sender: { id: 'himal', name: 'Himal Electronics', avatarUri: 'https://i.pravatar.cc/120?img=12' },
  previewKind: 'photo',
  text: 'Sent a photo',
  attachmentThumbnailUri: 'https://picsum.photos/id/1018/160/160',
  timestamp: 'Now',
};

const SPECIMEN_VOICE: InAppNotificationPayload = {
  id: 'notif-spec-3',
  conversationId: 'conv-pooja',
  sender: { id: 'pooja', name: 'Pooja Gadgets', avatarUri: 'https://i.pravatar.cc/120?img=32' },
  previewKind: 'voice',
  durationMs: 24000,
  timestamp: 'Now',
};

const SPECIMEN_ORDER: InAppNotificationPayload = {
  id: 'notif-spec-4',
  conversationId: 'conv-kanti',
  sender: { id: 'kanti', name: 'Kantipur Audio', avatarUri: 'https://i.pravatar.cc/120?img=5' },
  previewKind: 'order',
  orderStatusText: 'Your order is ready for pickup',
  attachmentThumbnailUri: 'https://picsum.photos/id/1025/160/160',
  timestamp: 'Now',
};

const SPECIMEN_GROUP: InAppNotificationPayload = {
  id: 'notif-spec-5',
  conversationId: 'conv-bakers',
  sender: MAYA,
  group: { id: 'bakers', name: 'Briz Bakers' },
  previewKind: 'text',
  text: 'Just pulled a fresh batch of sourdough out of the oven!',
  unreadCount: 3,
  timestamp: 'Now',
};

/** Gallery page for the shared primitives, rendered directly rather than through `MessageRenderer`. */
export function SharedShowcase({ notify }: { notify: (text: string) => void }) {
  const styles = useThemedStyles(createStyles);
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    showNotification,
    previewDisabled,
    setPreviewDisabled,
    reducedMotion,
    setReducedMotion,
  } = useInAppNotification();
  const [reactions, setReactions] = useState<Reaction[]>([
    { emoji: '👍', count: 3, reactedByMe: true },
    { emoji: '❤️', count: 1 },
    { emoji: '😂', count: 2 },
  ]);

  return (
    <View>
      <Section title="MessageBubble · MessageTail" description="12pt corners with a 4pt bottom corner on the sender side (radius.bubble / radius.bubbleJoin). The tail is opt-in.">
        <View style={styles.bubbles}>
          <MessageBubble direction="incoming">
            <TextBubble text="Incoming · single" />
          </MessageBubble>
          <MessageBubble direction="incoming" groupPosition="middle">
            <TextBubble text="Incoming · middle" />
          </MessageBubble>
          <View style={styles.end}>
            <MessageBubble direction="outgoing">
              <TextBubble text="Outgoing · single" />
            </MessageBubble>
          </View>
          <View style={styles.end}>
            <MessageBubble direction="outgoing" showTail>
              <TextBubble text="Outgoing · with tail" />
            </MessageBubble>
          </View>
        </View>
      </Section>

      <Section title="DeliveryStatus · MessageTimestamp" description="Each status has its own glyph and label.">
        <View style={styles.wrap}>
          {DELIVERY_STATES.map((status) => (
            <View key={status} style={styles.labelled}>
              <DeliveryStatus status={status} />
              <ChatText variant="bodyXSmall" color="textSecondary">
                {status}
              </ChatText>
            </View>
          ))}
        </View>
        <View style={styles.wrap}>
          <MessageTimestamp value={SAMPLE_TIME} />
          <MessageTimestamp value={SAMPLE_TIME} edited />
        </View>
      </Section>

      <Section title="MessageFooter">
        <MessageFooter direction="incoming" createdAt={SAMPLE_TIME} />
        <MessageFooter direction="outgoing" createdAt={SAMPLE_TIME} deliveryStatus="read" />
        <MessageFooter
          direction="outgoing"
          createdAt={SAMPLE_TIME}
          deliveryStatus="failed"
          onRetry={() => notify('Retry sending')}
        />
      </Section>

      <Section title="MessageReactions" description="Tap a pill to add or remove your reaction.">
        <View style={styles.reactions}>
          <MessageReactions
            reactions={reactions}
            onToggle={(emoji) => setReactions((current) => toggleReaction(current, emoji))}
          />
        </View>
      </Section>

      <Section title="MessageHeader · ReplyPreview">
        <View style={styles.padded}>
          <MessageHeader senderName="Maya Shrestha" forwardedFrom="Arjun Karki" />
          <ReplyPreview
            reply={{ messageId: 'x', senderName: 'Maya Shrestha', preview: 'Could you do Rs. 300 for the cable?' }}
            onPress={() => notify('Navigate to original message')}
          />
          <ReplyPreview
            tone="success"
            reply={{
              messageId: 'y',
              senderName: 'Downtown Electronics',
              preview: 'Photo',
              thumbnailUri: photo('briz-cable', 120, 120).uri,
            }}
            onDismiss={() => notify('Dismiss reply')}
          />
        </View>
      </Section>

      <Section title="MessageAvatar">
        <View style={styles.wrap}>
          <MessageAvatar name={MAYA.name} uri={MAYA.avatarUri} size={40} />
          <MessageAvatar name="Arjun Karki" size={40} />
          <MessageAvatar name="Briz" />
        </View>
      </Section>

      <Section title="StatusBadge" description="Tones in both sizes.">
        <View style={styles.wrap}>
          {TONES.map((tone) => (
            <StatusBadge key={tone} label={tone} tone={tone} />
          ))}
        </View>
        <View style={styles.wrap}>
          {TONES.map((tone) => (
            <StatusBadge key={tone} label={tone} tone={tone} size="sm" />
          ))}
        </View>
      </Section>

      <Section
        title="MessageActionButton"
        description="Variants, then states. Async handlers show loading, then success or error, and ignore repeat taps."
      >
        <View style={styles.bubbles}>
          <MessageBubble direction="incoming" padding="card" fullWidth showTail={false}>
            <View style={styles.buttons}>
              <MessageActionButton label="Primary" variant="primary" onPress={() => notify('Primary pressed')} />
              <MessageActionButton label="Secondary" variant="secondary" onPress={() => notify('Secondary pressed')} />
              <MessageActionButton label="Danger" variant="danger" onPress={() => notify('Danger pressed')} />
              <MessageActionButton label="Danger ghost" variant="dangerGhost" onPress={() => notify('Ghost pressed')} />
            </View>
          </MessageBubble>
          <View style={styles.end}>
            <MessageBubble direction="outgoing" padding="card" fullWidth showTail={false}>
              <View style={styles.buttons}>
                <MessageActionButton label="Async success" variant="primary" onPress={() => wait(1200)} />
                <MessageActionButton
                  label="Async failure"
                  variant="secondary"
                  onPress={() => wait(1200).then(() => Promise.reject(new Error('Simulated failure')))}
                />
                <MessageActionButton label="Loading" variant="secondary" loading />
                <MessageActionButton label="Disabled" variant="primary" disabled />
              </View>
            </MessageBubble>
          </View>
        </View>
      </Section>

      <Section title="MessageDivider">
        <MessageDivider label="Today" />
        <MessageDivider label="3 unread messages" variant="line" tone="primary" />
      </Section>

      <Section title="Content states · MediaCaption" description="Loading and error placeholders reserve the image's layout.">
        <View style={styles.bubbles}>
          <MessageBubble direction="incoming" padding="media">
            <ImageMessage image={photo('briz-state', 800, 500)} forcedState="loading" caption="Loading state" />
          </MessageBubble>
          <View style={styles.end}>
            <MessageBubble direction="outgoing" padding="media">
              <ImageMessage image={photo('briz-state', 800, 500)} forcedState="error" />
              <MediaCaption text="Error state" />
            </MessageBubble>
          </View>
        </View>
      </Section>

      <Section title="Commerce sections" description="PriceComparison, ScheduleInfo and CommerceInfoNotice on their own.">
        <View style={styles.padded}>
          <PriceComparison quantity={1} unitPrice={npr(350)} proposedUnitPrice={npr(300)} />
          <PriceComparison quantity={2} unitPrice={npr(1200)} />
          <ScheduleInfo schedule={{ label: 'Customer wants pickup at', value: 'Aug 31 · 10:30 – 11:00 AM' }} tone="primary" />
          <ScheduleInfo schedule={{ value: 'Be there today at 10:30–11:00 AM' }} variant="inline" tone="success" />
          <CommerceInfoNotice text="Coordinate payment with the customer yourself." />
        </View>
      </Section>

      <Section title="TypingIndicator" description="Shown at the end of the conversation while the other side is typing.">
        <TypingIndicator sender={MAYA} showAvatar />
      </Section>

      <Section title="PinnedMessageBar · ConnectionBanner" description="Bars that sit under the chat header.">
        <PinnedMessageBar
          preview="Order Confirmed #12"
          onPress={() => notify('Jump to the pinned message')}
          onUnpin={() => notify('Unpin')}
        />
        <ConnectionBanner status="offline" />
        <ConnectionBanner status="connecting" />
        <ConnectionBanner status="restored" />
      </Section>

      <Section title="QuickReplies" description="One-tap suggested replies above the composer.">
        <QuickReplies
          replies={['Yes, it’s in stock.', 'Your order is ready for pickup.', 'We’re open until 7 PM.']}
          onSelect={(reply) => notify(`Quick reply: ${reply}`)}
        />
      </Section>

      <Section title="ScrollToBottomButton" description="Appears when scrolled up; the badge counts messages that arrived meanwhile.">
        <View style={styles.scrollButtons}>
          <View style={styles.scrollButtonSlot}>
            <ScrollToBottomButton visible onPress={() => notify('Scroll to latest')} />
          </View>
          <View style={styles.scrollButtonSlot}>
            <ScrollToBottomButton visible unseenCount={3} onPress={() => notify('Scroll to latest')} />
          </View>
        </View>
      </Section>

      <Section title="MessageActions" description="The long-press popover, centred here because it has no bubble to anchor to. Long-press any message in the other tabs to open it in context.">
        <View style={styles.padded}>
          <MessageActionButton label="Open action menu" variant="primary" onPress={() => setMenuOpen(true)} />
        </View>
      </Section>

      <Section
        title="In-App Banner · Chat / Notifications / In-App Banner"
        description="Instagram-style notification banner. Slides down below top safe area, auto-dismisses in 5s (pausing on touch), swipe up to dismiss, groups rapid messages, and queues multi-chat incoming messages."
      >
        <View style={styles.padded}>
          <ChatText variant="labelMedium" color="textPrimary">Interactive Live Triggers (Test Floating Overlay)</ChatText>
          <View style={styles.buttons}>
            <View style={styles.wrap}>
              <MessageActionButton
                label="Trigger Text Message"
                variant="primary"
                onPress={() => {
                  showNotification(SPECIMEN_TEXT);
                  notify('Triggered text notification banner');
                }}
              />
              <MessageActionButton
                label="Trigger Photo with Thumbnail"
                variant="secondary"
                onPress={() => {
                  showNotification(SPECIMEN_PHOTO);
                  notify('Triggered photo banner with thumbnail');
                }}
              />
              <MessageActionButton
                label="Trigger Voice (0:24)"
                variant="secondary"
                onPress={() => {
                  showNotification(SPECIMEN_VOICE);
                  notify('Triggered voice message banner');
                }}
              />
              <MessageActionButton
                label="Trigger Order Update"
                variant="primary"
                onPress={() => {
                  showNotification(SPECIMEN_ORDER);
                  notify('Triggered order update banner');
                }}
              />
              <MessageActionButton
                label="Trigger Group Attribution"
                variant="secondary"
                onPress={() => {
                  showNotification(SPECIMEN_GROUP);
                  notify('Triggered group banner with unread badge');
                }}
              />
              <MessageActionButton
                label="Trigger 3 Rapid Messages (Test Grouping)"
                variant="primary"
                onPress={() => {
                  showNotification({
                    id: 'rapid-1',
                    conversationId: 'conv-sagar',
                    sender: { id: 'sagar', name: 'Sagar Mobile Hub' },
                    previewKind: 'text',
                    text: 'Hello, checking on your order!',
                  });
                  setTimeout(() => {
                    showNotification({
                      id: 'rapid-2',
                      conversationId: 'conv-sagar',
                      sender: { id: 'sagar', name: 'Sagar Mobile Hub' },
                      previewKind: 'text',
                      text: 'We also have the screen protector available.',
                    });
                  }, 600);
                  setTimeout(() => {
                    showNotification({
                      id: 'rapid-3',
                      conversationId: 'conv-sagar',
                      sender: { id: 'sagar', name: 'Sagar Mobile Hub' },
                      previewKind: 'text',
                      text: 'Let us know if you want us to add it.',
                    });
                  }, 1200);
                  notify('Triggered 3 rapid messages from Sagar (grouped)');
                }}
              />
              <MessageActionButton
                label="Trigger Queue (2 Senders)"
                variant="secondary"
                onPress={() => {
                  showNotification(SPECIMEN_PHOTO);
                  setTimeout(() => {
                    showNotification(SPECIMEN_VOICE);
                  }, 400);
                  notify('Triggered 2 senders (Himal then Pooja in queue)');
                }}
              />
              <MessageActionButton
                label="Trigger Muted Chat (Suppressed)"
                variant="danger"
                onPress={() => {
                  showNotification({
                    id: 'muted-1',
                    conversationId: 'conv-pooja',
                    sender: { id: 'pooja', name: 'Pooja Gadgets' },
                    previewKind: 'text',
                    text: 'This chat is muted, so this banner should not show!',
                    isMuted: true,
                  });
                  notify('Sent muted chat notification (suppressed)');
                }}
              />
            </View>

            <View style={styles.wrap}>
              <MessageActionButton
                label={previewDisabled ? 'Privacy Preview: Masked ("New message")' : 'Privacy Preview: Full Content'}
                variant={previewDisabled ? 'danger' : 'secondary'}
                onPress={() => {
                  setPreviewDisabled(!previewDisabled);
                  notify(previewDisabled ? 'Full previews enabled' : 'Privacy previews masked');
                }}
              />
              <MessageActionButton
                label={reducedMotion ? 'Motion: Reduced (Fade only)' : 'Motion: Spring Slide'}
                variant={reducedMotion ? 'danger' : 'secondary'}
                onPress={() => {
                  setReducedMotion(!reducedMotion);
                  notify(reducedMotion ? 'Spring animations active' : 'Reduced motion active');
                }}
              />
            </View>
          </View>

          <ChatText variant="labelMedium" color="textPrimary" style={{ marginTop: 16 }}>
            Design System Specimen Previews
          </ChatText>
          <View style={{ gap: 12 }}>
            <InAppNotificationBanner
              notification={SPECIMEN_TEXT}
              onPress={() => notify('Tapped Text Banner')}
              onDismiss={() => notify('Dismissed Text Banner')}
            />
            <InAppNotificationBanner
              notification={SPECIMEN_PHOTO}
              onPress={() => notify('Tapped Photo Banner')}
              onDismiss={() => notify('Dismissed Photo Banner')}
            />
            <InAppNotificationBanner
              notification={SPECIMEN_VOICE}
              onPress={() => notify('Tapped Voice Banner')}
              onDismiss={() => notify('Dismissed Voice Banner')}
            />
            <InAppNotificationBanner
              notification={SPECIMEN_ORDER}
              onPress={() => notify('Tapped Order Banner')}
              onDismiss={() => notify('Dismissed Order Banner')}
            />
            <InAppNotificationBanner
              notification={SPECIMEN_GROUP}
              onPress={() => notify('Tapped Group Banner')}
              onDismiss={() => notify('Dismissed Group Banner')}
            />
            <InAppNotificationBanner
              notification={SPECIMEN_TEXT}
              previewDisabled
              onPress={() => notify('Tapped Hidden Preview Banner')}
              onDismiss={() => notify('Dismissed Hidden Banner')}
            />
          </View>
        </View>
      </Section>

      <MessageActions
        visible={menuOpen}
        actions={['reply', 'forward', 'copy', 'edit', 'delete']}
        selectedEmojis={['👍']}
        onSelectAction={(action) => {
          setMenuOpen(false);
          notify(`Menu action: ${action}`);
        }}
        onSelectReaction={(emoji) => {
          setMenuOpen(false);
          notify(`Reaction: ${emoji}`);
        }}
        onClose={() => setMenuOpen(false)}
      />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: { marginBottom: theme.spacing.xxl },
    sectionHeader: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.md, gap: theme.spacing.xxs },
    stage: {
      backgroundColor: theme.colors.background,
      borderTopWidth: theme.layout.borderWidth,
      borderBottomWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      paddingVertical: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    bubbles: { paddingHorizontal: theme.spacing.xl, gap: theme.spacing.md, alignItems: 'flex-start' },
    end: { alignSelf: 'flex-end' },
    wrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
    },
    labelled: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
    padded: { paddingHorizontal: theme.spacing.xl, gap: theme.spacing.lg },
    reactions: { paddingTop: theme.spacing.sm, paddingHorizontal: theme.spacing.md },
    buttons: { gap: theme.spacing.md },
    scrollButtons: { flexDirection: 'row', height: 64 },
    scrollButtonSlot: { width: 80, height: 64 },
  });
