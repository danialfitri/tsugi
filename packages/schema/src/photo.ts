import { z } from 'zod';
import { Id, IsoDateTime } from './common.ts';

/** Photos are re-encoded on the device, which also drops EXIF and location data. */
export const PhotoMimeType = z.enum(['image/jpeg', 'image/webp', 'image/png']);

/** What Tsugi knows about a stored photo. The image bytes are kept separately. */
export const PhotoMeta = z.object({
  id: Id,
  vehicleId: Id,
  name: z.string().trim().min(1).max(255),
  mimeType: PhotoMimeType,
  width: z.number().int().positive().max(10_000),
  height: z.number().int().positive().max(10_000),
  bytes: z.number().int().nonnegative(),
  createdAt: IsoDateTime,
});

/** A photo inside an export file. Only present when the user chooses to include photos. */
export const ExportedPhoto = PhotoMeta.extend({
  dataBase64: z
    .string()
    .min(1)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Photo data must be base64'),
});

export type PhotoMimeType = z.infer<typeof PhotoMimeType>;
export type PhotoMeta = z.infer<typeof PhotoMeta>;
export type ExportedPhoto = z.infer<typeof ExportedPhoto>;
