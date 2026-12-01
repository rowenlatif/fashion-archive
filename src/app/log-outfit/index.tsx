import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { FlowHeader } from '@/components/flow-header';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { useOutfitDraft } from '@/data/outfit-draft';
import { useGoBack } from '@/hooks/use-go-back';
import { useImagePicker, type PickedImage } from '@/hooks/use-image-picker';
import { listAlbums, usePhotoLibrary, type LibraryPhoto } from '@/hooks/use-photo-library';
import { photoFromLink, prepareOutfitPhoto } from '@/lib/prepare-photo';
import { colors, gradients, spacing } from '@/theme';

const COLUMNS = 4;
const GRID_GAP = 1;
const PREVIEW_HEIGHT = 334;

type Selection = { kind: 'library'; photo: LibraryPhoto } | { kind: 'file'; image: PickedImage };

// Step 1: choose the full-body outfit photo from an Instagram-style picker —
// preview on top, the photo library below. When the photo already came from
// the "Log an outfit from..." sheet (Scan or Link), it's handed over in the
// params and the flow skips straight to the outfit home.
export default function PickOutfitPhotoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ source?: 'camera' | 'link'; uri?: string; width?: string }>();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { setPhoto } = useOutfitDraft();
  const { pickFromLibrary } = useImagePicker();
  const library = usePhotoLibrary();

  const [selection, setSelection] = useState<Selection | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [albumSheet, setAlbumSheet] = useState<{ title: string; pick: () => void }[] | null>(null);
  const [albumTitle, setAlbumTitle] = useState('Recents');

  const handedOver = useRef(false);
  useEffect(() => {
    if (handedOver.current || !params.source || !params.uri) return;
    handedOver.current = true;
    const uri = params.uri;
    setPreparing(true);
    (params.source === 'link' ? photoFromLink(uri) : prepareOutfitPhoto(uri, Number(params.width) || 0))
      .then((photo) => {
        setPhoto(photo);
        router.push('/log-outfit/build');
      })
      .catch(() => {
        // Couldn't load it (e.g. a link that isn't an image) — stay on the picker.
      })
      .finally(() => setPreparing(false));
  }, [params.source, params.uri, params.width, router, setPhoto]);

  // Default to the newest photo once the library loads.
  const selected = selection ?? (library.photos[0] ? { kind: 'library' as const, photo: library.photos[0] } : null);
  const cellSize = (width - GRID_GAP * (COLUMNS - 1)) / COLUMNS;

  const onNext = async () => {
    if (!selected) return;
    setPreparing(true);
    try {
      if (selected.kind === 'library') {
        const { asset } = selected.photo;
        const [uri, assetWidth, filename] = await Promise.all([asset.getUri(), asset.getWidth(), asset.getFilename()]);
        setPhoto(await prepareOutfitPhoto(uri, assetWidth, filename));
      } else {
        setPhoto(await prepareOutfitPhoto(selected.image.uri, selected.image.width));
      }
      router.push('/log-outfit/build');
    } finally {
      setPreparing(false);
    }
  };

  const openAlbums = async () => {
    const albums = await listAlbums();
    setAlbumSheet([
      {
        title: 'Recents',
        pick: () => {
          library.setAlbum(null);
          setAlbumTitle('Recents');
        },
      },
      ...albums.map(({ album, title }) => ({
        title,
        pick: () => {
          library.setAlbum(album);
          setAlbumTitle(title);
        },
      })),
    ]);
  };

  const previewUri =
    selected?.kind === 'library' ? selected.photo.thumbnailUri : selected?.kind === 'file' ? selected.image.uri : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.top}>
        <FlowHeader
          title="Log an Outfit"
          onBack={goBack}
          action={
            preparing ? (
              <ActivityIndicator />
            ) : (
              <Button label="Next" size="small" onPress={onNext} disabled={!selected} />
            )
          }
        />
        <View style={styles.preview}>
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={styles.previewImage} contentFit="contain" />
          ) : (
            <LinearGradient
              colors={gradients.grayGlass.colors}
              start={gradients.grayGlass.start}
              end={gradients.grayGlass.end}
              style={styles.placeholder}
            />
          )}
        </View>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.breadcrumb}>
          <Pressable style={styles.breadcrumbLink} onPress={openAlbums} disabled={library.permission !== 'granted'}>
            <Text variant="label">Photo Library</Text>
            <Icon name="chevron" size={8} rotation={270} />
          </Pressable>
          <Text variant="label">{albumTitle}</Text>
        </View>
        {/* Phase 2 placeholders: background removal and multi-select. */}
        <View style={styles.toolbarIcons}>
          <Icon name="wand" color="disabled" />
          <Icon name="multiselect" color="disabled" />
        </View>
      </View>

      <View style={styles.grid}>
        {library.permission === 'granted' && (
          <FlatList
            data={library.photos}
            keyExtractor={(photo) => photo.id}
            numColumns={COLUMNS}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={[styles.gridContent, { paddingBottom: insets.bottom }]}
            onEndReached={library.loadMore}
            onEndReachedThreshold={0.5}
            renderItem={({ item }) => {
              const isSelected = selected?.kind === 'library' && selected.photo.id === item.id;
              return (
                <Pressable onPress={() => setSelection({ kind: 'library', photo: item })}>
                  <Image
                    source={{ uri: item.thumbnailUri }}
                    style={{ width: cellSize, height: cellSize }}
                    contentFit="cover"
                    recyclingKey={item.id}
                  />
                  {isSelected && <View style={styles.selectedCell} />}
                </Pressable>
              );
            }}
          />
        )}
        {library.permission === 'denied' && (
          <View style={styles.message}>
            <Text variant="label" color="white">
              Allow photo access to pick your outfit photo.
            </Text>
            <Button label="Open Settings" size="small" variant="secondary" onPress={() => Linking.openSettings()} />
          </View>
        )}
        {/* Browsers have no photo-library access — fall back to a file picker. */}
        {library.permission === 'unavailable' && (
          <View style={styles.message}>
            <Button
              label="Choose a photo"
              size="small"
              variant="secondary"
              onPress={async () => {
                const image = await pickFromLibrary();
                if (image) setSelection({ kind: 'file', image });
              }}
            />
          </View>
        )}
      </View>

      <ActionSheet visible={albumSheet !== null} onClose={() => setAlbumSheet(null)} title="ALBUMS">
        {albumSheet?.map((option) => (
          <Pressable
            key={option.title}
            style={styles.albumOption}
            onPress={() => {
              option.pick();
              setAlbumSheet(null);
            }}>
            <Text variant="label" color={option.title === albumTitle ? 'black' : 'gray'}>
              {option.title}
            </Text>
          </Pressable>
        ))}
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
    gap: spacing.tight,
    paddingTop: spacing.md,
  },
  preview: {
    height: PREVIEW_HEIGHT,
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  // Same proportions as the Figma placeholder.
  placeholder: {
    width: 133,
    height: PREVIEW_HEIGHT,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: 32,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.stroke.gray150,
  },
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  breadcrumbLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toolbarIcons: {
    flexDirection: 'row',
    gap: 10,
  },
  grid: {
    flex: 1,
    backgroundColor: colors.background.black,
  },
  gridContent: {
    gap: GRID_GAP,
  },
  gridRow: {
    gap: GRID_GAP,
  },
  selectedCell: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.button.white65,
  },
  message: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
  },
  albumOption: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
});
