import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionSheet, runAfterSheetCloses } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { FlowHeader } from '@/components/flow-header';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { TextToggle } from '@/components/text-toggle';
import { useAddManyToBoard, useBoard, type EntryTarget } from '@/data/boards';
import { useItems } from '@/data/items';
import { useOutfits } from '@/data/outfits';
import { useGoBack } from '@/hooks/use-go-back';
import { useImagePicker } from '@/hooks/use-image-picker';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing } from '@/theme';

const COLUMNS = 3;
const GAP = 2;
const OUTFIT_ASPECT = 0.62;
const ITEM_ASPECT = 0.8;
const BADGE_SIZE = 22;
const NEW_TILE = 'new';

type Show = 'outfits' | 'items';

// "Add fit" on a board: pick any of your outfits and pieces (switch between
// them up top) and add them all at once. What's already on the board shows a
// check and can't be picked again.
export default function AddToBoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goBack = useGoBack();
  const { width } = useWindowDimensions();
  const { data: board } = useBoard(id);
  const { data: outfits = [], isLoading: outfitsLoading } = useOutfits();
  const { data: items = [], isLoading: itemsLoading } = useItems();
  const addMany = useAddManyToBoard();
  const [show, setShow] = useState<Show>('outfits');
  const [picked, setPicked] = useState<string[]>([]);

  const onBoard = new Set(
    (board?.entries ?? []).map((e) => (e.kind === 'item' ? e.item.id : e.kind === 'outfit' ? e.outfit.id : e.post.id)),
  );
  const tileWidth = (width - GAP * (COLUMNS - 1)) / COLUMNS;
  const aspect = show === 'outfits' ? OUTFIT_ASPECT : ITEM_ASPECT;
  // The first tile adds something new: log an outfit, or add a piece.
  const tiles: { id: string; uri: string }[] = [
    { id: NEW_TILE, uri: '' },
    ...(show === 'outfits'
      ? outfits.map((o) => ({ id: o.id, uri: o.photoUrl }))
      : items.map((i) => ({ id: i.id, uri: i.cutoutImageUrl ?? i.imageUrl }))),
  ];

  const router = useRouter();
  const { takePhoto } = useImagePicker();
  const [newOpen, setNewOpen] = useState(false);
  const onNew = () => (show === 'outfits' ? setNewOpen(true) : router.push('/catalog-item'));
  const startOutfit = (run: () => void) => () => {
    setNewOpen(false);
    runAfterSheetCloses(run);
  };
  const loading = show === 'outfits' ? outfitsLoading : itemsLoading;

  const toggle = (tileId: string) =>
    setPicked((ids) => (ids.includes(tileId) ? ids.filter((x) => x !== tileId) : [...ids, tileId]));

  const add = async () => {
    if (!board) return;
    const outfitIds = new Set(outfits.map((o) => o.id));
    const targets: EntryTarget[] = picked.map((pid) => (outfitIds.has(pid) ? { outfitId: pid } : { itemId: pid }));
    try {
      await addMany.mutateAsync({ boardId: board.id, targets });
      goBack();
    } catch (e) {
      Alert.alert('Couldn’t add them', errorMessage(e, 'Please try again.'));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader
          title={board ? `Add to ${board.title}` : 'Add to lookbook'}
          onBack={goBack}
          action={
            <Button
              label={picked.length > 0 ? `Add (${picked.length})` : 'Add'}
              size="small"
              onPress={add}
              disabled={picked.length === 0 || addMany.isPending}
            />
          }
        />
        <View style={styles.toggle}>
          <TextToggle
            options={[
              { value: 'outfits', label: 'Outfits' },
              { value: 'items', label: 'Pieces' },
            ]}
            value={show}
            onChange={setShow}
          />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <FlatList
          key={show}
          data={tiles}
          keyExtractor={(t) => t.id}
          numColumns={COLUMNS}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.grid}
          renderItem={({ item: tile }) => {
            if (tile.id === NEW_TILE) {
              return (
                <Pressable
                  onPress={onNew}
                  style={[styles.tile, styles.newTile, { width: tileWidth, height: tileWidth / aspect }]}
                  accessibilityRole="button">
                  <Icon name="plus" size={16} />
                  <Text variant="mono">{show === 'outfits' ? 'New outfit' : 'New piece'}</Text>
                </Pressable>
              );
            }
            const already = onBoard.has(tile.id);
            const order = picked.indexOf(tile.id);
            const selected = order >= 0;
            return (
              <Pressable
                onPress={() => toggle(tile.id)}
                disabled={already}
                style={[styles.tile, { width: tileWidth, height: tileWidth / aspect }, already && styles.dimmed]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected || already, disabled: already }}>
                <Image source={{ uri: tile.uri }} style={styles.fill} contentFit="contain" />
                <View style={[styles.badge, (selected || already) && styles.badgeSelected]}>
                  {already ? (
                    <Icon name="check" color="white" />
                  ) : selected ? (
                    <Text variant="mono" color="white">
                      {order + 1}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          }}
        />
      )}
      <ActionSheet visible={newOpen} onClose={() => setNewOpen(false)} title="New outfit">
        <Option
          icon="photo"
          label="Take a photo"
          onPress={startOutfit(async () => {
            const photo = await takePhoto();
            if (photo) {
              router.push({
                pathname: '/log-outfit',
                params: { source: 'camera', uri: photo.uri, width: String(photo.width) },
              });
            }
          })}
        />
        <Option icon="grid" label="Choose from photos" onPress={startOutfit(() => router.push('/log-outfit'))} />
        <Option
          icon="freeform"
          label="Build freeform"
          onPress={startOutfit(() => router.push({ pathname: '/log-outfit/build', params: { freeform: '1' } }))}
        />
      </ActionSheet>
    </SafeAreaView>
  );
}

function Option({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.option} onPress={onPress}>
      <View style={styles.optionIcon}>
        <Icon name={icon} />
      </View>
      <Text variant="label">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    paddingRight: spacing.md,
  },
  toggle: {
    paddingLeft: spacing.md,
    alignItems: 'flex-start',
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
  newTile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.stroke.gray300,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  optionIcon: {
    width: 12,
    alignItems: 'center',
  },
  dimmed: {
    opacity: 0.5,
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
