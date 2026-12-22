import type { LocalFileRef } from '@tsugi/schema';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { deleteUnreferencedPhotos, getPhotoBlob, savePhoto } from '../db/photos.ts';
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
    const added: LocalFileRef[] = [];
    let failed = false;
    for (const file of files) {
      try {
        const { meta, blob } = await preparePhoto(file, vehicleId);
        added.push(await savePhoto(meta, blob));
      } catch {
        failed = true;
      }
    }
    setError(failed ? t('photos.failed') : '');
    // Photos that did save are kept in the form, so none is left in storage unseen.
    if (added.length > 0) onChange([...photos, ...added]);
  };
  return { error, onFiles };
}

/**
 * Remembers every photo this picker has shown. When the form closes, those that no saved
 * record points to (removed, or picked in a cancelled form) are deleted.
 */
function useOrphanCleanup(photos: LocalFileRef[]) {
  const seen = useRef(new Set<string>());
  useEffect(() => {
    photos.forEach((p) => seen.current.add(p.id));
  }, [photos]);
  useEffect(() => {
    const ids = seen.current;
    return () => {
      // Runs after the form's own save has finished, because saving happens before closing.
      // Best effort: a photo left behind is harmless, so a failure here is not shown.
      setTimeout(() => void deleteUnreferencedPhotos([...ids]).catch(() => undefined), 0);
    };
  }, []);
}

function PhotoRow({ photos, onChange }: Pick<PhotoPickerProps, 'photos' | 'onChange'>) {
  const { t } = useTranslation();
  if (photos.length === 0) return null;
  return (
    <div className="photo-row">
      {photos.map((p) => (
        <span key={p.id} className="photo-item">
          <PhotoThumb photo={p} />
          <button
            type="button"
            className="button photo-remove"
            aria-label={t('photos.remove', { name: p.name })}
            onClick={() => onChange(photos.filter((x) => x.id !== p.id))}
          >
            <Icon name="close" />
          </button>
        </span>
      ))}
    </div>
  );
}

/** Adds photos from the camera or gallery. Each is downscaled and stripped of metadata. */
export function PhotoPicker({ vehicleId, photos, onChange, label }: PhotoPickerProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const { error, onFiles } = usePhotoAdder(vehicleId, photos, onChange);
  useOrphanCleanup(photos);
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
      <PhotoRow photos={photos} onChange={onChange} />
    </div>
  );
}
