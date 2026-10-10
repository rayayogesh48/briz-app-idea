import { BellOff, CalendarDays, Clock } from 'lucide-react-native';
import { useState } from 'react';
import { Modal } from 'react-native';

import {
  ActionSheet,
  ConfirmDialog,
  ReportUserSheet,
  UserDetailView,
  type ActionSheetItem,
  type UserOrderSummary,
  type UserProfile,
} from '../..';

/** Mute, block and report state for one chat. */
export interface ChatSafetyState {
  /** Set while muted, e.g. "For 8 hours". */
  mutedLabel?: string;
  blocked: boolean;
  reported: boolean;
}

export const INITIAL_CHAT_SAFETY: ChatSafetyState = { blocked: false, reported: false };

type MuteOption = '8-hours' | '1-week' | 'always';

const MUTE_OPTIONS: readonly (ActionSheetItem<MuteOption> & { mutedLabel: string })[] = [
  { id: '8-hours', label: 'For 8 hours', icon: Clock, mutedLabel: 'For 8 hours' },
  { id: '1-week', label: 'For 1 week', icon: CalendarDays, mutedLabel: 'For 1 week' },
  { id: 'always', label: 'Until I turn it back on', icon: BellOff, mutedLabel: 'Always' },
];

export interface DemoUserDetailProps {
  visible: boolean;
  user: UserProfile;
  orders: readonly UserOrderSummary[];
  safety: ChatSafetyState;
  onChangeSafety: (next: ChatSafetyState) => void;
  pinnedPreview?: string;
  onPressPinned?: () => void;
  onSearchInChat?: () => void;
  notify: (text: string) => void;
  topInset?: number;
  bottomInset?: number;
  onClose: () => void;
}

/**
 * The user detail page as a full-screen page over the chat, with the demo's
 * mute options, block confirmation and report sheet wired to local state.
 */
export function DemoUserDetail({
  visible,
  user,
  orders,
  safety,
  onChangeSafety,
  pinnedPreview,
  onPressPinned,
  onSearchInChat,
  notify,
  topInset,
  bottomInset,
  onClose,
}: DemoUserDetailProps) {
  const [muteSheet, setMuteSheet] = useState(false);
  const [blockDialog, setBlockDialog] = useState(false);
  const [reportSheet, setReportSheet] = useState(false);
  const { name } = user.participant;

  const closeThen = (run?: () => void) =>
    run
      ? () => {
          onClose();
          run();
        }
      : undefined;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <UserDetailView
        user={user}
        orders={orders}
        mutedLabel={safety.mutedLabel}
        pinnedPreview={pinnedPreview}
        blocked={safety.blocked}
        reported={safety.reported}
        sharedCount={14}
        topInset={topInset}
        bottomInset={bottomInset}
        onBack={onClose}
        onCall={() => notify(`Call ${name}`)}
        onSearchInChat={closeThen(onSearchInChat)}
        onPressMute={() => {
          if (safety.mutedLabel === undefined) return setMuteSheet(true);
          onChangeSafety({ ...safety, mutedLabel: undefined });
          notify('Notifications turned back on');
        }}
        onPressPinned={closeThen(onPressPinned)}
        onPressOrder={(orderId) => notify(`Open order #${orderId}`)}
        onViewAllOrders={() => notify('Open the full order list')}
        onPressShared={() => notify('Open media, links and docs')}
        onReadSafety={() => notify('Open the Deal Safely guidelines')}
        onPressReport={() => setReportSheet(true)}
        onPressBlock={() => {
          if (!safety.blocked) return setBlockDialog(true);
          onChangeSafety({ ...safety, blocked: false });
          notify(`Unblocked ${name}`);
        }}
      />

      <ActionSheet
        visible={muteSheet}
        title="Mute notifications"
        items={MUTE_OPTIONS}
        bottomInset={bottomInset}
        onSelect={(id) => {
          const option = MUTE_OPTIONS.find((candidate) => candidate.id === id);
          setMuteSheet(false);
          if (option) onChangeSafety({ ...safety, mutedLabel: option.mutedLabel });
        }}
        onClose={() => setMuteSheet(false)}
      />

      <ConfirmDialog
        visible={blockDialog}
        title={`Block ${name}?`}
        message="You won’t be able to message or call each other. Orders already placed are not affected, and they won’t be told you blocked them."
        confirmLabel="Block"
        destructive
        onConfirm={() => {
          setBlockDialog(false);
          onChangeSafety({ ...safety, blocked: true });
        }}
        onCancel={() => setBlockDialog(false)}
      />

      <ReportUserSheet
        visible={reportSheet}
        name={name}
        alreadyBlocked={safety.blocked}
        onSubmit={(report) => onChangeSafety({ ...safety, reported: true, blocked: safety.blocked || report.block })}
        onClose={() => setReportSheet(false)}
      />
    </Modal>
  );
}
