import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { FlowHeader } from '@/components/flow-header';
import { Text } from '@/components/text';
import { useOutfits } from '@/data/outfits';
import { usePostDraft } from '@/data/post-draft';
import { MAX_POST_OUTFITS } from '@/data/posts';
import { useGoBack } from '@/hooks/use-go-back';
import { colors, spacing } from '@/theme';

const COLUMNS = 3;
const GAP = 2;
const TILE_ASPECT = 0.62;
const BADGE_SIZE = 22;

// Pick 1–10 outfits for a post, numbered in the order they're tapped (that's
// their order in the post).
export default function PickOutfitsScreen() {
  const goBack = useGoBack();
  const { width } = useWindowDimensions();
  const draft = usePostDraft();
  const { data: outfits = [], isLoading } = useOutfits();
  const [selectedIds, setSelectedIds] = useState<string[]>(draft.outfits.map((o) => o.outfit.id));

  const tileWidth = (width - GAP * (COLUMNS - 1)) / COLUMNS;
  const full = selectedIds.length >= MAX_POST_OUTFITS;

  const toggle = (id: string) =>
    setSelectedIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < MAX_POST_OUTFITS ? [...ids, id] : ids,
    );

  const done = () => {
    draft.setOutfits(selectedIds.map((id) => outfits.find((o) => o.id === id)).filter((o) => o !== undefined));
    goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader
          title="Choose outfits"
          onBack={goBack}
          action={
            <Button
              label={selectedIds.length > 0 ? `Done (${selectedIds.length})` : 'Done'}
              size="small"
              onPress={done}
              disabled={selectedIds.length === 0}
            />
          }
        />
        <Text variant="caption" style={styles.hint}>
          {full ? `That's the maximum of ${MAX_POST_OUTFITS}.` : 'Pick one for an OOTD, or several for a collection.'}
        </Text>
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <FlatList
          data={outfits}
          keyExtractor={(o) => o.id}
          numColumns={COLUMNS}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.grid}
          ListEmptyComponent={
            <Text variant="label" color="gray" style={styles.empty}>
              Log an outfit first, then post it here.
            </Text>
          }
          renderItem={({ item: outfit }) => {
            const order = selectedIds.indexOf(outfit.id);
            const selected = order >= 0;
            return (
              <Pressable
                onPress={() => toggle(outfit.id)}
                style={[styles.tile, { width: tileWidth, height: tileWidth / TILE_ASPECT }, full && !selected && styles.dimmed]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}>
                {/* Shown whole, never cropped. */}
                <Image source={{ uri: outfit.photoUrl }} style={styles.fill} contentFit="contain" />
                <View style={[styles.badge, selected && styles.badgeSelected]}>
                  {selected && (
                    <Text variant="mono" color="white">
                      {order + 1}
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  hint: {
    paddingHorizontal: spacing.md,
  },
  loading: {
    marginTop: spacing.xxl,
  },
  grid: {
    gap: GAP,
  },
  gridRow: {
    gap: GAP,
  },
  tile: {
    backgroundColor: colors.background.gray50,
  },
  dimmed: {
    opacity: 0.4,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  // Empty ring when unselected; filled with the pick order when selected.
  badge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    borderWidth: 1,
    borderColor: colors.background.white,
    backgroundColor: colors.background.blackOverlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSelected: {
    backgroundColor: colors.button.black,
  },
  empty: {
    textAlign: 'center',
    paddingTop: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
});
