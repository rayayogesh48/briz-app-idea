import { ArrowLeft, Bookmark, Briefcase, House, MapPin, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { AddressKind, AppLocation } from '../../mocks/locations';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { Theme } from '../../theme/theme';
import { triggerHaptic } from '../../utils/haptics';
import { ChatText } from '../chat/primitives/ChatText';
import { MessageActionButton } from '../chat/primitives/MessageActionButton';
import { BrandButtons } from './BrandButtons';

export const ADDRESS_KINDS: readonly { id: AddressKind; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'work', label: 'Work', icon: Briefcase },
  { id: 'other', label: 'Other', icon: Bookmark },
];

export function getAddressIcon(kind: AddressKind | undefined): LucideIcon {
  return ADDRESS_KINDS.find((entry) => entry.id === kind)?.icon ?? Bookmark;
}

export interface AddressDetailsStepProps {
  /** The pinned place, or a saved address being edited. */
  address: AppLocation;
  topInset?: number;
  bottomInset?: number;
  onBack: () => void;
  onSave: (address: AppLocation) => void;
}

/**
 * Last step of saving an address: what to call it, plus the floor or unit and
 * a landmark so it can be found. Only the name is required, and only for "Other".
 */
export function AddressDetailsStep({
  address,
  topInset = 0,
  bottomInset = 0,
  onBack,
  onSave,
}: AddressDetailsStepProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [kind, setKind] = useState<AddressKind>(address.kind ?? 'home');
  const [customName, setCustomName] = useState(address.kind === 'other' ? (address.label ?? '') : '');
  const [unit, setUnit] = useState(address.unit ?? '');
  const [note, setNote] = useState(address.note ?? '');

  const name = kind === 'other' ? customName.trim() : (ADDRESS_KINDS.find((entry) => entry.id === kind)?.label ?? '');
  const canSave = name.length > 0;

  const save = () => {
    if (!canSave) return;
    triggerHaptic('success');
    onSave({ ...address, kind, label: name, unit: unit.trim() || undefined, note: note.trim() || undefined });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { paddingTop: topInset }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      testID="location-details-step"
    >
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          testID="location-details-back"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.textPrimary} strokeWidth={2} />
        </Pressable>
        <ChatText variant="titleLarge" accessibilityRole="header">
          Address details
        </ChatText>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.summary}>
          <MapPin size={20} color={colors.textSecondary} strokeWidth={2} />
          <ChatText variant="bodySmall" style={styles.fill}>
            {address.address}
          </ChatText>
        </View>

        <View style={styles.field}>
          <ChatText variant="labelMedium" color="textSecondary">
            Save as
          </ChatText>
          <View style={styles.kinds} accessibilityRole="radiogroup">
            {ADDRESS_KINDS.map(({ id, label, icon: Icon }) => {
              const selected = id === kind;
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    triggerHaptic('selection');
                    setKind(id);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  testID={`address-kind-${id}`}
                  style={[
                    styles.kind,
                    selected && { backgroundColor: colors.accentPrimaryContainer, borderColor: colors.accentPrimary },
                  ]}
                >
                  <Icon size={16} color={selected ? colors.accentPrimary : colors.textSecondary} strokeWidth={2} />
                  <ChatText variant="titleSmall" color={selected ? 'accentPrimary' : 'textPrimary'}>
                    {label}
                  </ChatText>
                </Pressable>
              );
            })}
          </View>
          {kind === 'other' ? (
            <TextInput
              value={customName}
              onChangeText={setCustomName}
              placeholder="Name this place, e.g. Gym"
              placeholderTextColor={colors.textSecondary}
              accessibilityLabel="Name for this address"
              maxLength={24}
              testID="address-name"
              style={styles.input}
            />
          ) : null}
        </View>

        <View style={styles.field}>
          <ChatText variant="labelMedium" color="textSecondary">
            Floor / unit no. (optional)
          </ChatText>
          <TextInput
            value={unit}
            onChangeText={setUnit}
            placeholder="e.g. 2nd floor, Flat 4B"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Floor or unit number"
            maxLength={60}
            testID="address-unit"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <ChatText variant="labelMedium" color="textSecondary">
            Landmark or directions (optional)
          </ChatText>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="e.g. Blue gate next to the pharmacy"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Landmark or directions"
            multiline
            maxLength={160}
            testID="address-note"
            style={[styles.input, styles.multiline]}
          />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: styles.footer.paddingBottom + bottomInset }]}>
        <BrandButtons>
          <MessageActionButton
            label="Save address"
            variant="primary"
            disabled={!canSave}
            onPress={save}
            testID="address-save"
          />
        </BrandButtons>
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.surface },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      minHeight: 56,
      paddingHorizontal: theme.spacing.xs,
    },
    back: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.pill,
    },
    pressed: { opacity: 0.6 },
    content: { gap: theme.spacing.xl, padding: theme.spacing.xl },
    summary: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
    },
    fill: { flex: 1 },
    field: { gap: theme.spacing.md },
    kinds: { flexDirection: 'row', gap: theme.spacing.md },
    kind: {
      flex: 1,
      minHeight: theme.layout.touchTarget,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.lg,
      borderWidth: theme.layout.borderWidth,
      borderColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    input: {
      minHeight: theme.layout.touchTarget,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceContainer,
      color: theme.colors.textPrimary,
      ...theme.typography.bodySmall,
    },
    multiline: { minHeight: 72, textAlignVertical: 'top' },
    footer: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xl,
      borderTopWidth: theme.layout.borderWidth,
      borderTopColor: theme.colors.outline,
    },
  });
