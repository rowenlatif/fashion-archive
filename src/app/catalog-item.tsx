import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { CategoryChips } from '@/components/category-chips';
import { FlowTextField } from '@/components/flow-field';
import { FlowHeader } from '@/components/flow-header';
import { Icon } from '@/components/icon';
import { EMPTY_ITEM_FORM, isItemFormComplete, ItemForm } from '@/components/item-form';
import { Text } from '@/components/text';
import { useCreateItem } from '@/data/items';
import { useGoBack } from '@/hooks/use-go-back';
import { useImagePicker } from '@/hooks/use-image-picker';
import { errorMessage } from '@/lib/error-message';
import { colors, gradients, spacing } from '@/theme';
import type { ImageSourceKind, ItemCategory } from '@/types/domain';

const CTA_SPACE = 43 + spacing.lg * 2;

// The short version of logging: add one piece to the wardrobe without building
// an outfit — photo, category, then the same title / brand / color fields as
// the "Add new" sheet in the logging flow.
export default function CatalogItemScreen() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { pickFromLibrary, takePhoto } = useImagePicker();
  const createItem = useCreateItem();

  const [image, setImage] = useState<{ kind: ImageSourceKind; uri: string } | null>(null);
  const [linkMode, setLinkMode] = useState(false);
  const [sourceSheet, setSourceSheet] = useState(false);
  const [category, setCategory] = useState<ItemCategory | null>(null);
  const [values, setValues] = useState(EMPTY_ITEM_FORM);
  const [error, setError] = useState<string | null>(null);

  const canSave = image !== null && category !== null && isItemFormComplete(values);

  const choose = async (source: 'library' | 'camera' | 'link') => {
    setSourceSheet(false);
    if (source === 'link') {
      setLinkMode(true);
      setImage(null);
      return;
    }
    // Keep the original file so a background-removed PNG stays transparent.
    const picked =
      source === 'library' ? await pickFromLibrary({ preserveOriginal: true }) : await takePhoto({ preserveOriginal: true });
    if (picked) {
      setLinkMode(false);
      setImage({ kind: source === 'library' ? 'upload' : 'camera', uri: picked.uri });
    }
  };

  const onSave = async () => {
    if (!canSave) return;
    setError(null);
    try {
      await createItem.mutateAsync({
        title: values.title.trim(),
        brand: values.brand.trim(),
        color: values.color!,
        category,
        image,
      });
      goBack();
    } catch (e) {
      setError(errorMessage(e, 'Something went wrong saving this item.'));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + CTA_SPACE }]}
        keyboardShouldPersistTaps="handled">
        <FlowHeader title="Catalog an Item" onBack={goBack} />

        <Pressable style={styles.photo} onPress={() => setSourceSheet(true)} accessibilityLabel="Add item photo">
          {image ? (
            <Image source={{ uri: image.uri }} style={styles.fill} contentFit="contain" />
          ) : (
            <LinearGradient
              colors={gradients.grayGlass.colors}
              start={gradients.grayGlass.start}
              end={gradients.grayGlass.end}
              style={[styles.fill, styles.placeholder]}>
              <Icon name="plus" size={20} />
              <Text variant="label">Add item photo</Text>
            </LinearGradient>
          )}
        </Pressable>

        <CategoryChips selected={category} onPress={setCategory} />

        <View style={styles.fields}>
          {linkMode && (
            <FlowTextField
              icon="link"
              placeholder="Paste an image link"
              value={image?.kind === 'link' ? image.uri : ''}
              onChangeText={(uri) => setImage(uri.trim() ? { kind: 'link', uri: uri.trim() } : null)}
              autoCapitalize="none"
            />
          )}
          <ItemForm category={category} values={values} onChange={setValues} />
        </View>

        {error && (
          <Text variant="caption" color="gray" style={styles.fields}>
            {error}
          </Text>
        )}
      </ScrollView>

      <View style={[styles.cta, { bottom: insets.bottom + spacing.lg }]}>
        <Button
          label={createItem.isPending ? 'Saving…' : 'Add to wardrobe'}
          size="large"
          onPress={onSave}
          disabled={!canSave || createItem.isPending}
        />
      </View>

      <ActionSheet visible={sourceSheet} onClose={() => setSourceSheet(false)} title="ADD PHOTO">
        {(
          [
            ['library', 'Photo Library'],
            ['camera', 'Take Photo'],
            ['link', 'Paste a Link'],
          ] as const
        ).map(([source, label]) => (
          <Pressable key={source} style={styles.sheetOption} onPress={() => choose(source)}>
            <Text variant="label">{label}</Text>
          </Pressable>
        ))}
      </ActionSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  content: {
    gap: spacing.tight,
    paddingTop: spacing.md,
  },
  photo: {
    alignSelf: 'center',
    width: 177,
    height: 203,
  },
  fill: {
    flex: 1,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  fields: {
    paddingHorizontal: spacing.xl,
  },
  cta: {
    position: 'absolute',
    left: 22,
    right: 22,
  },
  sheetOption: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
});
