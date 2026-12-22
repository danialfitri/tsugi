import type { LocalFileRef } from '@tsugi/schema';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getPhotoBlob, savePhoto } from '../db/photos.ts';
import { preparePhoto } from '../lib/photos.ts';
import { Icon } from './Icon.tsx';

/** Shows a stored photo. The object URL is released when the thumbnail goes away. */
export function PhotoThumb({ photo }: { photo: LocalFileRef }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let objectUrl: string | undefined;
    let live = true;
    void getPhotoBlob(photo.id).then((blob) => {
      if (!blob || !live) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      live = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photo.id]);
  return (
    <span className="photo-thumb">{url ? <img src={url} alt={photo.name} /> : photo.name}</span>
  );
}

interface PhotoPickerProps {
  vehicleId: string;
  photos: LocalFileRef[];
  onChange: (photos: LocalFileRef[]) => void;
  label?: string;
}

function usePhotoAdder(
  vehicleId: string,
  photos: LocalFileRef[],
  onChange: (p: LocalFileRef[]) => void,
) {
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = '';
    try {
      const added = [];
      for (const file of files) {
        const { meta, blob } = await preparePhoto(file, vehicleId);
        added.push(await savePhoto(meta, blob));
      }
      setError('');
      onChange([...photos, ...added]);
    } catch {
      setError(t('photos.failed'));
    }
  };
  return { error, onFiles };
}

/** Adds photos from the camera or gallery. Each is downscaled and stripped of metadata. */
export function PhotoPicker({ vehicleId, photos, onChange, label }: PhotoPickerProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const { error, onFiles } = usePhotoAdder(vehicleId, photos, onChange);
  return (
    <div className="field photo-picker">
      <button type="button" className="button" onClick={() => input.current?.click()}>
        <Icon name="camera" /> {label ?? t('photos.add')}
      </button>
      <input
        ref={input}
        className="visually-hidden"
        type="file"
        accept="image/*"
        multiple
        aria-label={label ?? t('photos.add')}
        tabIndex={-1}
        onChange={(e) => void onFiles(e)}
      />
      <p className="field-hint">{t('photos.privacy')}</p>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      {photos.length > 0 && (
        <div className="photo-row">
          {photos.map((p) => (
            <PhotoThumb key={p.id} photo={p} />
          ))}
        </div>
      )}
    </div>
  );
}
