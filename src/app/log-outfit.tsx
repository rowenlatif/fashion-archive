import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { AnimatedChevron } from '@/components/animated-chevron';
import { Button } from '@/components/button';
import { DatePickerSheet } from '@/components/date-picker-sheet';
import { ExpandableChipField } from '@/components/expandable-chip-field';
import { FormField } from '@/components/form-field';
import { GlassSurface } from '@/components/glass-surface';
import { Icon } from '@/components/icon';
import { ItemPicker } from '@/components/item-picker';
import { Text } from '@/components/text';
import { EVENT_TYPES } from '@/data/event-types';
import { useCreateOutfit } from '@/data/outfits';
import { useImagePicker } from '@/hooks/use-image-picker';
import { colors, spacing } from '@/theme';

const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export default function LogOutfitScreen() {
  const router = useRouter();
  const { pickFromLibrary, takePhoto } = useImagePicker();
  const createOutfit = useCreateOutfit();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [tagId, setTagId] = useState<string | null>(null);
  const [date, setDate] = useState(() => new Date());
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [photoSheetVisible, setPhotoSheetVisible] = useState(false);
  const [dateSheetVisible, setDateSheetVisible] = useState(false);

  const canSave = Boolean(photoUri && tagId && title.trim());

  const toggleItem = (id: string) => {
    setSelectedItemIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const onSave = async () => {
    if (!canSave || !photoUri || !tagId) return;
    setError(null);
    try {
      const outfit = await createOutfit.mutateAsync({
        photoUri,
        wornDate: toISODate(date),
        title: title.trim(),
        tagId,
        itemIds: selectedItemIds,
      });
      router.replace(`/outfit/${outfit.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong saving this outfit.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={spacing.sm}>
          <Icon name="close" size={12} />
        </Pressable>
        <Text variant="body">Log an Outfit</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable style={styles.previewWrap} onPress={() => setPhotoSheetVisible(true)}>
          <GlassSurface shadow="none" radius={spacing.sm} style={styles.previewGlass} contentStyle={styles.previewFill}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.preview} contentFit="cover" />
            ) : (
              <View style={styles.previewPlaceholder}>
                <Icon name="plus" size={20} />
                <Text variant="satoshiBody" color="black">
                  Add Outfit Photo
                </Text>
              </View>
            )}
          </GlassSurface>
        </Pressable>

        <ItemPicker
          selectedIds={selectedItemIds}
          onToggle={toggleItem}
          onAddNew={() => router.push('/catalog-item-modal')}
        />

        <ExpandableChipField
          label="EVENT TYPE"
          icon="time"
          options={EVENT_TYPES.map((tag) => ({ value: tag.id, label: tag.label }))}
          value={tagId}
          onChange={setTagId}
        />

        <View style={styles.field}>
          <View style={styles.fieldRow}>
            <View style={styles.labelRow}>
              <Icon name="calendar" size={12} color="gray" />
              <Text variant="caption" color="gray">
                DATE
              </Text>
            </View>
            <View style={styles.fieldControl}>
              <Text variant="mono">{formatDisplayDate(date)}</Text>
              <Pressable onPress={() => setDateSheetVisible(true)} hitSlop={spacing.sm}>
                <AnimatedChevron expanded={dateSheetVisible} color="gray" />
              </Pressable>
            </View>
          </View>
        </View>

        <FormField
          label="TITLE"
          icon="edit"
          value={title}
          onChangeText={setTitle}
          placeholder="Name this outfit"
        />

        {error && (
          <Text variant="caption" color="gray">
            {error}
          </Text>
        )}

        <Button
          label={createOutfit.isPending ? 'Saving…' : 'Save Outfit'}
          onPress={onSave}
          disabled={!canSave || createOutfit.isPending}
        />
      </ScrollView>

      <ActionSheet visible={photoSheetVisible} onClose={() => setPhotoSheetVisible(false)} title="ADD PHOTO">
        <Pressable
          style={styles.sheetOption}
          onPress={async () => {
            setPhotoSheetVisible(false);
            const result = await pickFromLibrary();
            if (result) setPhotoUri(result.uri);
          }}>
          <Text variant="satoshiBody">Photo Library</Text>
        </Pressable>
        <Pressable
          style={styles.sheetOption}
          onPress={async () => {
            setPhotoSheetVisible(false);
            const result = await takePhoto();
            if (result) setPhotoUri(result.uri);
          }}>
          <Text variant="satoshiBody">Take Photo</Text>
        </Pressable>
      </ActionSheet>

      <DatePickerSheet
        visible={dateSheetVisible}
        value={date}
        onClose={() => setDateSheetVisible(false)}
        onChange={setDate}
      />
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
    height: 200,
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
  field: {
    gap: spacing.sm,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 24,
  },
  fieldControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sheetOption: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
});
