import { Album, AssetField, MediaType, Query, requestPermissionsAsync, type Asset } from 'expo-media-library';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

const PAGE_SIZE = 60;

export type LibraryPhoto = {
  id: string;
  // Thumbnail source for expo-image (the iOS ph:// URL).
  thumbnailUri: string;
  asset: Asset;
};

export type PermissionState = 'pending' | 'granted' | 'denied' | 'unavailable';

// Newest-first photos from the device library (or one album), paged in as the
// grid scrolls. Uses the SDK 57 Query API — the legacy getAssetsAsync throws.
export function usePhotoLibrary() {
  const [permission, setPermission] = useState<PermissionState>(Platform.OS === 'web' ? 'unavailable' : 'pending');
  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<LibraryPhoto[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const loading = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    requestPermissionsAsync(false, ['photo'])
      .then((res) => setPermission(res.granted ? 'granted' : 'denied'))
      .catch(() => setPermission('denied'));
  }, []);

  const loadPage = useCallback(
    async (offset: number) => {
      if (loading.current) return;
      loading.current = true;
      try {
        let query = new Query()
          .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
          .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
          .limit(PAGE_SIZE)
          .offset(offset);
        if (album) query = query.album(album);
        const assets = await query.exe();
        // On iOS the asset id is already a photo-library URL (ph://…) that expo-image can load.
        const page = assets.map((asset) => ({ id: asset.id, thumbnailUri: asset.id, asset }));
        setPhotos((current) => (offset === 0 ? page : [...current, ...page]));
        setHasMore(assets.length === PAGE_SIZE);
      } finally {
        loading.current = false;
      }
    },
    [album],
  );

  // Reload from the top whenever permission is granted or the album changes.
  useEffect(() => {
    if (permission === 'granted') loadPage(0);
  }, [permission, loadPage]);

  const loadMore = useCallback(() => {
    if (hasMore) loadPage(photos.length);
  }, [hasMore, loadPage, photos.length]);

  return { permission, photos, loadMore, album, setAlbum };
}

export async function listAlbums(): Promise<{ album: Album; title: string }[]> {
  const albums = await Album.getAll();
  const titled = await Promise.all(albums.map(async (album) => ({ album, title: await album.getTitle() })));
  return titled.filter((a) => a.title).sort((a, b) => a.title.localeCompare(b.title));
}
