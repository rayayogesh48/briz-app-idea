import { Image } from 'expo-image';
import { View } from 'react-native';

import { useTheme } from '../../../theme/ThemeProvider';
import { getInitials } from '../../../utils/format';
import { ChatText } from './ChatText';

export interface MessageAvatarProps {
  name: string;
  uri?: string;
  /** Diameter in points. Defaults to the theme's avatar size. */
  size?: number;
  /** Shows a presence dot. The label announces "online" as well. */
  online?: boolean;
  /** Color of the ring around the presence dot; match the surface behind the avatar. */
  ringColor?: string;
}

/** Round avatar that falls back to the sender's initials, with an optional presence dot. */
export function MessageAvatar({ name, uri, size, online = false, ringColor }: MessageAvatarProps) {
  const { colors, layout, typography } = useTheme();
  const diameter = size ?? layout.avatarSize;
  const frame = { width: diameter, height: diameter, borderRadius: diameter / 2 };
  const label = online ? `${name}, online` : name;

  const face = uri ? (
    <Image source={{ uri }} style={[frame, { backgroundColor: colors.skeleton }]} contentFit="cover" />
  ) : (
    <View style={[frame, { backgroundColor: colors.accentPrimaryContainer, alignItems: 'center', justifyContent: 'center' }]}>
      <ChatText
        allowFontScaling={false}
        style={{
          fontFamily: typography.labelMedium.fontFamily,
          fontSize: Math.round(diameter * 0.38),
          color: colors.accentPrimary,
        }}
      >
        {getInitials(name)}
      </ChatText>
    </View>
  );

  // The dot scales with the avatar and sits on its lower trailing edge.
  const dot = Math.max(10, Math.round(diameter * 0.27));
  const ring = 2;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={frame}>
      {face}
      {online ? (
        <View
          style={{
            position: 'absolute',
            end: -ring / 2,
            bottom: -ring / 2,
            width: dot + ring * 2,
            height: dot + ring * 2,
            borderRadius: (dot + ring * 2) / 2,
            borderWidth: ring,
            borderColor: ringColor ?? colors.surface,
            backgroundColor: colors.accentSuccess,
          }}
        />
      ) : null}
    </View>
  );
}
