// Web stub: expo-media-library's native module doesn't exist on web, and importing it
// crashes static rendering. Same shape as use-photo-library.ts, permanently 'unavailable'.
import type { Album, Asset } from 'expo-media-library';

export type LibraryPhoto = {
  id: string;
  thumbnailUri: string;
  asset: Asset;
};

export type PermissionState = 'pending' | 'granted' | 'denied' | 'unavailable';

const noop = () => {};

export function usePhotoLibrary() {
  return {
    permission: 'unavailable' as PermissionState,
    photos: [] as LibraryPhoto[],
    loadMore: noop,
    album: null as Album | null,
    setAlbum: noop as (album: Album | null) => void,
  };
}

export async function listAlbums(): Promise<{ album: Album; title: string }[]> {
  return [];
}
