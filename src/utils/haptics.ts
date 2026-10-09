import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type HapticKind = 'selection' | 'impact' | 'success' | 'error';

function run(kind: HapticKind): Promise<void> {
  switch (kind) {
    case 'selection':
      return Haptics.selectionAsync();
    case 'impact':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    case 'success':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    case 'error':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }
}

/** Fires haptic feedback where the platform supports it. Never throws. */
export function triggerHaptic(kind: HapticKind): void {
  if (Platform.OS === 'web') return;
  // Haptics are decorative: a device without a taptic engine must not break the interaction.
  run(kind).catch(() => undefined);
}
