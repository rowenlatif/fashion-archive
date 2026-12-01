import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { DatePickerSheet } from '@/components/date-picker-sheet';
import { FlowSelectField, FlowTextField } from '@/components/flow-field';
import { FlowHeader } from '@/components/flow-header';
import { OutfitPreview } from '@/components/outfit-preview';
import { Text } from '@/components/text';
import { EVENT_TYPES } from '@/data/event-types';
import { useOutfitDraft } from '@/data/outfit-draft';
import { useCreateOutfit, useUpdateOutfit } from '@/data/outfits';
import { useGoBack } from '@/hooks/use-go-back';
import { toIsoDate } from '@/lib/dates';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing } from '@/theme';

const PREVIEW_HEIGHT = 334;
const CTA_SPACE = 43 + spacing.lg * 2;

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Step 4: title, occasion and date, then post.
export default function OutfitDetailsScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const draft = useOutfitDraft();
  const createOutfit = useCreateOutfit();
  const updateOutfit = useUpdateOutfit();
  const [occasionOpen, setOccasionOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!draft.photo) return <Redirect href="/log-outfit" />;
  const photo = draft.photo;
  const occasion = EVENT_TYPES.find((tag) => tag.id === draft.tagId);
  const saving = createOutfit.isPending || updateOutfit.isPending;

  const onPost = async () => {
    if (!draft.tagId) return;
    setError(null);
    const fields = {
      wornDate: toIsoDate(draft.date),
      title: draft.title.trim(),
      tagId: draft.tagId,
      itemIds: draft.items.map((item) => item.id),
    };
    try {
      if (draft.editingOutfitId) {
        const id = draft.editingOutfitId;
        await updateOutfit.mutateAsync({ id, ...fields });
        // Close the editor and land back on the outfit's detail page.
        draft.markFinished();
        router.dismissTo({ pathname: '/outfit/[id]', params: { id } });
        return;
      }
      const outfit = await createOutfit.mutateAsync({ photoUri: photo.uri, ...fields });
      // Close the whole logging flow (skipping the save-or-delete sheet), then
      // open the new outfit.
      draft.markFinished();
      router.dismissTo('/');
      router.push(`/outfit/${outfit.id}`);
    } catch (e) {
      setError(errorMessage(e, 'Something went wrong posting this outfit.'));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + CTA_SPACE }]}
        keyboardShouldPersistTaps="handled">
        <FlowHeader title={draft.editingOutfitId ? 'Edit Outfit' : 'Log an Outfit'} onBack={goBack} />
        <OutfitPreview photo={photo} style={styles.preview} />
        <View style={styles.fields}>
          <FlowTextField
            icon="edit"
            placeholder="Outfit title"
            value={draft.title}
            onChangeText={draft.setTitle}
          />
          <FlowSelectField
            icon="time"
            placeholder="Occasion"
            value={occasion?.label}
            expanded={occasionOpen}
            onPress={() => setOccasionOpen((open) => !open)}>
            {EVENT_TYPES.map((tag) => (
              <Chip
                key={tag.id}
                label={tag.label}
                selected={draft.tagId === tag.id}
                onPress={() => {
                  draft.setTagId(tag.id);
                  setOccasionOpen(false);
                }}
              />
            ))}
          </FlowSelectField>
          <FlowSelectField
            icon="calendar"
            placeholder="Date"
            value={formatDisplayDate(draft.date)}
            expanded={dateOpen}
            onPress={() => setDateOpen(true)}
          />
        </View>
        {error && (
          <Text variant="caption" color="gray" style={styles.error}>
            {error}
          </Text>
        )}
      </ScrollView>

      <View style={[styles.cta, { bottom: insets.bottom + spacing.lg }]}>
        <Button
          label={
            draft.editingOutfitId
              ? saving
                ? 'Saving…'
                : 'Save changes'
              : saving
                ? 'Posting…'
                : 'Post!'
          }
          size="large"
          onPress={onPost}
          disabled={!draft.tagId || saving}
        />
      </View>

      <DatePickerSheet
        visible={dateOpen}
        value={draft.date}
        onClose={() => setDateOpen(false)}
        onChange={draft.setDate}
      />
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
  preview: {
    height: PREVIEW_HEIGHT,
  },
  fields: {
    paddingHorizontal: spacing.xl,
  },
  error: {
    paddingHorizontal: spacing.xl,
  },
  cta: {
    position: 'absolute',
    left: 22,
    right: 22,
  },
});
