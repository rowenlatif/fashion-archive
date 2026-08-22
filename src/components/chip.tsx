import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, spacing } from '@/theme';

export type ChipDot = { color: string } | { gradient: readonly [string, string, ...string[]] };

export type ChipProps = ViewProps & {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  dot?: ChipDot;
  // Renders a trailing "x" inside the pill (white, for the black selected
  // fill) to clear the selection — used only for the collapsed summary chip.
  onRemove?: () => void;
};

export function Chip({ label, selected, onPress, dot, onRemove, style, ...rest }: ChipProps) {
  const Container = onPress ? Pressable : View;
  return (
    <Container
      style={[styles.chip, selected && styles.chipSelected, style]}
      onPress={onPress}
      {...rest}>
      <View style={styles.row}>
        {dot && ('color' in dot ? (
          <View style={[styles.dot, { backgroundColor: dot.color }]} />
        ) : (
          <LinearGradient colors={dot.gradient} style={styles.dot} />
        ))}
        <Text variant="caption" color={selected ? 'white' : 'black'}>
          {label}
        </Text>
        {onRemove && (
          <Pressable onPress={onRemove} hitSlop={spacing.sm} style={styles.removeButton}>
            <Icon name="close" size={7} color={selected ? 'white' : 'black'} />
          </Pressable>
        )}
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderWidth: 0.5,
    borderColor: colors.stroke.gray200,
    // Large enough to always exceed half the chip's height, for a true pill
    // (fully rounded ends) rather than a rounded rectangle.
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingTop: 2,
    paddingBottom: spacing.xs,
  },
  chipSelected: {
    backgroundColor: colors.background.black,
    borderColor: colors.background.black,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: colors.stroke.gray200,
  },
  // Extra breathing room beyond the row's own gap, so the remove button
  // reads as distinctly separated from the label rather than crowding it.
  removeButton: {
    marginLeft: spacing.xs,
  },
});
