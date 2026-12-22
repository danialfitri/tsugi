import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { seedCar } from '../test/fixtures.ts';
import { exportAll, importAll } from './backup.ts';
import { db } from './db.ts';
import { InputError } from './parse.ts';
import { deletePhoto, deleteUnreferencedPhotos, getPhotoBlob, savePhoto } from './photos.ts';
import {
  addIssueNote,
  addRegisterEntry,
  addWeeklyCheck,
  deleteIssue,
  deleteRegisterEntry,
  linkCheckToIssue,
  openIssueFromCheck,
  previousSpecs,
  saveIssue,
  setIssueRedFlags,
  setIssueStatus,
} from './records.ts';
import { deleteVehicle } from './repo.ts';

const entry = (id: string, date: string, spec: string) => ({
  id,
  vehicleId: 'car-1',
  category: 'brake-fluid',
  spec,
  date,
  odometerKm: 50_000,
});

const issue = {
  id: 'i1',
  vehicleId: 'car-1',
  title: 'Squeal',
  symptoms: 'Squeals when braking',
  createdAt: '2026-12-01T08:00:00Z',
};

const photoMeta = {
  id: 'p1',
  vehicleId: 'car-1',
  name: 'receipt.jpg',
  mimeType: 'image/jpeg',
  width: 2,
  height: 2,
  bytes: 3,
  createdAt: '2026-12-01T08:00:00Z',
};

describe('register', () => {
  it('stores entries and lists earlier specs newest first', async () => {
    await seedCar();
    await addRegisterEntry(entry('a', '2024-01-01', 'DOT 3'));
    await addRegisterEntry(entry('b', '2026-01-01', 'DOT 4'));
    await addRegisterEntry({ ...entry('c', '2026-02-01', '5W-30'), category: 'engine-oil' });
    expect(await previousSpecs('car-1', 'brake-fluid')).toEqual(['DOT 4', 'DOT 3']);
    await deleteRegisterEntry('b');
    expect(await previousSpecs('car-1', 'brake-fluid')).toEqual(['DOT 3']);
  });

  it('rejects invalid entries', async () => {
    await expect(addRegisterEntry({ id: 'x' })).rejects.toBeInstanceOf(InputError);
  });
});

describe('weekly checks and issues', () => {
  it('links a check to the issue it opened', async () => {
    await seedCar();
    await addWeeklyCheck({
      id: 'c1',
      vehicleId: 'car-1',
      date: '2026-12-20',
      results: { lights: 'attention' },
    });
    await saveIssue(issue);
    await linkCheckToIssue('c1', 'i1');
    expect((await db.weeklyChecks.get('c1'))?.issueId).toBe('i1');
  });

  it('keeps the timeline in date order and updates status', async () => {
    await saveIssue(issue);
    await addIssueNote('i1', '2026-12-10', 'Louder now');
    await addIssueNote('i1', '2026-12-05', 'First noticed');
    await setIssueStatus('i1', 'monitoring');
    const stored = await db.issues.get('i1');
    expect(stored?.timeline.map((t) => t.note)).toEqual(['First noticed', 'Louder now']);
    expect(stored?.status).toBe('monitoring');
    await expect(addIssueNote('missing', '2026-12-10', 'x')).rejects.toThrow(/Unknown issue/);
    await deleteIssue('i1');
    expect(await db.issues.count()).toBe(0);
  });
});

describe('atomic issue writes', () => {
  it('opens an issue from a check and links both, or neither', async () => {
    await seedCar();
    await addWeeklyCheck({ id: 'c1', vehicleId: 'car-1', date: '2026-12-20', results: {} });
    await openIssueFromCheck('c1', issue);
    expect((await db.weeklyChecks.get('c1'))?.issueId).toBe('i1');
    await expect(openIssueFromCheck('missing', { ...issue, id: 'i2' })).rejects.toThrow();
    expect(await db.issues.get('i2')).toBeUndefined();
  });

  it('sets the safety answer without losing a note added meanwhile', async () => {
    await saveIssue(issue);
    await addIssueNote('i1', '2026-12-10', 'Louder now');
    await setIssueRedFlags('i1', { kind: 'unsure' });
    const stored = await db.issues.get('i1');
    expect(stored?.redFlags).toEqual({ kind: 'unsure' });
    expect(stored?.timeline).toHaveLength(1);
    await setIssueRedFlags('i1', undefined);
    expect((await db.issues.get('i1'))?.redFlags).toBeUndefined();
    await expect(setIssueRedFlags('missing', undefined)).rejects.toThrow(/Unknown issue/);
  });

  it('deletes an issue together with its photos', async () => {
    const ref = await savePhoto(photoMeta, new Blob([new Uint8Array([1])]));
    await saveIssue({ ...issue, photos: [ref] });
    await deleteIssue('i1');
    expect(await getPhotoBlob('p1')).toBeUndefined();
  });
});

describe('photos', () => {
  it('stores, reads and deletes a photo', async () => {
    const ref = await savePhoto(photoMeta, new Blob([new Uint8Array([1, 2, 3])]));
    expect(ref).toEqual({ id: 'p1', name: 'receipt.jpg', mimeType: 'image/jpeg' });
    expect((await getPhotoBlob('p1'))?.size).toBe(3);
    await deletePhoto('p1');
    expect(await getPhotoBlob('p1')).toBeUndefined();
  });

  it('deletes only the photos no saved record points to', async () => {
    const kept = await savePhoto(photoMeta, new Blob([new Uint8Array([1])]));
    await savePhoto({ ...photoMeta, id: 'p2' }, new Blob([new Uint8Array([2])]));
    await savePhoto({ ...photoMeta, id: 'p3' }, new Blob([new Uint8Array([3])]));
    await saveIssue({ ...issue, photos: [kept] });
    await deleteUnreferencedPhotos(['p1', 'p2']);
    expect(await getPhotoBlob('p1')).toBeDefined();
    expect(await getPhotoBlob('p2')).toBeUndefined();
    // Photos not named are never touched, even if unreferenced (another form may hold them).
    expect(await getPhotoBlob('p3')).toBeDefined();
  });
});

describe('vehicle deletion and backups', () => {
  const now = new Date('2026-12-21T05:00:00Z');

  async function seedEverything() {
    await seedCar();
    await addRegisterEntry(entry('a', '2024-01-01', 'DOT 4'));
    await saveIssue(issue);
    await savePhoto(photoMeta, new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }));
  }

  it('deletes everything recorded for a vehicle', async () => {
    await seedEverything();
    await deleteVehicle('car-1');
    expect(await db.registerEntries.count()).toBe(0);
    expect(await db.issues.count()).toBe(0);
    expect(await db.photos.count()).toBe(0);
  });

  it('includes photos only when asked and restores them on import', async () => {
    await seedEverything();
    expect((await exportAll({ includePrivateDetails: false, now })).data.photos).toEqual([]);
    const full = await exportAll({ includePrivateDetails: false, includePhotos: true, now });
    expect(full.data.photos[0]?.dataBase64).toBe('AQID');
    await deleteVehicle('car-1');
    expect((await importAll(JSON.stringify(full))).ok).toBe(true);
    expect(await db.registerEntries.count()).toBe(1);
    expect((await db.photos.get('p1'))?.data.byteLength).toBe(3);
  });

  it('imports a version 1 export file', async () => {
    const v1 = readFileSync('packages/schema/test/data/export-v1.json', 'utf8');
    const result = await importAll(v1);
    expect(result.ok).toBe(true);
    expect((await db.registerEntries.toArray())[0]?.category).toBe('engine-oil');
    expect(await db.issues.count()).toBe(1);
  });
});
