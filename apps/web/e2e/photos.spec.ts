import { type Page, expect, test } from '@playwright/test';
import { addVehicle, newIssue } from './helpers.ts';
import {
  CAMERA_MAKE,
  CAMERA_MODEL,
  XMP_MARKER,
  containsText,
  exifSegment,
  inspectJpeg,
  withSegments,
  xmpSegment,
} from './jpeg.ts';

/** A 3000 x 2000 JPEG drawn in the browser: red on the left half, blue on the right. */
async function baseJpeg(page: Page): Promise<Uint8Array> {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 3000;
    canvas.height = 2000;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas');
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0, 0, 1500, 2000);
    ctx.fillStyle = '#0000ff';
    ctx.fillRect(1500, 0, 1500, 2000);
    return canvas.toDataURL('image/jpeg', 0.9).split(',')[1] ?? '';
  });
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

/** The size the browser itself sees for a file, honouring its EXIF orientation. */
async function browserSize(page: Page, bytes: Uint8Array) {
  return page.evaluate(async (b64) => {
    const data = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([data], { type: 'image/jpeg' }), {
      imageOrientation: 'from-image',
    });
    return { width: bitmap.width, height: bitmap.height };
  }, Buffer.from(bytes).toString('base64'));
}

interface StoredPhoto {
  name: string;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
  data: string;
  topColour: number[];
  bottomColour: number[];
}

/** Reads every stored photo straight from IndexedDB, as the app saved it. */
async function storedPhotos(page: Page): Promise<StoredPhoto[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('tsugi');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const rows = await new Promise<
      {
        name: string;
        mimeType: string;
        width: number;
        height: number;
        bytes: number;
        data: ArrayBuffer;
      }[]
    >((resolve, reject) => {
      const request = db.transaction('photos').objectStore('photos').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    const sample = async (data: ArrayBuffer) => {
      const bitmap = await createImageBitmap(new Blob([data], { type: 'image/jpeg' }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No canvas');
      ctx.drawImage(bitmap, 0, 0);
      const pixel = (y: number) =>
        [...ctx.getImageData(Math.floor(bitmap.width / 2), y, 1, 1).data].slice(0, 3);
      return { top: pixel(10), bottom: pixel(bitmap.height - 10) };
    };
    return Promise.all(
      rows.map(async (r) => {
        const { top, bottom } = await sample(r.data);
        let binary = '';
        for (const byte of new Uint8Array(r.data)) binary += String.fromCharCode(byte);
        return { ...r, data: btoa(binary), topColour: top, bottomColour: bottom };
      }),
    );
  });
}

async function openIssueForm(page: Page) {
  const vehicleId = await addVehicle(page);
  await newIssue(page, vehicleId, 'Dent', 'Small dent on the door');
}

async function upload(page: Page, name: string, bytes: Uint8Array) {
  await page
    .getByRole('dialog')
    .getByLabel('Add photo')
    .setInputFiles({ name, mimeType: 'image/jpeg', buffer: Buffer.from(bytes) });
}

const isRed = ([r = 0, g = 0, b = 0]: number[]) => r > 200 && g < 60 && b < 60;
const isBlue = ([r = 0, g = 0, b = 0]: number[]) => b > 200 && r < 60 && g < 60;

test('a photo is downscaled and stored with no EXIF, GPS or XMP data', async ({ page }) => {
  await openIssueForm(page);
  const original = withSegments(await baseJpeg(page), [exifSegment(1), xmpSegment()]);
  // Prove the test file really carries the metadata before upload.
  expect(inspectJpeg(original).markers.filter((m) => m === 0xe1)).toHaveLength(2);
  for (const text of ['Exif', CAMERA_MAKE, CAMERA_MODEL, XMP_MARKER, 'GPSLatitude']) {
    expect(containsText(original, text), text).toBe(true);
  }

  await upload(page, 'holiday-IMG_0042.jpg', original);
  // The original file name can be personal, so only a generic dated name is kept.
  await expect(
    page.getByRole('dialog').getByRole('img', { name: /^photo-\d{4}-\d{2}-\d{2}\.jpg$/ }),
  ).toBeVisible();

  const [photo, ...others] = await storedPhotos(page);
  expect(others).toHaveLength(0);
  if (!photo) throw new Error('No photo stored');
  expect(JSON.stringify(photo)).not.toContain('holiday');
  const stored = new Uint8Array(Buffer.from(photo.data, 'base64'));
  const info = inspectJpeg(stored);
  expect(photo.mimeType).toBe('image/jpeg');
  expect(Math.max(info.width, info.height)).toBeLessThanOrEqual(1600);
  expect({ width: info.width, height: info.height }).toEqual({ width: 1600, height: 1067 });
  expect({ width: photo.width, height: photo.height }).toEqual({ width: 1600, height: 1067 });
  expect(photo.bytes).toBe(stored.length);
  expect(stored.length).toBeLessThan(original.length);
  // At most the plain JFIF header and the browser encoder's own sRGB colour profile (ICC)
  // remain (Firefox writes neither): no EXIF or XMP (APP1) and no other application segment.
  for (const app of info.appIds) expect(['JFIF', 'ICC_PROFILE']).toContain(app.id);
  expect(info.markers).not.toContain(0xe1);
  for (const text of ['Exif', CAMERA_MAKE, CAMERA_MODEL, XMP_MARKER, 'GPS', 'ns.adobe.com']) {
    expect(containsText(stored, text), text).toBe(false);
  }
});

test('a rotated photo is stored upright, with the rotation baked in and the tag removed', async ({
  page,
}) => {
  await openIssueForm(page);
  // Orientation 6: the camera was turned, so viewers rotate the picture 90 degrees clockwise.
  const rotated = withSegments(await baseJpeg(page), [exifSegment(6)]);
  expect(await browserSize(page, rotated)).toEqual({ width: 2000, height: 3000 });

  await upload(page, 'portrait.jpg', rotated);
  await expect(page.getByRole('dialog').getByRole('img', { name: /^photo-/ })).toBeVisible();

  const [photo] = await storedPhotos(page);
  if (!photo) throw new Error('No photo stored');
  const stored = new Uint8Array(Buffer.from(photo.data, 'base64'));
  expect(inspectJpeg(stored)).toMatchObject({ width: 1067, height: 1600 });
  expect(inspectJpeg(stored).markers.filter((m) => m === 0xe1)).toEqual([]);
  // After a clockwise turn the left (red) half is on top and the right (blue) half below.
  expect(isRed(photo.topColour), `top ${photo.topColour.join(',')}`).toBe(true);
  expect(isBlue(photo.bottomColour), `bottom ${photo.bottomColour.join(',')}`).toBe(true);
});

test('an unreadable file shows a friendly error and stores nothing', async ({ page }) => {
  await openIssueForm(page);
  const garbage = new TextEncoder().encode('this is not really a picture '.repeat(50));
  await upload(page, 'broken.jpg', garbage);
  await expect(
    page.getByRole('dialog').getByText('A photo could not be added. Try a different one.'),
  ).toBeVisible();
  expect(await storedPhotos(page)).toEqual([]);
  // The form still works afterwards.
  await page.getByRole('dialog').getByLabel('None of these').check();
  await page.getByRole('button', { name: 'Save issue' }).click();
  await expect(page.getByRole('heading', { name: 'Dent' })).toBeVisible();
});
