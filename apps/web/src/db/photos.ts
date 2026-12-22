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
