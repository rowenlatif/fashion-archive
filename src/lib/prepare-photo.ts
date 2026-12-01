import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Image } from 'react-native';

import type { DraftPhoto } from '@/data/outfit-draft';

// Outfit photos straight off the camera are large (often 5–10 MB HEIC). Scale
// to a sensible width and re-encode so uploads are quick and the photo also
// displays on web. PNGs stay PNG — they may be background-removed cut-outs,
// and JPEG would turn the transparent background black.
const MAX_WIDTH = 1440;
const JPEG_QUALITY = 0.8;

export async function prepareOutfitPhoto(uri: string, width: number, filename?: string): Promise<DraftPhoto> {
  const isPng = /\.png$/i.test(filename ?? uri.split('?')[0]);

  const context = ImageManipulator.manipulate(uri);
  if (width > MAX_WIDTH) context.resize({ width: MAX_WIDTH });
  const image = await context.renderAsync();
  const result = await image.saveAsync(
    isPng ? { format: SaveFormat.PNG } : { format: SaveFormat.JPEG, compress: JPEG_QUALITY },
  );
  return { uri: result.uri, width: result.width, height: result.height };
}

// A photo from a link online: it isn't re-encoded on the device (it's uploaded
// from the URL as-is when the outfit is posted), we only need its proportions.
export function photoFromLink(url: string): Promise<DraftPhoto> {
  return new Promise((resolve, reject) => {
    Image.getSize(url, (width, height) => resolve({ uri: url, width, height }), reject);
  });
}
