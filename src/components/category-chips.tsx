import { ScrollView, StyleSheet } from 'react-native';

import { Pill, PILL_ROW_PADDING } from '@/components/pill';
import { spacing } from '@/theme';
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
      {ITEM_CATEGORIES.map((category) => (
        <Pill
          key={category}
          icon={category}
          label={CATEGORY_LABELS[category].plural}
          selected={selected === category}
          onPress={() => onPress(category)}
        />
      ))}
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
    // Room for the pills' soft shadow so it isn't clipped by the scroll view.
    paddingVertical: PILL_ROW_PADDING,
  },
});
