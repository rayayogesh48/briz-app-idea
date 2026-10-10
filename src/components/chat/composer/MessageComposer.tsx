import { Check, Mic, Pencil, Plus, Send, Smile, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { Participant, ReplyReference } from '../../../types/messages';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { ReplyPreview } from '../shared/ReplyPreview';
import { AttachmentMenu } from './AttachmentMenu';
import { DEFAULT_ATTACHMENT_OPTIONS, type AttachmentOptionId } from './attachmentOptions';
import { ComposerAutocomplete, type AutocompleteMode } from './ComposerAutocomplete';
import { VoiceRecorderBar, type VoiceRecording } from './VoiceRecorderBar';

export interface MessageComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  /** Sends the text, or saves it while editing. */
  onSubmit: () => void;
  placeholder?: string;

  /** Message being replied to, shown above the input. */
  replyTo?: ReplyReference;
  onCancelReply?: () => void;
  /** True while editing an existing message. Attach and voice are hidden. */
  isEditing?: boolean;
  onCancelEdit?: () => void;

  /** Shows the attach button. Called with the chosen option; open your picker here. */
  onAttach?: (option: AttachmentOptionId) => void;
  /** Attach-menu entries, in order. Defaults to all of them. */
  attachmentOptions?: readonly AttachmentOptionId[];
  /** Shows the microphone while the input is empty. Called when a recording is sent. */
  onSendVoice?: (recording: VoiceRecording) => void;

  /** Opens full emoji picker. */
  onOpenEmojiPicker?: () => void;
  /** Contacts/participants for @mention autocomplete. */
  participants?: readonly Participant[];
  /** Hashtags for #tag autocomplete. */
  hashtags?: readonly string[];

  /** Bottom safe-area inset. */
  bottomInset?: number;
}

// A web <textarea> defaults to two rows; `rows` isn't part of the native TextInput props.
const webInputProps = Platform.OS === 'web' ? { rows: 1 } : {};

/**
 * Message input bar: attach menu, multiline text, and a trailing button that
 * is a microphone while the input is empty and "send" once there is text.
 * Reply and edit context appear above the input. Sends on the button, not on
 * return, so multiline works.
 */
export function MessageComposer({
  value,
  onChangeText,
  onSubmit,
  placeholder = 'Message',
  replyTo,
  onCancelReply,
  isEditing = false,
  onCancelEdit,
  onAttach,
  attachmentOptions = DEFAULT_ATTACHMENT_OPTIONS,
  onSendVoice,
  onOpenEmojiPicker,
  participants,
  hashtags,
  bottomInset = 0,
}: MessageComposerProps) {
  const { colors, spacing } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [menuOpen, setMenuOpen] = useState(false);
  const [recording, setRecording] = useState(false);

  const hasText = value.trim().length > 0;
  const showsAttach = onAttach !== undefined && !isEditing && attachmentOptions.length > 0;
  const showsMic = onSendVoice !== undefined && !isEditing && !hasText;
  const SubmitIcon = isEditing ? Check : Send;

  const { autocompleteMode, autocompleteQuery } = useMemo(() => {
    const lastWord = value.split(/\s+/).pop() ?? '';
    if (lastWord.startsWith('@')) {
      return { autocompleteMode: 'mention' as AutocompleteMode, autocompleteQuery: lastWord.slice(1) };
    }
    if (lastWord.startsWith('#')) {
      return { autocompleteMode: 'hashtag' as AutocompleteMode, autocompleteQuery: lastWord.slice(1) };
    }
    return { autocompleteMode: null as AutocompleteMode, autocompleteQuery: '' };
  }, [value]);

  const handleSelectMention = (p: Participant) => {
    const words = value.split(/\s+/);
    words.pop();
    const prefix = words.length > 0 ? `${words.join(' ')} ` : '';
    onChangeText(`${prefix}@${p.name} `);
  };

  const handleSelectHashtag = (tag: string) => {
    const words = value.split(/\s+/);
    words.pop();
    const prefix = words.length > 0 ? `${words.join(' ')} ` : '';
    onChangeText(`${prefix}#${tag} `);
  };

  const startRecording = () => {
    triggerHaptic('impact');
    setRecording(true);
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(bottomInset, spacing.md) }]}>
      <ComposerAutocomplete
        mode={autocompleteMode}
        query={autocompleteQuery}
        participants={participants}
        hashtags={hashtags}
        onSelectMention={handleSelectMention}
        onSelectHashtag={handleSelectHashtag}
      />

      {isEditing ? (
        <View style={styles.context}>
          <Pencil size={16} color={colors.accentPrimary} strokeWidth={2} />
          <ChatText variant="labelMedium" color="accentPrimary" style={styles.contextText}>
            Editing message
          </ChatText>
          <Pressable onPress={onCancelEdit} hitSlop={12} accessibilityRole="button" accessibilityLabel="Cancel editing">
            <X size={18} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>
        </View>
      ) : null}
      {replyTo && !isEditing ? <ReplyPreview reply={replyTo} onDismiss={onCancelReply} /> : null}

      {recording && onSendVoice ? (
        <VoiceRecorderBar
          onCancel={() => setRecording(false)}
          onSend={(result) => {
            setRecording(false);
            onSendVoice(result);
          }}
        />
      ) : (
        <View style={styles.row}>
          {showsAttach ? (
            <Pressable
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Add attachment"
              accessibilityState={{ expanded: menuOpen }}
              testID="composer-attach"
              style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
            >
              <Plus size={24} color={colors.textPrimary} strokeWidth={1.75} />
            </Pressable>
          ) : null}

          {onOpenEmojiPicker ? (
            <Pressable
              onPress={() => {
                triggerHaptic('selection');
                onOpenEmojiPicker();
              }}
              accessibilityRole="button"
              accessibilityLabel="Open emoji picker"
              testID="composer-emoji"
              style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
            >
              <Smile size={22} color={colors.textSecondary} strokeWidth={1.75} />
            </Pressable>
          ) : null}

          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.textSecondary}
            multiline
            {...webInputProps}
            accessibilityLabel={placeholder}
            style={styles.input}
          />

          {showsMic ? (
            <Pressable
              onPress={startRecording}
              accessibilityRole="button"
              accessibilityLabel="Record voice message"
              testID="composer-mic"
              style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
            >
              <Mic size={22} color={colors.textPrimary} strokeWidth={1.75} />
            </Pressable>
          ) : (
            <Pressable
              onPress={onSubmit}
              disabled={!hasText}
              accessibilityRole="button"
              accessibilityLabel={isEditing ? 'Save changes' : 'Send message'}
              accessibilityState={{ disabled: !hasText }}
              testID="composer-send"
              style={({ pressed }) => [styles.send, !hasText && styles.sendDisabled, pressed && styles.sendPressed]}
            >
              <SubmitIcon size={20} color={colors.textOnAccent} strokeWidth={2.25} />
            </Pressable>
          )}
        </View>
      )}

      {onAttach ? (
        <AttachmentMenu
          visible={menuOpen}
          options={attachmentOptions}
          onClose={() => setMenuOpen(false)}
          onSelect={(option) => {
            setMenuOpen(false);
            onAttach(option);
          }}
        />
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) => {
  const target = theme.layout.touchTarget;
  return StyleSheet.create({
    container: {
      backgroundColor: theme.colors.surface,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.md,
      gap: theme.spacing.md,
    },
    context: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingHorizontal: theme.spacing.md },
    contextText: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.xs },
    iconButton: {
      width: target,
      height: target,
      borderRadius: target / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonPressed: { backgroundColor: theme.colors.surfaceContainer },
    input: {
      flex: 1,
      minHeight: target,
      maxHeight: 120,
      marginHorizontal: theme.spacing.xs,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.lg,
      borderRadius: target / 2,
      backgroundColor: theme.colors.surfaceContainer,
      color: theme.colors.textPrimary,
      ...theme.typography.body,
    },
    send: {
      width: target,
      height: target,
      borderRadius: target / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accentPrimary,
    },
    sendDisabled: { opacity: 0.4 },
    sendPressed: { transform: [{ scale: 0.94 }] },
  });
};
