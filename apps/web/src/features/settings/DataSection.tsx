import { type ChangeEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { exportAll, importAll } from '../../db/repo.ts';
import { todayIso } from '../../lib/format.ts';
import { Icon } from '../../ui/Icon.tsx';

function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function ExportControls() {
  const { t } = useTranslation();
  const [includePrivate, setIncludePrivate] = useState(false);
  const [includePhotos, setIncludePhotos] = useState(false);
  const onExport = async () => {
    const envelope = await exportAll({
      includePrivateDetails: includePrivate,
      includePhotos,
      now: new Date(),
    });
    downloadJson(`tsugi-export-${todayIso()}.json`, envelope);
  };
  return (
    <div className="data-block">
      <label className="checkbox">
        <input
          type="checkbox"
          checked={includePrivate}
          onChange={(e) => setIncludePrivate(e.target.checked)}
        />
        {t('settings.includePrivate')}
      </label>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={includePhotos}
          onChange={(e) => setIncludePhotos(e.target.checked)}
        />
        {t('settings.includePhotos')}
      </label>
      <button type="button" className="button" onClick={() => void onExport()}>
        <Icon name="download" /> {t('settings.export')}
      </button>
    </div>
  );
}

/** A failed import in plain words first, with the validation details folded away. */
function ImportFailure({ errors }: { errors: string[] }) {
  const { t } = useTranslation();
  if (errors.length === 0) return null;
  return (
    <div className="error-list" role="alert">
      <p>{t('settings.importFailed')}</p>
      <details>
        <summary>{t('settings.importDetails')}</summary>
        <ul>
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function ImportControls() {
  const { t } = useTranslation();
  const fileInput = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !window.confirm(t('settings.importConfirm'))) return;
    const result = await importAll(await file.text());
    setErrors(result.ok ? [] : result.errors);
    setMessage(
      result.ok ? t('settings.importDone', { count: result.value.data.vehicles.length }) : '',
    );
  };
  return (
    <div className="data-block">
      <button type="button" className="button" onClick={() => fileInput.current?.click()}>
        <Icon name="upload" /> {t('settings.import')}
      </button>
      <input
        ref={fileInput}
        className="visually-hidden"
        type="file"
        accept="application/json,.json"
        aria-label={t('settings.importFile')}
        tabIndex={-1}
        onChange={(e) => void onFile(e)}
      />
      {message && (
        <p className="success" role="status">
          {message}
        </p>
      )}
      <ImportFailure errors={errors} />
    </div>
  );
}

/** Export and import of all data as a versioned JSON file. */
export function DataSection() {
  const { t } = useTranslation();
  return (
    <section className="card" aria-labelledby="data-heading">
      <h2 id="data-heading">{t('settings.dataTitle')}</h2>
      <p className="field-hint">{t('settings.dataHint')}</p>
      <ExportControls />
      <ImportControls />
    </section>
  );
}
