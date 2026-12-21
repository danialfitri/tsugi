import { z } from 'zod';

/** Identifier generated on the device (for example a UUID). */
export const Id = z.string().trim().min(1).max(100);

/** Calendar date in ISO `YYYY-MM-DD` form. */
export const IsoDate = z.iso.date();

/** Date and time in ISO 8601 form with an offset, for example `2026-12-21T05:00:00Z`. */
export const IsoDateTime = z.iso.datetime({ offset: true });

/** A distance in kilometres. Tsugi stores every distance in km. */
export const Kilometres = z.number().finite().nonnegative();

/** A reference to a file kept on the device (photo, receipt). Never a remote URL. */
export const LocalFileRef = z.object({
  id: Id,
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(100),
});

/** Optional free text, stored as an empty string when absent. */
export const Notes = z.string().max(10_000).default('');

export type LocalFileRef = z.infer<typeof LocalFileRef>;
