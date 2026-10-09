import { Text, type TextProps } from 'react-native';

import type { ColorToken } from '../../../theme/colors';
import { useTheme } from '../../../theme/ThemeProvider';
import type { TypographyVariant } from '../../../theme/typography';

export interface ChatTextProps extends TextProps {
  /** Typography token. Defaults to `body`. */
  variant?: TypographyVariant;
  /** Color token. Defaults to `textPrimary`. */
  color?: ColorToken;
}

/** Text bound to the theme's typography and color tokens. Scales with system font size. */
export function ChatText({ variant = 'body', color = 'textPrimary', style, ...rest }: ChatTextProps) {
  const theme = useTheme();
  return <Text {...rest} style={[theme.typography[variant], { color: theme.colors[color] }, style]} />;
}
