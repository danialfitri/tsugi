import { type LocalFileRef, PhotoMeta } from '@tsugi/schema';
import { db } from './db.ts';
import { parseOrThrow } from './parse.ts';

/** Stores an already re-encoded photo and returns a reference for a record to hold. */
export async function savePhoto(meta: unknown, blob: Blob): Promise<LocalFileRef> {
  const parsed = parseOrThrow(PhotoMeta, meta);
  await db.photos.put({ ...parsed, data: await blob.arrayBuffer() });
  return { id: parsed.id, name: parsed.name, mimeType: parsed.mimeType };
}

export async function getPhotoBlob(id: string): Promise<Blob | undefined> {
  const row = await db.photos.get(id);
  return row && new Blob([row.data], { type: row.mimeType });
}

export async function deletePhoto(id: string): Promise<void> {
  await db.photos.delete(id);
}

/**
 * Deletes those of the given photos that no saved record points to. Used when a form with a
 * photo picker closes, so photos picked and then removed, or picked in a cancelled form, do
 * not stay in storage.
 */
export async function deleteUnreferencedPhotos(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  await db.transaction(
    'rw',
    [db.photos, db.issues, db.serviceRecords, db.registerEntries],
    async () => {
      const used = new Set<string>();
      const add = (refs: readonly LocalFileRef[]) => refs.forEach((r) => used.add(r.id));
      await db.issues.each((i) => add(i.photos));
      await db.serviceRecords.each((r) => add(r.attachments));
      await db.registerEntries.each((e) => add(e.attachments));
      await db.photos.bulkDelete(ids.filter((id) => !used.has(id)));
    },
  );
}
