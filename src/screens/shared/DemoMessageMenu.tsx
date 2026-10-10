import * as Clipboard from 'expo-clipboard';
import { useState, type Dispatch } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReportUserSheet } from '../../components/chat/profile/ReportUserSheet';
import { DeleteMessageDialog } from '../../components/chat/shared/DeleteMessageDialog';
import { MessageActions } from '../../components/chat/shared/MessageActions';
import { MessageBubblePreview } from '../../renderer/MessageBubblePreview';
import type { MessageMenuActionId } from '../../types/actions';
import type { ChatMessage } from '../../types/messages';
import { assertNever } from '../../utils/assertNever';
import type { ChatEvent } from '../../utils/chatReducer';
import { getMessagePreview } from '../../utils/messagePreview';
import { isOrderLinkedMessage } from '../../utils/orderLinked';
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
  onForward?: (message: ChatMessage) => void;
  onInfo?: (message: ChatMessage) => void;
  onSelect?: (message: ChatMessage) => void;
  onOpenFullEmojiPicker?: (message: ChatMessage) => void;
  /** The message being reported, when the report sheet is open. Enables "Report" on received messages. */
  reportTarget?: ChatMessage;
  onChangeReportTarget?: (message: ChatMessage | undefined) => void;
  /** Name shown in the report sheet. */
  reportName?: string;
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
  onForward,
  onInfo,
  onSelect,
  onOpenFullEmojiPicker,
  reportTarget,
  onChangeReportTarget,
  reportName = 'this user',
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

  const overlays = (
    <>
      {deleteDialog}
      <ReportUserSheet
        visible={reportTarget !== undefined}
        name={reportName}
        messagePreview={reportTarget ? getMessagePreview(reportTarget) : ''}
        onSubmit={(report) => notify(report.block ? 'Message reported and user blocked' : 'Message reported')}
        onClose={() => onChangeReportTarget?.(undefined)}
      />
    </>
  );

  if (!message) return overlays;

  const isDeleted = message.type === 'deleted';
  // A deleted placeholder has nothing to reply to, copy or react to; it can only be removed.
  // An order card stays with its order: no forward, no delete, and no select, which only leads to those two.
  const isOrderLinked = isOrderLinkedMessage(message);
  const actions: MessageMenuActionId[] = [];
  if (!isDeleted) {
    actions.push('reply');
    if (!isOrderLinked) actions.push('forward');
    actions.push('copy', 'info');
    if (!isOrderLinked) actions.push('select');
  }
  if (onPin && !isDeleted) actions.push('pin');
  if (onEdit && canEdit(message)) actions.push('edit');
  // Only what someone else sent can be reported.
  if (onChangeReportTarget && !isDeleted && message.direction === 'incoming') actions.push('report');
  if (!isOrderLinked) actions.push('delete');

  const handleAction = (action: MessageMenuActionId) => {
    onClose();
    switch (action) {
      case 'reply':
        return onReply(message);
      case 'forward':
        return onForward ? onForward(message) : notify('Open the forward picker');
      case 'info':
        return onInfo ? onInfo(message) : notify('Message info');
      case 'select':
        return onSelect ? onSelect(message) : notify('Select messages');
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
      case 'report':
        return onChangeReportTarget?.(message);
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
      {overlays}
      <MessageActions
        visible
        anchor={anchor}
        direction={message.direction}
        insets={insets}
        preview={<MessageBubblePreview message={message} />}
        actions={actions}
        selectedEmojis={message.reactions?.filter((r) => r.reactedByMe).map((r) => r.emoji) ?? []}
        onSelectAction={handleAction}
        onSelectReaction={(emoji) => dispatch({ type: 'toggle-reaction', messageId: message.id, emoji })}
        onOpenFullEmojiPicker={onOpenFullEmojiPicker ? () => onOpenFullEmojiPicker(message) : undefined}
        onClose={onClose}
      />
    </>
  );
}
