import { Check, CircleAlert, Clock } from 'lucide-react-native';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../../../theme/ThemeProvider';
import type { MessageDeliveryStatus as DeliveryStatusValue } from '../../../types/messages';

// Double check mark from the Briz Figma "Check mark" vector (17 × 17).
const DOUBLE_CHECK =
  'M9.62636 3.84682C9.8738 3.53887 10.324 3.48932 10.6322 3.73646C10.9403 3.98374 10.9904 4.43405 10.7435 4.74232L4.558 12.4474C4.43078 12.6059 4.24236 12.7028 4.03944 12.714C3.83649 12.7251 3.63832 12.6496 3.49452 12.506L0.994522 10.006C0.715 9.72648 0.714065 9.27284 0.993545 8.9933C1.27301 8.71401 1.72674 8.71407 2.00624 8.9933L3.94179 10.9288L9.62636 3.84682ZM13.7123 3.84682C13.9598 3.53865 14.4109 3.48905 14.7191 3.73646C15.0271 3.98381 15.0764 4.43411 14.8295 4.74232L8.64394 12.4474C8.51666 12.6059 8.32836 12.7029 8.12538 12.714C7.92239 12.7251 7.72427 12.6497 7.58046 12.506L6.58046 11.507C6.30112 11.2276 6.30051 10.7739 6.57948 10.4943C6.85888 10.2149 7.31261 10.2142 7.59218 10.4933L8.02772 10.9279L13.7123 3.84682Z';

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatusValue, string> = {
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
  failed: 'Not sent',
};

export interface DeliveryStatusProps {
  status: DeliveryStatusValue;
  /** Icon box size in points. */
  size?: number;
}

/**
 * Delivery indicator. Each status has a distinct glyph, so meaning never
 * depends on color alone.
 */
export function DeliveryStatus({ status, size = 17 }: DeliveryStatusProps) {
  const { colors } = useTheme();
  const glyphSize = size - 4;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={DELIVERY_STATUS_LABELS[status]}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      {status === 'sending' ? <Clock size={glyphSize - 1} color={colors.textSecondary} strokeWidth={2} /> : null}
      {status === 'sent' ? <Check size={glyphSize} color={colors.textSecondary} strokeWidth={2.5} /> : null}
      {status === 'delivered' || status === 'read' ? (
        <Svg width={size} height={size} viewBox="0 0 17 17">
          <Path d={DOUBLE_CHECK} fill={status === 'read' ? colors.accentPrimary : colors.textSecondary} />
        </Svg>
      ) : null}
      {status === 'failed' ? <CircleAlert size={glyphSize} color={colors.accentDanger} strokeWidth={2.25} /> : null}
    </View>
  );
}
