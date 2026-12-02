import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { FlowHeader } from '@/components/flow-header';
import { ItemDetailsSheet } from '@/components/item-details-sheet';
import {
  EMPTY_ITEM_FORM,
  isItemFormComplete,
  parsePrice,
  parseProductUrl,
  type ItemFormValues,
} from '@/components/item-form';
import { ItemRow } from '@/components/item-row';
import { SearchBar } from '@/components/search-bar';
import { OptionTiles, SheetTitle } from '@/components/source-options';
import { SourceSheet } from '@/components/source-sheet';
import { Text } from '@/components/text';
import { useCreateItem, useItems } from '@/data/items';
import { useGoBack } from '@/hooks/use-go-back';
import { useImagePicker } from '@/hooks/use-image-picker';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing } from '@/theme';
import {
  CATEGORY_LABELS,
  ITEM_CATEGORIES,
  type ClothingItem,
  type ImageSourceKind,
  type ItemCategory,
} from '@/types/domain';

// Bottom CTA: 43pt tall, sitting 16pt above the home-indicator inset.
const CTA_SPACE = 43 + spacing.lg * 2;

// A piece added on this screen but not saved yet.
type StagedItem = {
  id: string;
  category: ItemCategory;
  imageKind: ImageSourceKind;
  imageUri: string;
  values: ItemFormValues;
};

type DetailsState =
  | { mode: 'create'; category: ItemCategory; imageKind: ImageSourceKind; imageUri: string; values: ItemFormValues }
  | { mode: 'edit'; id: string; category: ItemCategory; imageUri: string; values: ItemFormValues };

type Row =
  | { kind: 'header'; key: string; label: string }
  | { kind: 'staged'; key: string; item: ClothingItem; last: boolean }
  | { kind: 'wardrobe'; key: string; item: ClothingItem; last: boolean };

function toClothingItem(staged: StagedItem): ClothingItem {
  return {
    id: staged.id,
    title: staged.values.title,
    category: staged.category,
    brand: staged.values.brand || null,
    price: parsePrice(staged.values.price),
    color: staged.values.color ?? '',
    imageUrl: staged.imageUri,
    cutoutImageUrl: null,
  };
}

// The short version of logging: add pieces to the wardrobe without building an
// outfit. "Add New" → category → photo source → details; added pieces gather
// at the top (selected) and are all saved together with the bottom button.
// The wardrobe below is searchable, to check whether a piece is already in.
export default function CatalogItemScreen() {
  const goBack = useGoBack();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { pickFromLibrary, takePhoto } = useImagePicker();
  const { data: wardrobe = [], isLoading } = useItems();
  const createItem = useCreateItem();

  const [staged, setStaged] = useState<StagedItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [newCategory, setNewCategory] = useState<ItemCategory | null>(null);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [details, setDetails] = useState<DetailsState | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const finished = useRef(false);

  // Leaving with unsaved pieces asks first.
  usePreventRemove(staged.length > 0 && progress === null, ({ data }) => {
    if (finished.current) {
      navigation.dispatch(data.action);
      return;
    }
    const count = staged.length;
    Alert.alert(`Discard ${count} unsaved ${count === 1 ? 'piece' : 'pieces'}?`, undefined, [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const pickCategory = (category: ItemCategory) => {
    setNewCategory(category);
    setCategoryOpen(false);
    runAfterSheetCloses(() => setSourceOpen(true));
  };

  const startCreate = (imageKind: ImageSourceKind, imageUri: string) => {
    if (!newCategory) return;
    setDetails({ mode: 'create', category: newCategory, imageKind, imageUri, values: EMPTY_ITEM_FORM });
  };

  const onSaveDetails = () => {
    if (!details || !isItemFormComplete(details.values)) return;
    if (details.mode === 'create') {
      const id = `staged-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setStaged((current) => [
        { id, category: details.category, imageKind: details.imageKind, imageUri: details.imageUri, values: details.values },
        ...current,
      ]);
      setSelectedIds((ids) => [...ids, id]);
    } else {
      setStaged((current) => current.map((s) => (s.id === details.id ? { ...s, values: details.values } : s)));
    }
    setDetails(null);
  };

  const onEdit = (id: string) => {
    const item = staged.find((s) => s.id === id);
    if (item) setDetails({ mode: 'edit', id, category: item.category, imageUri: item.imageUri, values: item.values });
  };

  const onRemove = (id: string) => {
    setStaged((current) => current.filter((s) => s.id !== id));
    setSelectedIds((ids) => ids.filter((x) => x !== id));
  };

  const toggle = (id: string) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  // Saves the selected pieces one by one; any that fail stay on screen.
  const onSaveAll = async () => {
    const toSave = staged.filter((s) => selectedIds.includes(s.id));
    if (toSave.length === 0) return;
    setError(null);
    setProgress({ done: 0, total: toSave.length });
    const saved: string[] = [];
    try {
      for (const item of toSave) {
        await createItem.mutateAsync({
          title: item.values.title.trim(),
          brand: item.values.brand.trim(),
          price: parsePrice(item.values.price),
          visibility: item.values.visibility,
          productUrl: parseProductUrl(item.values.productUrl),
          color: item.values.color!,
          category: item.category,
          image: { kind: item.imageKind, uri: item.imageUri },
        });
        saved.push(item.id);
        setProgress({ done: saved.length, total: toSave.length });
      }
      finished.current = true;
      goBack();
    } catch (e) {
      setStaged((current) => current.filter((s) => !saved.includes(s.id)));
      setSelectedIds((ids) => ids.filter((id) => !saved.includes(id)));
      setError(errorMessage(e, 'Something went wrong saving these pieces.'));
    } finally {
      setProgress(null);
    }
  };

  const needle = query.trim().toLowerCase();
  const matches = (item: ClothingItem) =>
    !needle || `${item.title} ${item.brand ?? ''} ${CATEGORY_LABELS[item.category].plural}`.toLowerCase().includes(needle);
  const stagedItems = staged.map(toClothingItem).filter(matches);
  const wardrobeItems = wardrobe.filter(matches);

  const rows: Row[] = [];
  if (stagedItems.length > 0) {
    rows.push({ kind: 'header', key: 'h-staged', label: 'Just added' });
    stagedItems.forEach((item, i) =>
      rows.push({ kind: 'staged', key: item.id, item, last: i === stagedItems.length - 1 }),
    );
  }
  if (wardrobeItems.length > 0) {
    rows.push({ kind: 'header', key: 'h-wardrobe', label: 'In your wardrobe' });
    wardrobeItems.forEach((item, i) =>
      rows.push({ kind: 'wardrobe', key: item.id, item, last: i === wardrobeItems.length - 1 }),
    );
  }

  const count = selectedIds.length;
  const ctaLabel = progress
    ? `Saving ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
    : count === 0
      ? 'Add to wardrobe'
      : `Add (${count}) ${count === 1 ? 'item' : 'items'} to wardrobe`;
  const detailsSingular = details ? CATEGORY_LABELS[details.category].singular.toLowerCase() : '';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.top}>
        <FlowHeader
          title="Catalog an Item"
          onBack={goBack}
          action={<Button label="Add New" size="small" onPress={() => setCategoryOpen(true)} />}
        />
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search wardrobe..." />
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.key}
          contentContainerStyle={{ paddingBottom: insets.bottom + CTA_SPACE }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text variant="label" color="gray" style={styles.empty}>
              {needle ? 'No matches in your wardrobe.' : 'Your wardrobe is empty.\nClick “Add New” to start.'}
            </Text>
          }
          renderItem={({ item: row }) => {
            if (row.kind === 'header') {
              return (
                <Text variant="caption" style={styles.sectionLabel}>
                  {row.label}
                </Text>
              );
            }
            if (row.kind === 'staged') {
              return (
                <ItemRow
                  item={row.item}
                  selected={selectedIds.includes(row.item.id)}
                  onPress={() => toggle(row.item.id)}
                  showDivider={!row.last}
                  onEdit={() => onEdit(row.item.id)}
                  onDelete={() => onRemove(row.item.id)}
                />
              );
            }
            // Already in the wardrobe — shown for reference only.
            return <ItemRow item={row.item} showDivider={!row.last} />;
          }}
        />
      )}

      <View style={[styles.cta, { bottom: insets.bottom + spacing.lg }]}>
        {error && (
          <Text variant="caption" color="gray" style={styles.error}>
            {error}
          </Text>
        )}
        <Button label={ctaLabel} size="large" onPress={onSaveAll} disabled={count === 0 || progress !== null} />
      </View>

      <ActionSheet visible={categoryOpen} onClose={() => setCategoryOpen(false)}>
        <View style={styles.categorySheet}>
          <SheetTitle title="Add new..." />
          <OptionTiles
            tiles={ITEM_CATEGORIES.map((category) => ({
              icon: category,
              label: CATEGORY_LABELS[category].plural,
              onPress: () => pickCategory(category),
            }))}
          />
        </View>
      </ActionSheet>

      <SourceSheet
        visible={sourceOpen}
        action={`Add new ${newCategory ? CATEGORY_LABELS[newCategory].singular.toLowerCase() : 'item'}`}
        onClose={() => setSourceOpen(false)}
        onPhotos={async () => {
          const image = await pickFromLibrary({ preserveOriginal: true });
          if (image) startCreate('upload', image.uri);
        }}
        onScan={async () => {
          const image = await takePhoto({ preserveOriginal: true });
          if (image) startCreate('camera', image.uri);
        }}
        onLink={(url) => startCreate('link', url)}
      />

      <ItemDetailsSheet
        visible={details !== null}
        onClose={() => setDetails(null)}
        heading={`${details?.mode === 'edit' ? 'Edit' : 'Add new'} ${detailsSingular}`}
        imageUri={details?.imageUri ?? null}
        category={details?.category ?? 'top'}
        values={details?.values ?? EMPTY_ITEM_FORM}
        onChange={(values) => details && setDetails({ ...details, values })}
        onSave={onSaveDetails}
        saveLabel={details?.mode === 'edit' ? 'Save changes' : 'Add to list'}
      />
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
  loading: {
    marginTop: spacing.xxl,
  },
  empty: {
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
  },
  sectionLabel: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
  },
  cta: {
    position: 'absolute',
    left: 22,
    right: 22,
    gap: spacing.sm,
  },
  error: {
    textAlign: 'center',
  },
  categorySheet: {
    alignItems: 'center',
    gap: spacing.xl,
  },
});
