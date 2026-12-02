import * as ImagePicker from 'expo-image-picker';

export type PickedImage = { uri: string; width: number; height: number };

export type PickOptions = {
  // Keep the original file untouched (no JPEG re-encode) — item photos are
  // background-removed PNGs, and re-encoding would flatten the transparency.
  preserveOriginal?: boolean;
  // Let the person crop to a square first (profile pictures).
  square?: boolean;
};

function launchOptions({ preserveOriginal, square }: PickOptions = {}): ImagePicker.ImagePickerOptions {
  if (square) return { mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [1, 1] };
  return preserveOriginal
    ? {
        mediaTypes: ['images'],
        quality: 1,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current,
      }
    : { mediaTypes: ['images'], quality: 0.8 };
}

function toPicked(result: ImagePicker.ImagePickerResult): PickedImage | null {
  if (result.canceled) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, width: asset.width, height: asset.height };
}

export function useImagePicker() {
  async function pickFromLibrary(options?: PickOptions): Promise<PickedImage | null> {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return null;
    return toPicked(await ImagePicker.launchImageLibraryAsync(launchOptions(options)));
  }

  async function takePhoto(options?: PickOptions): Promise<PickedImage | null> {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;
    return toPicked(await ImagePicker.launchCameraAsync(launchOptions(options)));
  }

  return { pickFromLibrary, takePhoto };
}
