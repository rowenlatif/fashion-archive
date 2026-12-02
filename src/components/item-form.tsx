import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandField } from '@/components/brand-field';
import { Chip } from '@/components/chip';
import { ColorDot } from '@/components/color-dot';
import { FlowSelectField, FlowTextField } from '@/components/flow-field';
import { ITEM_COLORS } from '@/data/color-swatches';
import { useItems } from '@/data/items';
import { useMyProfile } from '@/data/profiles';
import { DEFAULT_CLOSET_VISIBILITY, VISIBILITY_LABELS, VISIBILITY_OPTIONS } from '@/data/visibility';
import { spacing } from '@/theme';
import { CATEGORY_LABELS, type ItemCategory, type Visibility } from '@/types/domain';

export type ItemFormValues = {
  title: string;
  brand: string;
  color: string | null;
  // Optional, as typed (digits and a decimal point).
  price: string;
  // Who sees it on your profile's Closet.
  visibility: Visibility;
  // Brands: where it's sold, as typed.
  productUrl: string;
};

export const EMPTY_ITEM_FORM: ItemFormValues = {
  title: '',
  brand: '',
  color: null,
  price: '',
  visibility: DEFAULT_CLOSET_VISIBILITY,
  productUrl: '',
};

// The typed shop link as stored: https only, or null when left empty.
export function parseProductUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  return /^https:\/\//i.test(trimmed) ? trimmed : `https://${trimmed.replace(/^http:\/\//i, '')}`;
}

// The typed price as a number, or null when left empty.
export function parsePrice(price: string): number | null {
  const value = Number.parseFloat(price);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
}

export function formatPriceInput(price: number | null): string {
  return price === null ? '' : String(price);
}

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
  const [visibilityOpen, setVisibilityOpen] = useState(false);
  const { data: wardrobe = [] } = useItems();
  const userBrands = useMemo(
    () => [...new Set(wardrobe.map((item) => item.brand).filter((brand): brand is string => !!brand))],
    [wardrobe],
  );
  const singular = category ? CATEGORY_LABELS[category].singular : 'Item';
  // Brands can link a piece to where it's sold.
  const { data: me } = useMyProfile();
  const isBrand = me?.kind === 'brand';

  return (
    <View style={styles.fields}>
      <FlowTextField
        icon="edit"
        placeholder={`${singular} title`}
        value={values.title}
        onChangeText={(title) => onChange({ ...values, title })}
      />
      <BrandField value={values.brand} onChange={(brand) => onChange({ ...values, brand })} userBrands={userBrands} />
      <FlowTextField
        icon="price"
        placeholder="Price (optional)"
        value={values.price ? `$${values.price}` : ''}
        // Keep only digits and one decimal point; the "$" is display-only.
        onChangeText={(text) => {
          const digits = text.replace(/[^0-9.]/g, '');
          const [whole, ...rest] = digits.split('.');
          onChange({ ...values, price: rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole });
        }}
        keyboardType="decimal-pad"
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
      {isBrand && (
        <FlowTextField
          icon="external"
          placeholder="Shop link (optional)"
          value={values.productUrl}
          onChangeText={(productUrl) => onChange({ ...values, productUrl })}
          autoCapitalize="none"
          keyboardType="url"
        />
      )}
      <FlowSelectField
        icon="eye"
        placeholder="Who sees it"
        value={VISIBILITY_LABELS[values.visibility]}
        expanded={visibilityOpen}
        onPress={() => setVisibilityOpen((open) => !open)}>
        {VISIBILITY_OPTIONS.map((option) => (
          <Chip
            key={option}
            label={VISIBILITY_LABELS[option]}
            selected={values.visibility === option}
            onPress={() => {
              onChange({ ...values, visibility: option });
              setVisibilityOpen(false);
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
