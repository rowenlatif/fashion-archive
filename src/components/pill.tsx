import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, shadows, spacing } from '@/theme';

type PillProps = {
  label: string;
  icon?: IconName;
  selected?: boolean;
  // A lighter shadow, for pills inside dense forms.
  soft?: boolean;
  onPress: () => void;
};

// White glass pill with a soft shadow and a thin light border; solid black
// when selected. Used for category chips and search filters.
export function Pill({ label, icon, selected = false, soft = false, onPress }: PillProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.pill, soft && styles.soft, selected && styles.selected]}
      accessibilityRole="button"
      accessibilityState={{ selected }}>
      {icon && <Icon name={icon} color={selected ? 'white' : 'black'} />}
      <Text variant="mono" color={selected ? 'white' : 'black'} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

// Horizontal scroll padding that leaves room for the pills' shadow.
export const PILL_ROW_PADDING = spacing.md;

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray100,
    backgroundColor: colors.button.white90,
    ...shadows.pill,
  },
  soft: {
    ...shadows.button,
  },
  selected: {
    backgroundColor: colors.button.black,
    borderColor: colors.button.black,
  },
  // Figma: 12pt Satoshi on a 31.2pt line, which sets the pill height.
  label: {
    lineHeight: 31.2,
  },
});
