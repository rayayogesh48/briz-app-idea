import { Phone, Video } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChatText, MessageAvatar, useTheme, useThemedStyles, type Participant, type Theme } from '../..';

export interface ChatHeaderProps {
  participant: Participant;
  subtitle: string;
  onVoiceCall: () => void;
  onVideoCall: () => void;
}

export function ChatHeader({ participant, subtitle, onVoiceCall, onVideoCall }: ChatHeaderProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.header}>
      <MessageAvatar name={participant.name} uri={participant.avatarUri} size={36} />
      <View style={styles.text}>
        <ChatText variant="title" numberOfLines={1} accessibilityRole="header">
          {participant.name}
        </ChatText>
        <ChatText variant="bodyXSmall" color="accentSuccess" numberOfLines={1}>
          {subtitle}
        </ChatText>
      </View>
      <Pressable
        onPress={onVideoCall}
        accessibilityRole="button"
        accessibilityLabel="Start video call"
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      >
        <Video size={22} color={colors.textPrimary} strokeWidth={1.75} />
      </Pressable>
      <Pressable
        onPress={onVoiceCall}
        accessibilityRole="button"
        accessibilityLabel="Start voice call"
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      >
        <Phone size={20} color={colors.textPrimary} strokeWidth={1.75} />
      </Pressable>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
      paddingStart: theme.spacing.xl,
      paddingEnd: theme.spacing.xs,
      paddingVertical: theme.spacing.sm,
      backgroundColor: theme.colors.surface,
      borderBottomWidth: theme.layout.borderWidth,
      borderBottomColor: theme.colors.outline,
    },
    text: { flex: 1 },
    iconButton: {
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.pill,
    },
    pressed: { backgroundColor: theme.colors.surfaceContainer },
  });
