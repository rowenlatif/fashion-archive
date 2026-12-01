import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { LinkedItemPreview } from '@/components/linked-item-preview';
import { LinkedOutfitRow } from '@/components/linked-outfit-row';
import { Text } from '@/components/text';
import { rankLinkedOutfits } from '@/data/linked-outfits';
import { formatOutfitDate } from '@/data/outfits';
import { spacing } from '@/theme';
import type { Outfit } from '@/types/domain';

const LIST_MAX_HEIGHT = 380;

type LinkedOutfitsSheetProps = {
  visible: boolean;
  onClose: () => void;
  outfit: Outfit;
  allOutfits: Outfit[];
  onOpenOutfit: (id: string) => void;
};

// "Linked Outfits": the outfit's pieces up top (tap one to browse it), then
// every other outfit that piece appears in — same-combo outfits first.
export function LinkedOutfitsSheet({ visible, onClose, outfit, allOutfits, onOpenOutfit }: LinkedOutfitsSheetProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const itemId = selectedId ?? outfit.items[0]?.id ?? null;
  const linked = itemId ? rankLinkedOutfits(outfit, allOutfits, itemId) : [];

  return (
    <ActionSheet visible={visible} onClose={onClose}>
      <View style={styles.body}>
        <Text variant="label">Linked Outfits</Text>

        {outfit.items.length === 0 ? (
          <Text variant="label" color="gray" style={styles.empty}>
            Add pieces to this outfit to see where else they’re worn.
          </Text>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pieces}
              style={styles.piecesScroll}>
              {outfit.items.map((item) => (
                <LinkedItemPreview
                  key={item.id}
                  image={{ uri: item.cutoutImageUrl ?? item.imageUrl }}
                  label={item.title}
                  selected={item.id === itemId}
                  onPress={outfit.items.length > 1 ? () => setSelectedId(item.id) : undefined}
                />
              ))}
            </ScrollView>

            <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
              {linked.length === 0 ? (
                <Text variant="label" color="gray" style={styles.empty}>
                  Not worn in any other outfits yet.
                </Text>
              ) : (
                linked.map((other) => (
                  <LinkedOutfitRow
                    key={other.id}
                    image={{ uri: other.photoUrl }}
                    title={other.title || 'Untitled outfit'}
                    date={formatOutfitDate(other.wornDate)}
                    tags={other.tags}
                    onPress={() => onOpenOutfit(other.id)}
                  />
                ))
              )}
            </ScrollView>
          </>
        )}
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  piecesScroll: {
    flexGrow: 0,
    alignSelf: 'stretch',
  },
  // Centered when they fit, scrollable when they don't.
  pieces: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.lg,
  },
  list: {
    alignSelf: 'stretch',
    maxHeight: LIST_MAX_HEIGHT,
  },
  listContent: {
    gap: spacing.lg,
  },
  empty: {
    textAlign: 'center',
  },
});
