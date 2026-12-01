import { type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AnimatedChevron } from '@/components/animated-chevron';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, spacing, typography } from '@/theme';

// Form rows for the logging flow: icon + value on one line, a hairline
// underneath. Text rows are typed into directly; select rows expand their
// options in place below the row, and the hairline moves down beneath them.

type FlowTextFieldProps = Pick<TextInputProps, 'value' | 'onChangeText' | 'autoCapitalize' | 'keyboardType'> & {
  icon: IconName;
  placeholder: string;
};

export function FlowTextField({ icon, placeholder, ...input }: FlowTextFieldProps) {
  return (
    <View style={[styles.row, styles.divider]}>
      <Icon name={icon} />
      <TextInput
        {...input}
        placeholder={placeholder}
        placeholderTextColor={colors.text.gray}
        style={styles.input}
        returnKeyType="done"
      />
    </View>
  );
}

type FlowSelectFieldProps = {
  icon: IconName;
  placeholder: string;
  // Shown instead of the placeholder once something is chosen.
  value?: string;
  // Rendered before the value, e.g. a color swatch.
  leading?: ReactNode;
  expanded: boolean;
  onPress: () => void;
  // Options shown below the row while expanded.
  children?: ReactNode;
};

export function FlowSelectField({
  icon,
  placeholder,
  value,
  leading,
  expanded,
  onPress,
  children,
}: FlowSelectFieldProps) {
  return (
    <View style={[styles.selectWrap, styles.divider]}>
      <Pressable style={styles.row} onPress={onPress}>
        <Icon name={icon} />
        <View style={styles.valueRow}>
          {value && leading}
          <Text variant="label" color={value ? 'black' : 'gray'}>
            {value ?? placeholder}
          </Text>
        </View>
        <AnimatedChevron expanded={expanded} color="gray" />
      </Pressable>
      {expanded && children && <View style={styles.options}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
  },
  input: {
    ...typography.satoshiLabel,
    flex: 1,
    color: colors.text.black,
    paddingVertical: spacing.sm,
  },
  selectWrap: {
    gap: spacing.xs,
  },
  valueRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
});
