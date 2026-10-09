import type { TextStyle } from 'react-native';

/**
 * Font family names per weight. The defaults match the names registered by
 * `@expo-google-fonts/inter`; the consuming app is responsible for loading them
 * (see README). Override through the theme to use a different typeface.
 */
export interface FontFamilyTokens {
  regular: string;
  medium: string;
  semibold: string;
  bold: string;
}

export const interFontFamily: FontFamilyTokens = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

type TypeStyle = Required<Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight'>>;

export interface TypographyTokens {
  /** Figma `title/Large` — screen titles. */
  titleLarge: TypeStyle;
  /** Figma `title/Medium` — section titles, list item names. */
  title: TypeStyle;
  /** Figma `title/Small` — card headings, product names. */
  titleSmall: TypeStyle;
  /** Menu and sheet rows. */
  bodyLarge: TypeStyle;
  /** Message text. */
  body: TypeStyle;
  /** Figma `body/Small` — secondary card copy. */
  bodySmall: TypeStyle;
  /** Figma `body/XSmall`. */
  bodyXSmall: TypeStyle;
  /** Figma `label/Large` — emphasised values such as prices. */
  labelLarge: TypeStyle;
  /** Figma `label/Medium`. */
  labelMedium: TypeStyle;
  /** Figma `label/Small` — tags. */
  labelSmall: TypeStyle;
  /** Timestamps and other metadata. */
  caption: TypeStyle;
  /** Large numeric display, e.g. payment amounts. */
  display: TypeStyle;
  /** Emoji-only messages. */
  emoji: TypeStyle;
}

export type TypographyVariant = keyof TypographyTokens;

export function createTypography(fonts: FontFamilyTokens): TypographyTokens {
  return {
    titleLarge: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24 },
    title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
    titleSmall: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
    bodyLarge: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
    body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
    bodySmall: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
    bodyXSmall: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
    labelLarge: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20 },
    labelMedium: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
    labelSmall: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16 },
    caption: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16 },
    display: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30 },
    emoji: { fontFamily: fonts.regular, fontSize: 40, lineHeight: 50 },
  };
}

export const typography: TypographyTokens = createTypography(interFontFamily);
