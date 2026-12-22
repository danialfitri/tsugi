import type { PhotoMeta } from '@tsugi/schema';
import { newId } from './format.ts';

/** Longest edge of a stored photo, in pixels. Enough to read a receipt. */
export const MAX_PHOTO_EDGE = 1600;
export const PHOTO_QUALITY = 0.82;

/** Scales a size down to fit within `max` on its longest edge. Never scales up. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export interface PreparedPhoto {
  meta: PhotoMeta;
  blob: Blob;
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not process the photo'))),
      'image/jpeg',
      PHOTO_QUALITY,
    );
  });
}

/**
 * Downscales a picked photo and re-encodes it as JPEG on the device. Drawing to a canvas and
 * encoding again keeps only the pixels, so EXIF data such as location and camera details is
 * dropped. The browser applies the EXIF rotation before drawing.
 */
export async function preparePhoto(file: File, vehicleId: string, now = new Date()) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const size = fitWithin(bitmap.width, bitmap.height, MAX_PHOTO_EDGE);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not process the photo');
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();
  const blob = await canvasToJpeg(canvas);
  const meta: PhotoMeta = {
    id: newId(),
    vehicleId,
    // The original file name can be personal, so it is not kept.
    name: `photo-${now.toISOString().slice(0, 10)}.jpg`,
    mimeType: 'image/jpeg',
    ...size,
    bytes: blob.size,
    createdAt: now.toISOString(),
  };
  return { meta, blob } satisfies PreparedPhoto;
}
