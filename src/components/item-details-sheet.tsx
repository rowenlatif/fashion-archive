import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { isItemFormComplete, ItemForm, type ItemFormValues } from '@/components/item-form';
import { Text } from '@/components/text';
import { spacing } from '@/theme';
import type { ItemCategory } from '@/types/domain';

type ItemDetailsSheetProps = {
  visible: boolean;
  onClose: () => void;
  // e.g. "Add new top" / "Edit top"
  heading: string;
  imageUri: string | null;
  category: ItemCategory;
  values: ItemFormValues;
  onChange: (values: ItemFormValues) => void;
  onSave: () => void;
  saveLabel: string;
  saving?: boolean;
  error?: string | null;
};

// The piece's photo with its title / brand / color fields — shown after
// picking a photo for "Add New", and for editing a just-added piece.
export function ItemDetailsSheet({
  visible,
  onClose,
  heading,
  imageUri,
  category,
  values,
  onChange,
  onSave,
  saveLabel,
  saving = false,
  error,
}: ItemDetailsSheetProps) {
  return (
    <ActionSheet visible={visible} onClose={onClose}>
      <View style={styles.sheet}>
        <Text variant="label" style={styles.heading}>
          {heading}
        </Text>
        {imageUri && <Image source={{ uri: imageUri }} style={styles.image} contentFit="contain" />}
        <ItemForm category={category} values={values} onChange={onChange} />
        {error && (
          <Text variant="caption" color="gray">
            {error}
          </Text>
        )}
        <Button
          label={saving ? 'Saving…' : saveLabel}
          size="large"
          onPress={onSave}
          disabled={!isItemFormComplete(values) || saving}
        />
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  heading: {
    textAlign: 'center',
  },
  image: {
    width: 177,
    height: 203,
  },
});
