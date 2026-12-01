import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, shadows, spacing } from '@/theme';
import { CATEGORY_LABELS, ITEM_CATEGORIES, type ItemCategory } from '@/types/domain';

type CategoryChipsProps = {
  onPress: (category: ItemCategory) => void;
  // Highlights one chip (Catalog an Item uses this as a picker).
  selected?: ItemCategory | null;
};

// Horizontal row of category pills — the entry point into each category's
// item list on the outfit "home" step.
export function CategoryChips({ onPress, selected }: CategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroll}>
      {ITEM_CATEGORIES.map((category) => {
        const isSelected = selected === category;
        return (
          <Pressable
            key={category}
            onPress={() => onPress(category)}
            style={[styles.chip, isSelected && styles.chipSelected]}
            accessibilityState={{ selected: isSelected }}>
            <Icon name={category} color={isSelected ? 'white' : 'black'} />
            <Text variant="mono" color={isSelected ? 'white' : 'black'} style={styles.label}>
              {CATEGORY_LABELS[category].plural}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  row: {
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    // Room for the chips' soft shadow so it isn't clipped by the scroll view.
    paddingVertical: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.md,
    backgroundColor: colors.button.white65,
    ...shadows.button,
  },
  chipSelected: {
    backgroundColor: colors.button.black,
  },
  // Figma: 12pt Satoshi on a 31.2pt line, which sets the pill height.
  label: {
    lineHeight: 31.2,
  },
});
