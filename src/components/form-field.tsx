import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Rule } from '@/components/rule';
import { Text } from '@/components/text';
import { colors, spacing, typography } from '@/theme';

export type FormFieldProps = TextInputProps & {
  label: string;
  icon?: IconName;
};

export function FormField({ label, icon, style, ...rest }: FormFieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.row}>
        <View style={styles.labelRow}>
          {icon && <Icon name={icon} size={12} color="gray" />}
          <Text variant="caption" color="gray">
            {label}
          </Text>
        </View>
        <View style={styles.inputWrap}>
          <TextInput style={[styles.input, style]} placeholderTextColor={colors.text.gray} {...rest} />
          <Rule />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
    minHeight: 24,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  // The underline lives here rather than under the whole row, so it only
  // spans the typeable area — not the label too.
  inputWrap: {
    flex: 1,
    gap: spacing.xs,
  },
  input: {
    ...typography.satoshiBody,
    color: colors.text.black,
    paddingBottom: spacing.xs,
  },
});
