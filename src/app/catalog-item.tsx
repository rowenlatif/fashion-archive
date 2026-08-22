import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { ExpandableChipField } from '@/components/expandable-chip-field';
import { FormField } from '@/components/form-field';
import { GlassSurface } from '@/components/glass-surface';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { ITEM_COLORS } from '@/data/color-swatches';
import { useCreateItem } from '@/data/items';
import { useImagePicker } from '@/hooks/use-image-picker';
import { colors, spacing } from '@/theme';
import { ITEM_CATEGORIES, type ImageSourceKind, type ItemCategory } from '@/types/domain';

function categoryLabel(category: ItemCategory): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

export default function CatalogItemScreen() {
  const router = useRouter();
  const { pickFromLibrary, takePhoto } = useImagePicker();
  const createItem = useCreateItem();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [imageKind, setImageKind] = useState<ImageSourceKind | null>(null);
  const [imageUri, setImageUri] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [photoSheetVisible, setPhotoSheetVisible] = useState(false);

  const previewUri = imageUri.trim();
  const canSave = Boolean(title.trim() && category && color && imageKind && previewUri);

  const onPickLibrary = async () => {
    setPhotoSheetVisible(false);
    const result = await pickFromLibrary();
    if (!result) return;
    setImageKind('upload');
    setImageUri(result.uri);
  };

  const onTakePhoto = async () => {
    setPhotoSheetVisible(false);
    const result = await takePhoto();
    if (!result) return;
    setImageKind('camera');
    setImageUri(result.uri);
  };

  const onPasteLink = () => {
    setPhotoSheetVisible(false);
    setImageKind('link');
  };

  const onSave = async () => {
    if (!canSave || !category || !color || !imageKind) return;
    setError(null);
    try {
      await createItem.mutateAsync({
        title: title.trim(),
        category,
        color,
        image: { kind: imageKind, uri: previewUri },
      });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong saving this item.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={spacing.sm}>
          <Icon name="close" size={12} />
        </Pressable>
        <Text variant="body">Catalog an Item</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable style={styles.previewWrap} onPress={() => setPhotoSheetVisible(true)}>
          <GlassSurface shadow="none" radius={spacing.sm} style={styles.previewGlass} contentStyle={styles.previewFill}>
            {previewUri ? (
              <Image source={{ uri: previewUri }} style={styles.preview} contentFit="contain" />
            ) : (
              <View style={styles.previewPlaceholder}>
                <Icon name="plus" size={20} />
                <Text variant="satoshiBody" color="black">
                  Add Image
                </Text>
              </View>
            )}
          </GlassSurface>
        </Pressable>
        {imageKind === 'link' && (
          <FormField
            label="IMAGE URL"
            icon="link"
            value={imageUri}
            onChangeText={setImageUri}
            autoCapitalize="none"
            keyboardType="url"
            placeholder="https://…"
          />
        )}

        <FormField label="TITLE" icon="edit" value={title} onChangeText={setTitle} placeholder="Name this item" />

        <ExpandableChipField
          label="COLOR"
          icon="grid"
          options={ITEM_COLORS.map((c) => ({ value: c.label, label: c.label, dot: c.dot }))}
          value={color}
          onChange={setColor}
        />

        <ExpandableChipField
          label="CATEGORY"
          icon="category"
          options={ITEM_CATEGORIES.map((c) => ({ value: c, label: categoryLabel(c) }))}
          value={category}
          onChange={setCategory}
        />

        {error && (
          <Text variant="caption" color="gray">
            {error}
          </Text>
        )}

        <Button
          label={createItem.isPending ? 'Saving…' : 'Save Item'}
          onPress={onSave}
          disabled={!canSave || createItem.isPending}
        />
      </ScrollView>

      <ActionSheet visible={photoSheetVisible} onClose={() => setPhotoSheetVisible(false)} title="ADD IMAGE">
        <Pressable style={styles.sheetOption} onPress={onPickLibrary}>
          <Text variant="satoshiBody">Photo Library</Text>
        </Pressable>
        <Pressable style={styles.sheetOption} onPress={onTakePhoto}>
          <Text variant="satoshiBody">Take Photo</Text>
        </Pressable>
        <Pressable style={styles.sheetOption} onPress={onPasteLink}>
          <Text variant="satoshiBody">Paste a Link</Text>
        </Pressable>
      </ActionSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  headerSpacer: {
    width: 12,
  },
  content: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xxxl,
    gap: spacing.xxl,
  },
  previewWrap: {
    alignSelf: 'center',
    width: 160,
    height: 160,
  },
  previewGlass: {
    flex: 1,
  },
  previewFill: {
    flex: 1,
  },
  previewPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  sheetOption: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
});
