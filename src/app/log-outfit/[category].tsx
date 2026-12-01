import { Image } from 'expo-image';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { FlowHeader } from '@/components/flow-header';
import { Icon } from '@/components/icon';
import { EMPTY_ITEM_FORM, isItemFormComplete, ItemForm, type ItemFormValues } from '@/components/item-form';
import { ItemRow } from '@/components/item-row';
import { SourceSheet } from '@/components/source-sheet';
import { Text } from '@/components/text';
import { useCreateItem, useDeleteItem, useItems, useUpdateItem } from '@/data/items';
import { useOutfitDraft } from '@/data/outfit-draft';
import { useGoBack } from '@/hooks/use-go-back';
import { useImagePicker } from '@/hooks/use-image-picker';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing, typography } from '@/theme';
import { CATEGORY_LABELS, isItemCategory, type ClothingItem, type ImageSourceKind, type ItemCategory } from '@/types/domain';

// Bottom CTA: 43pt tall, sitting 16pt above the home-indicator inset.
const CTA_SPACE = 43 + spacing.lg * 2;

type SheetState =
  | { mode: 'create'; imageKind: ImageSourceKind; imageUri: string; values: ItemFormValues }
  | { mode: 'edit'; item: ClothingItem; values: ItemFormValues };

export default function CategoryItemsRoute() {
  const { category } = useLocalSearchParams<{ category: string }>();
  if (!isItemCategory(category)) return <Redirect href="/log-outfit/build" />;
  return <CategoryItemsScreen category={category} />;
}

// Step 3: pick pieces of one category for the outfit — from the closet, or
// "Add New" to photograph a new piece. Pieces created here (this session only)
// can be swiped to edit or delete.
function CategoryItemsScreen({ category }: { category: ItemCategory }) {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const draft = useOutfitDraft();
  const { data: allItems = [], isLoading, error: loadError } = useItems();
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();
  const deleteItem = useDeleteItem();
  const { pickFromLibrary, takePhoto } = useImagePicker();

  const labels = CATEGORY_LABELS[category];
  const initialIds = useMemo(
    () => draft.items.filter((item) => item.category === category).map((item) => item.id),
    // Seed once from what the outfit already has; later edits are local until "Add".
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(initialIds);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [sheetError, setSheetError] = useState<string | null>(null);

  const categoryItems = allItems.filter((item) => item.category === category);
  const needle = query.trim().toLowerCase();
  const visibleItems = needle
    ? categoryItems.filter((item) => `${item.title} ${item.brand ?? ''}`.toLowerCase().includes(needle))
    : categoryItems;

  const toggle = (id: string) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const [sourceOpen, setSourceOpen] = useState(false);

  // "Add New" first asks where the photo comes from (photos, link or camera).
  const startCreate = (kind: ImageSourceKind, uri: string) => {
    setSheetError(null);
    setSheet({ mode: 'create', imageKind: kind, imageUri: uri, values: EMPTY_ITEM_FORM });
  };
  const fromPhotos = async () => {
    const image = await pickFromLibrary({ preserveOriginal: true });
    if (image) startCreate('upload', image.uri);
  };
  const fromCamera = async () => {
    const image = await takePhoto({ preserveOriginal: true });
    if (image) startCreate('camera', image.uri);
  };

  const onEdit = (item: ClothingItem) => {
    setSheetError(null);
    setSheet({ mode: 'edit', item, values: { title: item.title, brand: item.brand ?? '', color: item.color } });
  };

  const onDelete = (item: ClothingItem) =>
    Alert.alert(`Delete "${item.title}"?`, 'This removes it from your wardrobe.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteItem.mutateAsync(item.id);
          setSelectedIds((ids) => ids.filter((id) => id !== item.id));
          draft.removeItem(item.id);
        },
      },
    ]);

  const onSaveSheet = async () => {
    if (!sheet || !isItemFormComplete(sheet.values)) return;
    const fields = {
      title: sheet.values.title.trim(),
      brand: sheet.values.brand.trim(),
      color: sheet.values.color!,
      category,
    };
    setSheetError(null);
    try {
      if (sheet.mode === 'create') {
        const item = await createItem.mutateAsync({ ...fields, image: { kind: sheet.imageKind, uri: sheet.imageUri } });
        draft.markCreated(item.id);
        // A freshly added piece is almost always meant for this outfit.
        setSelectedIds((ids) => [...ids, item.id]);
      } else {
        const item = await updateItem.mutateAsync({ ...fields, id: sheet.item.id });
        draft.replaceItem(item);
      }
      setSheet(null);
    } catch (e) {
      setSheetError(errorMessage(e, 'Something went wrong saving this item.'));
    }
  };

  const onCommit = () => {
    draft.setCategoryItems(
      category,
      selectedIds.map((id) => allItems.find((item) => item.id === id)).filter((item) => item !== undefined),
    );
    goBack();
  };

  const count = selectedIds.length;
  const ctaLabel =
    count > 0 ? `Add (${count}) selected to outfit` : initialIds.length > 0 ? 'Remove from outfit' : 'Add to outfit';
  const saving = createItem.isPending || updateItem.isPending;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.top}>
        <FlowHeader
          title={labels.plural}
          onBack={goBack}
          action={<Button label="Add New" size="small" onPress={() => setSourceOpen(true)} />}
        />
        <View style={styles.search}>
          <View style={styles.searchField}>
            <Icon name="search" color="gray" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor={colors.text.gray}
              style={styles.searchInput}
              returnKeyType="search"
            />
          </View>
          {/* Filtering by finer detail (neckline, sleeve…) arrives in Phase 2. */}
          <Icon name="filter" color="gray" />
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <FlatList
          data={visibleItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + CTA_SPACE }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text variant="label" color="gray" style={styles.empty}>
              {loadError
                ? errorMessage(loadError, 'Couldn’t load your wardrobe.')
                : needle
                ? 'No matches.'
                : `Looks like you have no ${labels.plural.toLowerCase()} yet!\nClick “Add New” to start.`}
            </Text>
          }
          renderItem={({ item, index }) => {
            const createdNow = draft.createdItemIds.has(item.id);
            return (
              <ItemRow
                item={item}
                selected={selectedIds.includes(item.id)}
                onPress={() => toggle(item.id)}
                showDivider={index < visibleItems.length - 1}
                onEdit={createdNow ? () => onEdit(item) : undefined}
                onDelete={createdNow ? () => onDelete(item) : undefined}
              />
            );
          }}
        />
      )}

      <View style={[styles.cta, { bottom: insets.bottom + spacing.lg }]}>
        <Button
          label={ctaLabel}
          size="large"
          onPress={onCommit}
          disabled={count === 0 && initialIds.length === 0}
        />
      </View>

      <SourceSheet
        visible={sourceOpen}
        action={`Add new ${labels.singular.toLowerCase()}`}
        onClose={() => setSourceOpen(false)}
        onPhotos={fromPhotos}
        onScan={fromCamera}
        onLink={(url) => startCreate('link', url)}
      />

      <ActionSheet visible={sheet !== null} onClose={() => setSheet(null)}>
        {sheet && (
          <View style={styles.sheet}>
            <Text variant="label" style={styles.sheetTitle}>
              {sheet.mode === 'create' ? `Add new ${labels.singular.toLowerCase()}` : `Edit ${labels.singular.toLowerCase()}`}
            </Text>
            <Image
              source={{ uri: sheet.mode === 'create' ? sheet.imageUri : (sheet.item.cutoutImageUrl ?? sheet.item.imageUrl) }}
              style={styles.sheetImage}
              contentFit="contain"
            />
            <ItemForm
              category={category}
              values={sheet.values}
              onChange={(values) => setSheet({ ...sheet, values })}
            />
            {sheetError && (
              <Text variant="caption" color="gray">
                {sheetError}
              </Text>
            )}
            <Button
              label={saving ? 'Saving…' : sheet.mode === 'create' ? 'Add to wardrobe' : 'Save changes'}
              size="large"
              onPress={onSaveSheet}
              disabled={!isItemFormComplete(sheet.values) || saving}
            />
          </View>
        )}
      </ActionSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  top: {
    gap: 17,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: spacing.xs,
    backgroundColor: colors.background.gray50,
  },
  searchField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  searchInput: {
    ...typography.ibmBody,
    flex: 1,
    padding: 0,
    color: colors.text.black,
  },
  loading: {
    marginTop: spacing.xxl,
  },
  empty: {
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
  },
  cta: {
    position: 'absolute',
    left: 22,
    right: 22,
  },
  sheet: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  sheetTitle: {
    textAlign: 'center',
  },
  sheetImage: {
    width: 177,
    height: 203,
  },
});
