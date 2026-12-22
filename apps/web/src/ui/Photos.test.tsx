import type { LocalFileRef } from '@tsugi/schema';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { getPhotoBlob, savePhoto } from '../db/photos.ts';
import { saveIssue } from '../db/records.ts';
import { seedCar } from '../test/fixtures.ts';
import { PhotoPicker } from './Photos.tsx';

const meta = (id: string) => ({
  id,
  vehicleId: 'car-1',
  name: `photo-${id}.jpg`,
  mimeType: 'image/jpeg' as const,
  width: 2,
  height: 2,
  bytes: 1,
  createdAt: '2026-12-01T08:00:00Z',
});

function Form({ initial }: { initial: LocalFileRef[] }) {
  const [photos, setPhotos] = useState(initial);
  return <PhotoPicker vehicleId="car-1" photos={photos} onChange={setPhotos} />;
}

describe('PhotoPicker', () => {
  it('removes a picked photo and deletes it from storage when the form closes unsaved', async () => {
    const a = await savePhoto(meta('a'), new Blob([new Uint8Array([1])]));
    const b = await savePhoto(meta('b'), new Blob([new Uint8Array([2])]));
    const { unmount } = render(<Form initial={[a, b]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo photo-a.jpg' }));
    expect(screen.queryByRole('button', { name: 'Remove photo photo-a.jpg' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove photo photo-b.jpg' })).toBeInTheDocument();
    unmount();
    // Neither photo is used by a saved record, so both go once the form closes.
    await waitFor(async () => {
      expect(await getPhotoBlob('a')).toBeUndefined();
      expect(await getPhotoBlob('b')).toBeUndefined();
    });
  });

  it('never deletes a photo that a saved record uses when the form closes', async () => {
    await seedCar();
    const kept = await savePhoto(meta('kept'), new Blob([new Uint8Array([1])]));
    await saveIssue({
      id: 'i1',
      vehicleId: 'car-1',
      title: 'Rattle',
      symptoms: 'Rattle over bumps',
      createdAt: '2026-12-01T08:00:00Z',
      photos: [kept],
    });
    // An edit form that shows the saved photo, then closes without saving a change.
    const { unmount } = render(<Form initial={[kept]} />);
    unmount();
    await new Promise((done) => setTimeout(done, 20));
    expect(await getPhotoBlob('kept')).toBeDefined();
  });

  it('keeps the photos that did save when one file in a multi-pick fails', async () => {
    const prepare = await import('../lib/photos.ts');
    const spy = vi
      .spyOn(prepare, 'preparePhoto')
      .mockResolvedValueOnce({ meta: meta('ok'), blob: new Blob([new Uint8Array([1])]) })
      .mockRejectedValueOnce(new Error('not an image'));
    render(<Form initial={[]} />);
    const input = screen.getByLabelText('Add photo');
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'a.jpg'), new File(['y'], 'b.txt')] },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('A photo could not be added');
    expect(screen.getByRole('button', { name: 'Remove photo photo-ok.jpg' })).toBeInTheDocument();
    spy.mockRestore();
  });
});
