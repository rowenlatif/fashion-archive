import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { Text, type TextVariant } from '@/components/text';
import { colors, shadows, spacing } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary';

// regular: the original serif button. small: header pill ("Next", "Add New").
// large: full-width bottom CTA ("Post!", "Add to outfit").
export type ButtonSize = 'regular' | 'small' | 'large';

export type ButtonProps = Omit<PressableProps, 'style'> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

const backgroundByVariant: Record<ButtonVariant, string> = {
  primary: colors.button.black,
  secondary: colors.button.white90,
  tertiary: colors.button.white65,
};

const textColorByVariant: Record<ButtonVariant, keyof typeof colors.text> = {
  primary: 'white',
  secondary: 'black',
  tertiary: 'black',
};

const textVariantBySize: Record<ButtonSize, TextVariant> = {
  regular: 'body',
  small: 'mono',
  large: 'satoshiBody',
};

export function Button({ label, variant = 'primary', size = 'regular', disabled, style, ...rest }: ButtonProps) {
  // The large CTA has its own designed disabled state (solid gray, light label)
  // instead of fading the whole button.
  const solidDisabled = disabled && size === 'large';

  return (
    <Pressable
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        styles[size],
        { backgroundColor: solidDisabled ? colors.button.gray : backgroundByVariant[variant] },
        pressed && !disabled && styles.pressed,
        disabled && !solidDisabled && styles.disabled,
        style,
      ]}
      {...rest}>
      <Text
        variant={textVariantBySize[size]}
        color={solidDisabled ? 'lightGray' : disabled ? 'gray' : textColorByVariant[variant]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: spacing.md,
    ...shadows.button,
  },
  regular: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  small: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
  },
  large: {
    alignSelf: 'stretch',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.4,
  },
});
