import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AnimatedChevron } from '@/components/animated-chevron';
import { Chip, type ChipDot } from '@/components/chip';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { spacing } from '@/theme';

export type ChipFieldOption<T extends string> = {
  value: T;
  label: string;
  dot?: ChipDot;
};

export type ExpandableChipFieldProps<T extends string> = {
  label: string;
  icon: IconName;
  options: ChipFieldOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
};

// Chevron points right when collapsed, down once the pill options are
// expanded in place below the row — no bottom sheet involved.
export function ExpandableChipField<T extends string>({
  label,
  icon,
  options,
  value,
  onChange,
}: ExpandableChipFieldProps<T>) {
  const [expanded, setExpanded] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.field}>
      <View style={styles.row}>
        <View style={styles.labelRow}>
          <Icon name={icon} size={12} color="gray" />
          <Text variant="caption" color="gray">
            {label}
          </Text>
        </View>
        <View style={styles.control}>
          {selected && (
            <Chip label={selected.label} selected dot={selected.dot} onRemove={() => onChange(null)} />
          )}
          <Pressable onPress={() => setExpanded((e) => !e)} hitSlop={spacing.sm}>
            <AnimatedChevron expanded={expanded} color="gray" />
          </Pressable>
        </View>
      </View>
      {expanded && (
        <View style={styles.options}>
          {options.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              dot={option.dot}
              selected={value === option.value}
              onPress={() => {
                onChange(option.value);
                setExpanded(false);
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // Keeps the row's height constant whether or not a selected chip is
    // present, so picking/clearing a pill doesn't shift the gap to
    // neighboring fields.
    minHeight: 24,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
