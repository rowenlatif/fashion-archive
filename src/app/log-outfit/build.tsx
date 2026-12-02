import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ActionSheet } from '@/components/action-sheet';
import { CategoryChips } from '@/components/category-chips';
import { Chip } from '@/components/chip';
import { FlowHeader } from '@/components/flow-header';
import { Icon, type IconName } from '@/components/icon';
import { OutfitPreview } from '@/components/outfit-preview';
import { Text } from '@/components/text';
import { CANVAS_COLORS, CANVAS_PATTERNS, newSticker, STICKERS } from '@/data/canvas';
import { hasBasicPieces, useOutfitDraft } from '@/data/outfit-draft';
import { useDeleteOutfit } from '@/data/outfits';
import { useGoBack } from '@/hooks/use-go-back';
import { errorMessage } from '@/lib/error-message';
import { colors, radii, spacing, typography } from '@/theme';

// Step 2: the outfit "home". The full-body photo sits front and center with
// every added piece floating around it; each category chip opens that
// category's list to pick from the closet or add something new. In freeform
// (opened with ?freeform=1) there's no photo: the pieces form a collage on a
// canvas you can dress up: a background color and pattern, stickers, and a
// strip of the outfit's colors. Drag anything onto the trash can (it appears
// at the bottom while dragging) to take it off. When editing a posted outfit,
// this is also where it can be deleted.
export default function BuildOutfitScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const draft = useOutfitDraft();
  const { photo, items, editingOutfitId, startFreeform } = draft;
  const params = useLocalSearchParams<{ freeform?: string }>();
  const freeform = draft.kind === 'freeform' || params.freeform === '1';

  useEffect(() => {
    if (params.freeform === '1' && draft.kind !== 'freeform') startFreeform();
  }, [params.freeform, draft.kind, startFreeform]);
  const deleteOutfit = useDeleteOutfit();
  const [sheet, setSheet] = useState<'background' | 'stickers' | null>(null);
  // Posting needs the basics: a dress, or a top and a bottom.
  const ready = hasBasicPieces(items);

  // Reached without a photo (e.g. reload mid-flow) — start over at step 1.
  if (!photo && !freeform) return <Redirect href="/log-outfit" />;

  const confirmDelete = () => {
    if (!editingOutfitId) return;
    Alert.alert('Delete this outfit?', 'The pieces stay in your wardrobe.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteOutfit.mutateAsync(editingOutfitId);
            // The outfit's detail page is gone too — return to the library.
            draft.markFinished();
            router.dismissTo('/');
          } catch (e) {
            Alert.alert('Couldn’t delete this outfit', errorMessage(e, 'Please try again.'));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <FlowHeader
          title={editingOutfitId ? 'Edit Outfit' : 'Log an Outfit'}
          onBack={goBack}
          leading={
            editingOutfitId &&
            (deleteOutfit.isPending ? (
              <ActivityIndicator />
            ) : (
              <Pressable onPress={confirmDelete} hitSlop={spacing.sm} accessibilityLabel="Delete outfit">
                <Icon name="trash" />
              </Pressable>
            ))
          }
          action={
            <Button label="Next" size="small" onPress={() => router.push('/log-outfit/details')} disabled={!ready} />
          }
        />
      </View>
      <OutfitPreview
        photo={photo}
        items={items}
        offsets={draft.pieceOffsets}
        onMovePiece={draft.setPieceOffset}
        onRemovePiece={draft.removeItem}
        freeform={freeform}
        canvas={freeform ? draft.canvas : undefined}
        onMoveSticker={(id, x, y) =>
          draft.setCanvas((c) => ({ ...c, stickers: c.stickers.map((s) => (s.id === id ? { ...s, x, y } : s)) }))
        }
        onRemoveSticker={(id) => draft.setCanvas((c) => ({ ...c, stickers: c.stickers.filter((s) => s.id !== id) }))}
        onCanvasAspect={freeform ? draft.setCanvasAspect : undefined}
        emptyHint={
          <Text variant="label" color="gray" style={styles.hint}>
            This is freeform. Add pieces from the categories below, then drag them anywhere on the canvas to arrange
            your look.
          </Text>
        }
        style={styles.preview}
      />
      {freeform && (
        <View style={styles.tools}>
          <Tool icon="color" label="Background" onPress={() => setSheet('background')} />
          <Tool icon="sparkle" label="Stickers" onPress={() => setSheet('stickers')} />
          <Tool
            icon="multiselect"
            label="Palette"
            active={draft.canvas.showPalette}
            onPress={() => draft.setCanvas((c) => ({ ...c, showPalette: !c.showPalette }))}
          />
        </View>
      )}
      <CategoryChips
        onPress={(category) => router.push({ pathname: '/log-outfit/[category]', params: { category } })}
      />

      <ActionSheet visible={sheet === 'background'} onClose={() => setSheet(null)} title="Background">
        <View style={styles.swatches}>
          {CANVAS_COLORS.map((c) => (
            <Pressable
              key={c.value}
              onPress={() => draft.setCanvas((canvas) => ({ ...canvas, color: c.value }))}
              style={[
                styles.swatch,
                { backgroundColor: colors.canvas[c.value] },
                draft.canvas.color === c.value && styles.swatchSelected,
              ]}
              accessibilityLabel={c.label}
              accessibilityState={{ selected: draft.canvas.color === c.value }}
            />
          ))}
        </View>
        <View style={styles.patterns}>
          {CANVAS_PATTERNS.map((p) => (
            <Chip
              key={p.value}
              label={p.label}
              selected={draft.canvas.pattern === p.value}
              onPress={() => draft.setCanvas((canvas) => ({ ...canvas, pattern: p.value }))}
            />
          ))}
        </View>
      </ActionSheet>

      <ActionSheet visible={sheet === 'stickers'} onClose={() => setSheet(null)} title="Stickers">
        <Text variant="mono" color="gray">
          Tap to add, drag to place, drag onto the trash to remove.
        </Text>
        <View style={styles.stickerSheet}>
          {STICKERS.map((sticker) => (
            <Pressable
              key={sticker.kind}
              style={styles.stickerOption}
              onPress={() => {
                draft.setCanvas((c) => ({
                  ...c,
                  stickers: [...c.stickers, newSticker(sticker.kind, c.stickers.length)],
                }));
                setSheet(null);
              }}>
              <Text
                style={
                  sticker.style === 'symbol'
                    ? styles.stickerSymbol
                    : sticker.style === 'handwritten'
                      ? styles.stickerWord
                      : styles.stickerTag
                }>
                {sticker.text}
              </Text>
            </Pressable>
          ))}
        </View>
      </ActionSheet>
    </SafeAreaView>
  );
}

function Tool({
  icon,
  label,
  active = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.tool, active && styles.toolActive]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}>
      <Icon name={icon} color={active ? 'white' : 'black'} />
      <Text variant="mono" color={active ? 'white' : 'black'}>
        {label}
      </Text>
    </Pressable>
  );
}

const SWATCH = 36;

const styles = StyleSheet.create({
  // Background, Stickers, Palette — above the categories.
  tools: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  tool: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
    borderRadius: radii.tile,
  },
  toolActive: {
    backgroundColor: colors.background.black,
    borderColor: colors.background.black,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: SWATCH / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
  },
  swatchSelected: {
    borderWidth: 2,
    borderColor: colors.text.black,
  },
  patterns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  stickerSheet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  stickerOption: {
    minWidth: 64,
    height: 56,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.tile,
    backgroundColor: colors.background.gray50,
  },
  stickerSymbol: {
    fontSize: 30,
    lineHeight: 36,
    color: colors.text.black,
  },
  stickerWord: {
    ...typography.handwritten,
    fontSize: 28,
    lineHeight: 32,
  },
  stickerTag: {
    ...typography.ibmBody,
    letterSpacing: 1.5,
    color: colors.text.white,
    backgroundColor: colors.background.black,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    overflow: 'hidden',
    borderRadius: radii.tile,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    paddingTop: spacing.md,
  },
  preview: {
    flex: 1,
    marginVertical: spacing.lg,
  },
  hint: {
    textAlign: 'center',
  },
});
