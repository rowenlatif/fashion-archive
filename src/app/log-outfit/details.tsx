import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { DatePickerSheet } from '@/components/date-picker-sheet';
import { FlowSelectField, FlowTextField } from '@/components/flow-field';
import { FlowHeader } from '@/components/flow-header';
import { OutfitPreview } from '@/components/outfit-preview';
import { PostedCelebration } from '@/components/posted-celebration';
import { Text } from '@/components/text';
import { EVENT_TYPES } from '@/data/event-types';
import { useOutfitDraft, type DraftPhoto } from '@/data/outfit-draft';
import { formatOutfitDate, useCreateOutfit, useOutfits, useUpdateOutfit } from '@/data/outfits';
import { VISIBILITY_LABELS, VISIBILITY_OPTIONS } from '@/data/visibility';
import { useGoBack } from '@/hooks/use-go-back';
import { toIsoDate } from '@/lib/dates';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing } from '@/theme';

const PREVIEW_HEIGHT = 334;
const CTA_SPACE = 43 + spacing.lg * 2;
// Freeform canvas proportions if the editor never reported them.
const DEFAULT_CANVAS_ASPECT = 0.6;

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Step 4: title, occasion and date, then post. A freeform collage is
// snapshotted here on posting; that image is what the gallery shows.
export default function OutfitDetailsScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const draft = useOutfitDraft();
  const createOutfit = useCreateOutfit();
  const updateOutfit = useUpdateOutfit();
  const { data: outfits = [] } = useOutfits();
  // Set once a new outfit is posted: plays the "cover" reveal, then opens it.
  const [posted, setPosted] = useState<{ id: string; lookNumber: number; photo: DraftPhoto } | null>(null);
  const collageRef = useRef<View>(null);
  const [occasionOpen, setOccasionOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [visibilityOpen, setVisibilityOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const freeform = draft.kind === 'freeform';
  if (!draft.photo && !freeform) return <Redirect href="/log-outfit" />;
  const photo = draft.photo;
  const canvasAspect = draft.canvasAspect ?? DEFAULT_CANVAS_ASPECT;

  // The arranged collage as a transparent PNG, at the editor's proportions.
  const snapshotCollage = async (): Promise<DraftPhoto> => {
    const uri = await captureRef(collageRef, { format: 'png', quality: 1, result: 'tmpfile' });
    return { uri, width: Math.round(PREVIEW_HEIGHT * canvasAspect), height: PREVIEW_HEIGHT };
  };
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
      layout: { offsets: draft.pieceOffsets, ...(freeform ? { canvasAspect, canvas: draft.canvas } : {}) },
      visibility: draft.visibility,
    };
    try {
      const snapshot = freeform ? await snapshotCollage() : null;
      if (draft.editingOutfitId) {
        const id = draft.editingOutfitId;
        // A re-arranged collage gets a fresh snapshot; model photos stay.
        await updateOutfit.mutateAsync({ id, ...fields, photoUri: snapshot?.uri });
        // Close the editor and land back on the outfit's detail page.
        draft.markFinished();
        router.dismissTo({ pathname: '/outfit/[id]', params: { id } });
        return;
      }
      const lookNumber = outfits.length + 1;
      const shown = snapshot ?? photo!;
      const outfit = await createOutfit.mutateAsync({ photoUri: shown.uri, kind: draft.kind, ...fields });
      // Skip the save-or-delete sheet from here on, and celebrate.
      draft.markFinished();
      setPosted({ id: outfit.id, lookNumber, photo: shown });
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
        {freeform ? (
          <OutfitPreview
            ref={collageRef}
            photo={null}
            freeform
            items={draft.items}
            offsets={draft.pieceOffsets}
            canvas={draft.canvas}
            style={[styles.collage, { aspectRatio: canvasAspect }]}
          />
        ) : (
          <OutfitPreview photo={photo} style={styles.preview} />
        )}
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
          <FlowSelectField
            icon="eye"
            placeholder="Who sees it"
            value={VISIBILITY_LABELS[draft.visibility]}
            expanded={visibilityOpen}
            onPress={() => setVisibilityOpen((open) => !open)}>
            {VISIBILITY_OPTIONS.map((option) => (
              <Chip
                key={option}
                label={VISIBILITY_LABELS[option]}
                selected={draft.visibility === option}
                onPress={() => {
                  draft.setVisibility(option);
                  setVisibilityOpen(false);
                }}
              />
            ))}
          </FlowSelectField>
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

      {posted && (
        <PostedCelebration
          photo={posted.photo}
          title={draft.title.trim() || 'untitled'}
          lookNumber={posted.lookNumber}
          occasion={occasion?.label}
          date={formatOutfitDate(toIsoDate(draft.date))}
          pieces={draft.items.map((item) => item.title)}
          colors={[...new Set(draft.items.map((item) => item.color))]}
          onPostToFeed={() => {
            // Close the logging flow, then start a post with the new outfit.
            router.dismissTo('/');
            router.push({ pathname: '/create-post', params: { outfit: posted.id } });
          }}
          onClose={() => {
            // Close the whole logging flow, then open the new outfit.
            router.dismissTo('/');
            router.push(`/outfit/${posted.id}`);
          }}
        />
      )}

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
  // Same proportions as the editor's canvas, so the arrangement matches.
  collage: {
    height: PREVIEW_HEIGHT,
    alignSelf: 'center',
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
