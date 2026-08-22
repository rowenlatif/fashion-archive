import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Rule } from '@/components/rule';
import { colors, spacing, typography } from '@/theme';

export type LoginFieldProps = TextInputProps & {
  label: string;
};

// Reserved space above the input for the label once it floats up, and the
// scale it rests at while sitting inside the input row as a placeholder.
const FLOAT_OFFSET = typography.ibmCaption.lineHeight + spacing.sm;
const REST_SCALE = typography.instrumentBody.fontSize / typography.ibmCaption.fontSize;

// Login-only field: the label lives above the input and floats down into it
// as a placeholder when empty and unfocused. Everywhere else uses FormField.
export function LoginField({ label, value, style, onFocus, onBlur, ...rest }: LoginFieldProps) {
  const [focused, setFocused] = useState(false);
  const floated = focused || Boolean(value);
  const progress = useSharedValue(floated ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(floated ? 1 : 0, { duration: 200 });
  }, [floated, progress]);

  const labelStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [FLOAT_OFFSET, 0]) },
      { scale: interpolate(progress.value, [0, 1], [REST_SCALE, 1]) },
    ],
  }));

  return (
    <View style={styles.field}>
      <View style={styles.inputArea}>
        <Animated.Text style={[styles.label, labelStyle]}>{label}</Animated.Text>
        <View style={styles.labelSpacer} />
        <TextInput
          style={[styles.input, style]}
          value={value}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
      </View>
      <Rule />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
  },
  inputArea: {
    position: 'relative',
  },
  label: {
    ...typography.ibmCaption,
    position: 'absolute',
    left: 0,
    top: 0,
    transformOrigin: 'left top',
  },
  labelSpacer: {
    height: FLOAT_OFFSET,
  },
  input: {
    ...typography.instrumentBody,
    color: colors.text.black,
    paddingBottom: spacing.xs,
  },
});
