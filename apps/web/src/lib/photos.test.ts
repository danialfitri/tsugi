import { describe, expect, it, vi } from 'vitest';
import { MAX_PHOTO_EDGE, fitWithin, preparePhoto } from './photos.ts';

describe('fitWithin', () => {
  it('scales the longest edge down and keeps the shape', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it('never scales up or below one pixel', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(10_000, 1, 100)).toEqual({ width: 100, height: 1 });
  });
});

describe('preparePhoto', () => {
  function stubCanvas(blob: Blob | null, context: unknown = { drawImage: vi.fn() }) {
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => context,
      toBlob: (done: (b: Blob | null) => void) => done(blob),
    };
    vi.spyOn(document, 'createElement').mockReturnValue(canvas as unknown as HTMLElement);
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({ width: 4000, height: 2000, close: vi.fn() })),
    );
    return canvas;
  }

  it('re-encodes a downscaled JPEG with fresh metadata', async () => {
    const canvas = stubCanvas(new Blob([new Uint8Array(5)], { type: 'image/jpeg' }));
    const file = new File(['x'], 'IMG_0001.HEIC', { type: 'image/heic' });
    const { meta } = await preparePhoto(file, 'car-1', new Date('2026-12-22T00:00:00Z'));
    expect(canvas.width).toBe(MAX_PHOTO_EDGE);
    expect(meta).toMatchObject({
      vehicleId: 'car-1',
      name: 'photo-2026-12-22.jpg',
      mimeType: 'image/jpeg',
      width: 1600,
      height: 800,
      bytes: 5,
      createdAt: '2026-12-22T00:00:00.000Z',
    });
    vi.unstubAllGlobals();
  });

  it('fails clearly when the browser cannot draw or encode', async () => {
    stubCanvas(null);
    await expect(preparePhoto(new File(['x'], '.jpg'), 'car-1')).rejects.toThrow(/process/);
    stubCanvas(new Blob(['x']), null);
    await expect(preparePhoto(new File(['x'], 'a.jpg'), 'car-1')).rejects.toThrow(/process/);
    vi.unstubAllGlobals();
  });
});
