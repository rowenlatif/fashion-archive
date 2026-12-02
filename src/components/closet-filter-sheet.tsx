import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ColorDot } from '@/components/color-dot';
import { FlowSelectField } from '@/components/flow-field';
import { type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { monthName } from '@/data/card-types';
import {
  PRICE_BANDS,
  activeFilterCount,
  clearFilters,
  filterOptions,
  type ClosetFilters,
  type ClosetShow,
} from '@/data/closet-filters';
import { ITEM_COLORS } from '@/data/color-swatches';
import { spacing } from '@/theme';
import { CATEGORY_LABELS, type ClothingItem, type Outfit } from '@/types/domain';

type ClosetFilterSheetProps = {
  visible: boolean;
  show: ClosetShow;
  filters: ClosetFilters;
  onChange: (filters: ClosetFilters) => void;
  items: ClothingItem[];
  outfits: Outfit[];
  // How many match right now (the "Show N" button).
  resultCount: number;
  onClose: () => void;
};

// The Closet's filter icon: a dropdown per filter, each offering only what's
// in the closet. Changes apply as you pick; "Show N" closes.
export function ClosetFilterSheet({
  visible,
  show,
  filters,
  onChange,
  items,
  outfits,
  resultCount,
  onClose,
}: ClosetFilterSheetProps) {
  const [open, setOpen] = useState<keyof ClosetFilters | null>(null);
  const options = filterOptions(items, outfits);
  const set = <K extends keyof ClosetFilters>(key: K, value: ClosetFilters[K]) => {
    onChange({ ...filters, [key]: filters[key] === value ? null : value });
    setOpen(null);
  };

  const field = <K extends keyof ClosetFilters>(
    key: K,
    icon: IconName,
    placeholder: string,
    choices: { value: NonNullable<ClosetFilters[K]>; label: string }[],
    withDots = false,
  ) => {
    if (choices.length === 0) return null;
    const current = choices.find((c) => c.value === filters[key]);
    return (
      <FlowSelectField
        icon={icon}
        placeholder={placeholder}
        value={current?.label}
        leading={withDots && current ? <ColorDot color={current.label} /> : undefined}
        expanded={open === key}
        onPress={() => setOpen(open === key ? null : key)}>
        {choices.map((choice) => (
          <Chip
            key={String(choice.value)}
            label={choice.label}
            dot={withDots ? ITEM_COLORS.find((s) => s.label === choice.label)?.dot : undefined}
            selected={filters[key] === choice.value}
            onPress={() => set(key, choice.value)}
          />
        ))}
      </FlowSelectField>
    );
  };

  const active = activeFilterCount(filters, show);

  return (
    <ActionSheet visible={visible} onClose={onClose} title={show === 'items' ? 'Filter pieces' : 'Filter outfits'}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.fields} keyboardShouldPersistTaps="handled">
        {show === 'items' ? (
          <>
            {field(
              'category',
              'category',
              'Category',
              options.categories.map((c) => ({ value: c, label: CATEGORY_LABELS[c].plural })),
            )}
            {field(
              'color',
              'color',
              'Color',
              options.itemColors.map((c) => ({ value: c, label: c })),
              true,
            )}
            {field(
              'brand',
              'edit',
              'Brand',
              options.brands.map((b) => ({ value: b, label: b })),
            )}
            {field(
              'price',
              'price',
              'Price',
              PRICE_BANDS.filter((b) => options.prices.includes(b)).map((b) => ({ value: b.value, label: b.label })),
            )}
          </>
        ) : (
          <>
            {field(
              'occasion',
              'time',
              'Occasion',
              options.occasions.map((o) => ({ value: o, label: o })),
            )}
            {field(
              'color',
              'color',
              'Has a piece in',
              options.outfitColors.map((c) => ({ value: c, label: c })),
              true,
            )}
            {field(
              'month',
              'calendar',
              'Month',
              options.months.map((m) => ({ value: m, label: `${monthName(m)} ${m.slice(0, 4)}` })),
            )}
          </>
        )}
      </ScrollView>
      <View style={styles.footer}>
        {active > 0 && (
          <Text variant="label" onPress={() => onChange(clearFilters(filters, show))} style={styles.clear}>
            Clear all
          </Text>
        )}
        <View style={styles.show}>
          <Button label={resultCount === 1 ? 'Show 1' : `Show ${resultCount}`} size="large" onPress={onClose} />
        </View>
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 420,
  },
  fields: {
    gap: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  clear: {
    paddingHorizontal: spacing.sm,
  },
  show: {
    flex: 1,
  },
});
