import * as Clipboard from 'expo-clipboard';
import { useState, type Dispatch } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DeleteMessageDialog } from '../../components/chat/shared/DeleteMessageDialog';
import { MessageActions } from '../../components/chat/shared/MessageActions';
import { MessageBubblePreview } from '../../renderer/MessageBubblePreview';
import type { MessageMenuActionId } from '../../types/actions';
import type { ChatMessage } from '../../types/messages';
import { assertNever } from '../../utils/assertNever';
import type { ChatEvent } from '../../utils/chatReducer';
import { getMessagePreview } from '../../utils/messagePreview';
import type { AnchorRect } from '../../utils/popoverLayout';

export interface DemoMessageMenuProps {
  /** Message the menu is open for; `undefined` hides the menu. */
  message: ChatMessage | undefined;
  /** Window rectangle of the pressed bubble; the popover anchors to it. */
  anchor?: AnchorRect;
  dispatch: Dispatch<ChatEvent>;
  notify: (text: string) => void;
  onClose: () => void;
  onReply: (message: ChatMessage) => void;
  /** Provide to enable "Edit" on the user's own text messages. */
  onEdit?: (message: ChatMessage) => void;
  /** Provide to enable "Pin". */
  onPin?: (message: ChatMessage) => void;
}

function canEdit(message: ChatMessage): boolean {
  return message.direction === 'outgoing' && (message.type === 'text' || message.type === 'reply');
}

/** Wires the library's `MessageActions` menu to demo state: react, reply, copy, edit and delete work locally. */
export function DemoMessageMenu({
  message,
  anchor,
  dispatch,
  notify,
  onClose,
  onReply,
  onEdit,
  onPin,
}: DemoMessageMenuProps) {
  const insets = useSafeAreaInsets();
  // Outlives the menu: the confirmation opens after the popover has closed.
  const [deleteTarget, setDeleteTarget] = useState<ChatMessage>();

  const deleteDialog = (
    <DeleteMessageDialog
      visible={deleteTarget !== undefined}
      canDeleteForEveryone={deleteTarget?.direction === 'outgoing' && deleteTarget.type !== 'deleted'}
      onCancel={() => setDeleteTarget(undefined)}
      onConfirm={(scope) => {
        if (deleteTarget) {
          dispatch(
            scope === 'for-everyone'
              ? { type: 'delete-for-everyone', messageId: deleteTarget.id, deletedAt: new Date().toISOString() }
              : { type: 'delete', messageId: deleteTarget.id },
          );
        }
        setDeleteTarget(undefined);
      }}
    />
  );

  if (!message) return deleteDialog;

  const isDeleted = message.type === 'deleted';
  // A deleted placeholder has nothing to reply to, copy or react to; it can only be removed.
  const actions: MessageMenuActionId[] = isDeleted ? [] : ['reply', 'forward', 'copy'];
  if (onPin && !isDeleted) actions.push('pin');
  if (onEdit && canEdit(message)) actions.push('edit');
  actions.push('delete');

  const handleAction = (action: MessageMenuActionId) => {
    onClose();
    switch (action) {
      case 'reply':
        return onReply(message);
      case 'forward':
        return notify('Open the forward picker');
      case 'copy':
        Clipboard.setStringAsync(getMessagePreview(message)).then(
          () => notify('Copied to clipboard'),
          () => notify('Clipboard is unavailable here'),
        );
        return;
      case 'pin':
        return onPin?.(message);
      case 'edit':
        return onEdit?.(message);
      case 'delete':
        return setDeleteTarget(message);
      case 'react':
        return;
      default:
        return assertNever(action, 'menu action');
    }
  };

  return (
    <>
      {deleteDialog}
      <MessageActions
      visible
      anchor={anchor}
      direction={message.direction}
      insets={insets}
      preview={<MessageBubblePreview message={message} />}
      reactionEmojis={isDeleted ? [] : undefined}
      actions={actions}
      selectedEmojis={(message.reactions ?? []).filter((reaction) => reaction.reactedByMe).map((reaction) => reaction.emoji)}
      onSelectAction={handleAction}
      onSelectReaction={(emoji) => {
        dispatch({ type: 'toggle-reaction', messageId: message.id, emoji });
        onClose();
      }}
      onClose={onClose}
    />
    </>
  );
}
