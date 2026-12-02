import { Text as RNText, StyleSheet, type TextProps } from 'react-native';

import { colors, typography } from '@/theme';

export type TextVariant = 'display' | 'handwritten' | 'title' | 'body' | 'bodyLarge' | 'satoshiBody' | 'mono' | 'caption' | 'micro' | 'label' | 'labelMedium' | 'labelBold';

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  color?: keyof typeof colors.text;
};

export function Text({ variant = 'body', color, style, ...rest }: AppTextProps) {
  return <RNText style={[styles[variant], color && { color: colors.text[color] }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  display: typography.instrumentDisplay,
  handwritten: typography.handwritten,
  title: typography.instrumentTitle,
  body: typography.instrumentBody,
  bodyLarge: typography.instrumentBodyLarge,
  satoshiBody: typography.satoshiBody,
  mono: typography.ibmBody,
  caption: typography.ibmCaption,
  micro: typography.ibmMicro,
  label: typography.satoshiLabel,
  labelMedium: typography.satoshiLabelMedium,
  labelBold: typography.satoshiLabelBold,
});
