import { Phone, UserPlus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ContactActionId, ContactPayload } from '../../../types/messages';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';
import { MessageAvatar } from '../primitives/MessageAvatar';

export interface ContactMessageProps {
  contact: ContactPayload;
  /** Called with `call` or `save`. */
  onAction?: (actionId: ContactActionId) => void | Promise<void>;
}

/** Shared contact card with call and save actions. */
export function ContactMessage({ contact, onAction }: ContactMessageProps) {
  const styles = useThemedStyles(createStyles);
  const handle = (actionId: ContactActionId) => (onAction ? () => onAction(actionId) : undefined);

  return (
    <View style={styles.container}>
      <View style={styles.identity}>
        <MessageAvatar name={contact.name} uri={contact.avatarUri} size={44} />
        <View style={styles.text}>
          <ChatText variant="titleSmall" numberOfLines={1}>
            {contact.name}
          </ChatText>
          <ChatText variant="bodyXSmall" color="textSecondary" numberOfLines={1} selectable>
            {contact.phone}
          </ChatText>
        </View>
      </View>
      <View style={styles.actions}>
        <View style={styles.action}>
          <MessageActionButton
            label="Save"
            icon={UserPlus}
            variant="secondary"
            onPress={handle('save')}
            disabled={!onAction}
            accessibilityLabel={`Save ${contact.name} to contacts`}
          />
        </View>
        <View style={styles.action}>
          <MessageActionButton
            label="Call"
            icon={Phone}
            variant="primary"
            onPress={handle('call')}
            disabled={!onAction}
            accessibilityLabel={`Call ${contact.name}`}
          />
        </View>
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { gap: theme.spacing.lg },
    identity: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
    text: { flex: 1, gap: theme.spacing.xxs },
    actions: { flexDirection: 'row', gap: theme.spacing.md },
    action: { flex: 1 },
  });
