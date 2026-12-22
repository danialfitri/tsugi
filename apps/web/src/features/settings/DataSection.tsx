import { type ChangeEvent, useRef, useState } from 'react';
import { type TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { parseExport } from '@tsugi/schema';
import { exportAll, importAll } from '../../db/repo.ts';
import { importWarnings } from '../../db/backup.ts';
import { todayIso } from '../../lib/format.ts';
import { Icon } from '../../ui/Icon.tsx';
import { track } from '../../ui/WriteError.tsx';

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
      <button
        type="button"
        className="button"
        onClick={() => void track(onExport(), 'app.exportFailed')}
      >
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

type Translate = TFunction;

/** Validates, asks (naming anything the file would remove), then replaces the data. */
async function runImport(
  json: string,
  t: Translate,
): Promise<{ errors: string[]; message: string }> {
  const checked = parseExport(json);
  if (!checked.ok) return { errors: checked.errors, message: '' };
  try {
    const warnings = await importWarnings(checked.value);
    const text = [
      t('settings.importConfirm'),
      ...warnings.map((w) => t(`settings.importLoses.${w}`)),
    ];
    if (!window.confirm(text.join('\n\n'))) return { errors: [], message: '' };
    await importAll(json);
    return {
      errors: [],
      message: t('settings.importDone', { count: checked.value.data.vehicles.length }),
    };
  } catch (error) {
    return { errors: [String(error)], message: '' };
  }
}

/** Bigger files are refused before reading, so the page does not freeze or run out of memory. */
export const MAX_IMPORT_BYTES = 500 * 1024 * 1024;

/** Reads the chosen file and imports it. Never throws: every failure comes back as errors. */
async function readAndImport(file: File, t: Translate) {
  if (file.size > MAX_IMPORT_BYTES) return { errors: [t('settings.importTooBig')], message: '' };
  return file.text().then(
    (json) => runImport(json, t),
    (error: unknown) => ({ errors: [String(error)], message: '' }),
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
    if (!file) return;
    setMessage('');
    const outcome = await readAndImport(file, t);
    setErrors(outcome.errors);
    setMessage(outcome.message);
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
