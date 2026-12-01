import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { ColorDot } from '@/components/color-dot';
import { FlowSelectField, FlowTextField } from '@/components/flow-field';
import { ITEM_COLORS } from '@/data/color-swatches';
import { spacing } from '@/theme';
import { CATEGORY_LABELS, type ItemCategory } from '@/types/domain';

export type ItemFormValues = {
  title: string;
  brand: string;
  color: string | null;
};

export const EMPTY_ITEM_FORM: ItemFormValues = { title: '', brand: '', color: null };

export function isItemFormComplete(values: ItemFormValues): boolean {
  return values.title.trim().length > 0 && values.color !== null;
}

type ItemFormProps = {
  category: ItemCategory | null;
  values: ItemFormValues;
  onChange: (values: ItemFormValues) => void;
};

// Title / brand / color — manual entry for Phase 1 (Phase 2 will pre-fill
// these from the photo).
export function ItemForm({ category, values, onChange }: ItemFormProps) {
  const [colorOpen, setColorOpen] = useState(false);
  const singular = category ? CATEGORY_LABELS[category].singular : 'Item';

  return (
    <View style={styles.fields}>
      <FlowTextField
        icon="edit"
        placeholder={`${singular} title`}
        value={values.title}
        onChangeText={(title) => onChange({ ...values, title })}
      />
      <FlowTextField
        icon="category"
        placeholder="Brand"
        value={values.brand}
        onChangeText={(brand) => onChange({ ...values, brand })}
        autoCapitalize="words"
      />
      <FlowSelectField
        icon="color"
        placeholder="Color"
        value={values.color ?? undefined}
        leading={values.color ? <ColorDot color={values.color} /> : undefined}
        expanded={colorOpen}
        onPress={() => setColorOpen((open) => !open)}>
        {ITEM_COLORS.map((swatch) => (
          <Chip
            key={swatch.label}
            label={swatch.label}
            dot={swatch.dot}
            selected={values.color === swatch.label}
            onPress={() => {
              onChange({ ...values, color: swatch.label });
              setColorOpen(false);
            }}
          />
        ))}
      </FlowSelectField>
    </View>
  );
}

const styles = StyleSheet.create({
  fields: {
    alignSelf: 'stretch',
    gap: spacing.xs,
  },
});
