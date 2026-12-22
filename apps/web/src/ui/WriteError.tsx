import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { InputError } from '../db/parse.ts';

/**
 * One notice for writes that happen outside a form (delete buttons, toggles, settings). Forms
 * show their own errors through useSubmit; everything else goes through track() so a failed
 * save is never silent.
 */
let failure: { key: string; details: string[] } | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function reportWriteFailure(error: unknown, key = 'app.writeFailed'): void {
  const details =
    error instanceof InputError ? error.errors : [String((error as Error)?.message ?? error)];
  failure = { key, details };
  notify();
}

export function clearWriteFailure(): void {
  failure = undefined;
  notify();
}

/** Runs a write and reports it if it fails. Resolves either way. */
export async function track(write: Promise<unknown>, key?: string): Promise<void> {
  try {
    await write;
  } catch (error) {
    reportWriteFailure(error, key);
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function WriteErrorNotice() {
  const { t } = useTranslation();
  const current = useSyncExternalStore(subscribe, () => failure);
  if (!current) return null;
  return (
    <div className="write-error" role="alert">
      <p>{t(current.key)}</p>
      <details>
        <summary>{t('settings.importDetails')}</summary>
        <ul>
          {current.details.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      </details>
      <button type="button" className="button" onClick={clearWriteFailure}>
        {t('app.dismiss')}
      </button>
    </div>
  );
}
