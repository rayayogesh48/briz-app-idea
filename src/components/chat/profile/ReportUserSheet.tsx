import { Check, CircleCheck, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { Theme } from '../../../theme/theme';
import type { ReportReasonId, UserReport } from '../../../types/profile';
import { triggerHaptic } from '../../../utils/haptics';
import { ChatText } from '../primitives/ChatText';
import { MessageActionButton } from '../primitives/MessageActionButton';

export const REPORT_REASONS: readonly { id: ReportReasonId; label: string }[] = [
  { id: 'spam', label: 'Spam or unwanted messages' },
  { id: 'scam', label: 'Scam or fraud' },
  { id: 'abusive', label: 'Abusive or threatening' },
  { id: 'fake-listing', label: 'Fake product or order' },
  { id: 'other', label: 'Something else' },
];

const DETAILS_MAX_LENGTH = 500;

export interface ReportUserSheetProps {
  visible: boolean;
  /** Name of the person being reported. */
  name: string;
  /** Reports one message instead of the whole account. The text is quoted back in the sheet. */
  messagePreview?: string;
  /** Hides the "also block" option when they are blocked already. */
  alreadyBlocked?: boolean;
  /** Return a promise to show progress until the report is filed. */
  onSubmit: (report: UserReport) => void | Promise<void>;
  onClose: () => void;
}

/**
 * Report flow in one sheet: pick a reason, optionally add details and block,
 * then a confirmation that says what happens next.
 */
export function ReportUserSheet({
  visible,
  name,
  messagePreview,
  alreadyBlocked = false,
  onSubmit,
  onClose,
}: ReportUserSheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [reason, setReason] = useState<ReportReasonId>();
  const [details, setDetails] = useState('');
  const [block, setBlock] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const close = () => {
    onClose();
    setReason(undefined);
    setDetails('');
    setBlock(false);
    setSubmitted(false);
  };

  const submit = async () => {
    if (!reason) return;
    await onSubmit({ reason, details: details.trim() || undefined, block: block && !alreadyBlocked });
    setSubmitted(true);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={close} accessibilityLabel="Close report" />
        <View style={styles.sheet} accessibilityViewIsModal>
          {submitted ? (
            <View style={styles.done} testID="report-submitted">
              <CircleCheck size={40} color={colors.accentSuccess} strokeWidth={1.75} />
              <ChatText variant="title">Report sent</ChatText>
              <ChatText variant="bodySmall" color="textSecondary" style={styles.centered}>
                Thanks for telling us. We’ll review {messagePreview === undefined ? `${name}’s account and this chat` : 'this message'}. {name} won’t be told who reported it.
              </ChatText>
              <View style={styles.doneButton}>
                <MessageActionButton label="Done" variant="secondary" onPress={close} />
              </View>
            </View>
          ) : (
            <>
              <View style={styles.header}>
                <View style={styles.headerText}>
                  <ChatText variant="title">{messagePreview === undefined ? `Report ${name}` : 'Report message'}</ChatText>
                  <ChatText variant="bodySmall" color="textSecondary">
                    What’s going on? Your report is confidential.
                  </ChatText>
                </View>
                <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close report">
                  <X size={20} color={colors.textPrimary} strokeWidth={2} />
                </Pressable>
              </View>

              <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
                {messagePreview === undefined ? null : (
                  <View style={styles.quote} testID="report-message-quote">
                    <ChatText variant="labelSmall" color="textSecondary">
                      {name}
                    </ChatText>
                    <ChatText variant="bodySmall" numberOfLines={3}>
                      {messagePreview}
                    </ChatText>
                  </View>
                )}
                <View accessibilityRole="radiogroup">
                  {REPORT_REASONS.map((entry) => {
                    const selected = entry.id === reason;
                    return (
                      <Pressable
                        key={entry.id}
                        onPress={() => {
                          triggerHaptic('selection');
                          setReason(entry.id);
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        testID={`report-reason-${entry.id}`}
                        style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                      >
                        <View style={[styles.radio, selected && { borderColor: colors.accentPrimary }]}>
                          {selected ? <View style={[styles.radioDot, { backgroundColor: colors.accentPrimary }]} /> : null}
                        </View>
                        <ChatText variant="bodySmall" style={styles.fill}>
                          {entry.label}
                        </ChatText>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.extras}>
                  <TextInput
                    value={details}
                    onChangeText={setDetails}
                    placeholder="Add details (optional)"
                    placeholderTextColor={colors.textSecondary}
                    accessibilityLabel="Report details"
                    multiline
                    maxLength={DETAILS_MAX_LENGTH}
                    style={styles.details}
                  />
                  {alreadyBlocked ? null : (
                    <Pressable
                      onPress={() => setBlock((current) => !current)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: block }}
                      testID="report-also-block"
                      style={styles.blockRow}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          block && { backgroundColor: colors.accentPrimary, borderColor: colors.accentPrimary },
                        ]}
                      >
                        {block ? <Check size={14} color={colors.textOnAccent} strokeWidth={3} /> : null}
                      </View>
                      <ChatText variant="bodySmall" style={styles.fill}>
                        Also block {name}
                      </ChatText>
                    </Pressable>
                  )}
                </View>
              </ScrollView>

              <View style={styles.footer}>
                <MessageActionButton
                  label="Send report"
                  variant="danger"
                  disabled={!reason}
                  onPress={submit}
                  testID="report-submit"
                />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'flex-end' },
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: theme.colors.scrim },
    sheet: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      maxHeight: '85%',
      paddingTop: theme.spacing.xl,
      boxShadow: theme.shadows.lg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xl,
      paddingBottom: theme.spacing.md,
    },
    headerText: { flex: 1, gap: theme.spacing.xxs },
    scroll: { flexGrow: 0 },
    quote: {
      gap: theme.spacing.xxs,
      marginHorizontal: theme.spacing.xl,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.md,
      borderStartWidth: 2,
      borderStartColor: theme.colors.accentDanger,
      backgroundColor: theme.colors.surfaceContainer,
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      minHeight: theme.layout.touchTarget,
      paddingHorizontal: theme.spacing.xl,
    },
    pressed: { backgroundColor: theme.colors.surfaceContainer },
    fill: { flex: 1 },
    radio: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: theme.colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioDot: { width: 10, height: 10, borderRadius: 5 },
    extras: { gap: theme.spacing.lg, paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.md },
    details: {
      minHeight: 72,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceContainer,
      color: theme.colors.textPrimary,
      textAlignVertical: 'top',
      ...theme.typography.bodySmall,
    },
    blockRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, minHeight: 32 },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: theme.radius.xs,
      borderWidth: 2,
      borderColor: theme.colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footer: { padding: theme.spacing.xl },
    done: { alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.xl, paddingTop: theme.spacing.md },
    centered: { textAlign: 'center' },
    doneButton: { alignSelf: 'stretch', paddingTop: theme.spacing.md },
  });
