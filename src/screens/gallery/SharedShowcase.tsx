import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ChatText,
  CommerceInfoNotice,
  ConnectionBanner,
  DeliveryStatus,
  ImageMessage,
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
  useThemedStyles,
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

/** Gallery page for the shared primitives, rendered directly rather than through `MessageRenderer`. */
export function SharedShowcase({ notify }: { notify: (text: string) => void }) {
  const styles = useThemedStyles(createStyles);
  const [menuOpen, setMenuOpen] = useState(false);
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
