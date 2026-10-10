import { ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  ChatText,
  ConversationIntro,
  MessageAvatar,
  MessageComposer,
  MessageRenderer,
  MessageRequestBar,
  useTheme,
  useThemedStyles,
  type ChatMessage,
  type ConversationSummary,
  type Theme,
} from '../..';

export interface DemoRequestChatProps {
  /** The request being read. The screen is closed when omitted. */
  conversation: ConversationSummary | undefined;
  onAccept: (conversation: ConversationSummary) => void;
  onDelete: (conversation: ConversationSummary) => void;
  onBlock: (conversation: ConversationSummary) => void;
  notify: (text: string) => void;
  topInset?: number;
  bottomInset?: number;
  onClose: () => void;
}

/**
 * A first-contact chat in the demo: the sender's messages can be read, but
 * the composer only appears once the request is accepted.
 */
export function DemoRequestChat({
  conversation,
  onAccept,
  onDelete,
  onBlock,
  notify,
  topInset = 0,
  bottomInset = 0,
  onClose,
}: DemoRequestChatProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState<ChatMessage[]>([]);

  if (!conversation) return null;
  const { participant } = conversation;

  const received: ChatMessage[] = [
    {
      id: `${conversation.id}-1`,
      type: 'text',
      senderId: participant.id,
      direction: 'incoming',
      createdAt: conversation.updatedAt,
      payload: { text: conversation.preview.text },
    },
    {
      id: `${conversation.id}-2`,
      type: 'text',
      senderId: participant.id,
      direction: 'incoming',
      createdAt: conversation.updatedAt,
      payload: { text: 'For bulk rates, message me on Viber: 9801234567.' },
    },
  ];

  const close = () => {
    setDraft('');
    setSent([]);
    onClose();
  };

  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <View style={[styles.screen, { paddingTop: topInset }]}>
        <View style={styles.header}>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Back to chats" style={styles.back}>
            <ArrowLeft size={22} color={colors.textPrimary} strokeWidth={2} />
          </Pressable>
          <MessageAvatar name={participant.name} uri={participant.avatarUri} size={36} />
          <View style={styles.headerText}>
            <ChatText variant="title" numberOfLines={1}>
              {participant.name}
            </ChatText>
            <ChatText variant="bodyXSmall" color="textSecondary">
              {conversation.isRequest ? 'Message request' : 'Request accepted'}
            </ChatText>
          </View>
        </View>

        <ScrollView style={styles.fill} contentContainerStyle={styles.messages}>
          <ConversationIntro
            user={{ participant, role: 'seller', memberSince: 'June 2026' }}
            onReadSafety={() => notify('Open the Deal Safely guidelines')}
          />
          {[...received, ...sent].map((message) => (
            <MessageRenderer
              key={message.id}
              message={message}
              sender={participant}
              onAction={(action) => {
                if (action.type === 'report-message') notify('Report this message');
              }}
            />
          ))}
        </ScrollView>

        {conversation.isRequest ? (
          <MessageRequestBar
            name={participant.name}
            bottomInset={bottomInset}
            onAccept={() => onAccept(conversation)}
            onDelete={() => {
              onDelete(conversation);
              close();
            }}
            onBlock={() => {
              onBlock(conversation);
              close();
            }}
          />
        ) : (
          <MessageComposer
            value={draft}
            onChangeText={setDraft}
            bottomInset={bottomInset}
            onSubmit={() => {
              const text = draft.trim();
              if (!text) return;
              setSent((current) => [
                ...current,
                {
                  id: `${conversation.id}-sent-${current.length}`,
                  type: 'text',
                  senderId: 'me',
                  direction: 'outgoing',
                  createdAt: new Date().toISOString(),
                  deliveryStatus: 'sent',
                  payload: { text },
                },
              ]);
              setDraft('');
            }}
          />
        )}
      </View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.background },
    fill: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingEnd: theme.spacing.xl,
      paddingVertical: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    back: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerText: { flex: 1 },
    messages: { paddingBottom: theme.spacing.xl },
  });
