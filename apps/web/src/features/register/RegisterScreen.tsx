import { type RegisterEntry, kpaToPsi, tyreAgeYears } from '@tsugi/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { scheduleFor, useSettings } from '../../db/hooks.ts';
import { deleteRegisterEntry } from '../../db/records.ts';
import { formatDate, formatDistance, formatMoney, todayIso } from '../../lib/format.ts';
import { Icon } from '../../ui/Icon.tsx';
import { PhotoThumb } from '../../ui/Photos.tsx';
import { VehiclePage } from '../../ui/VehiclePage.tsx';
import { RegisterForm } from './RegisterForm.tsx';
import { track } from '../../ui/WriteError.tsx';

function pressureText(kpa: number | undefined, unit: string): string | undefined {
  if (kpa === undefined) return undefined;
  if (unit === 'psi') return `${Math.round(kpaToPsi(kpa))} psi`;
  return unit === 'bar' ? `${(kpa / 100).toFixed(1)} bar` : `${Math.round(kpa)} kPa`;
}

function TyreLine({ entry }: { entry: RegisterEntry }) {
  const { t } = useTranslation();
  const { pressureUnit } = useSettings();
  const tyre = entry.tyre;
  if (!tyre) return null;
  const age = tyre.dotCode ? tyreAgeYears(tyre.dotCode, todayIso()) : null;
  const parts = [
    tyre.size,
    tyre.dotCode && t('register.dotLine', { code: tyre.dotCode, age }),
    pressureText(tyre.pressureFrontKpa, pressureUnit) &&
      t('register.frontLine', { value: pressureText(tyre.pressureFrontKpa, pressureUnit) }),
    pressureText(tyre.pressureRearKpa, pressureUnit) &&
      t('register.rearLine', { value: pressureText(tyre.pressureRearKpa, pressureUnit) }),
    tyre.rotated && t('register.rotatedLine'),
  ].filter(Boolean);
  return (
    <>
      <p className="history-meta">{parts.join(' · ')}</p>
      {age !== null && age >= 6 && (
        <p className="history-notes">{t('register.oldTyre', { age })}</p>
      )}
    </>
  );
}

function EntryItem({ entry, unit }: { entry: RegisterEntry; unit: 'km' | 'mi' }) {
  const { t } = useTranslation();
  const title = [entry.brand, entry.product, entry.spec].filter(Boolean).join(' · ');
  const onDelete = () => {
    if (window.confirm(t('register.deleteConfirm'))) void track(deleteRegisterEntry(entry.id));
  };
  return (
    <li>
      <div>
        <p className="history-name">{title || t(`register.categories.${entry.category}`)}</p>
        <p className="history-meta">
          {formatDate(entry.date)} · {formatDistance(entry.odometerKm, unit)}
          {entry.quantity !== undefined &&
            ` · ${entry.quantity} ${t(`register.units.${entry.unit ?? 'pieces'}`)}`}
          {entry.performedBy && ` · ${entry.performedBy}`}
        </p>
        <TyreLine entry={entry} />
        {entry.manualValue && (
          <p className="history-notes">{t('register.manualLine', { value: entry.manualValue })}</p>
        )}
        {entry.notes && <p className="history-notes">{entry.notes}</p>}
        {entry.attachments.length > 0 && (
          <div className="photo-row">
            {entry.attachments.map((p) => (
              <PhotoThumb key={p.id} photo={p} />
            ))}
          </div>
        )}
      </div>
      <div className="entry-side">
        {entry.cost !== undefined && entry.currency && (
          <span className="history-cost">{formatMoney(entry.cost, entry.currency)}</span>
        )}
        <button type="button" className="icon-button" onClick={onDelete}>
          <Icon name="trash" label={t('register.delete')} />
        </button>
      </div>
    </li>
  );
}

function groupByCategory(entries: RegisterEntry[]): [string, RegisterEntry[]][] {
  const sorted = [...entries].sort(
    (a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm,
  );
  const groups = new Map<string, RegisterEntry[]>();
  for (const entry of sorted)
    groups.set(entry.category, [...(groups.get(entry.category) ?? []), entry]);
  return [...groups];
}

/** The fluids and parts register: what went into the vehicle, grouped by kind. */
export function RegisterScreen({ vehicleId }: { vehicleId: string }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  return (
    <VehiclePage vehicleId={vehicleId} title={t('register.title')}>
      {(data) => {
        const unit = data.vehicle.odometerUnitPreference;
        const groups = groupByCategory(data.registerEntries);
        return (
          <>
            <p className="section-hint">{t('register.intro')}</p>
            <button type="button" className="button primary wide" onClick={() => setAdding(true)}>
              <Icon name="plus" /> {t('register.add')}
            </button>
            {groups.length === 0 && <p className="empty-note">{t('register.empty')}</p>}
            {groups.map(([category, entries]) => (
              <section key={category} aria-labelledby={`reg-${category}`}>
                <h2 id={`reg-${category}`} className="section-title">
                  {t(`register.categories.${category}`)}
                </h2>
                <ul className="card history-list">
                  {entries.map((e) => (
                    <EntryItem key={e.id} entry={e} unit={unit} />
                  ))}
                </ul>
              </section>
            ))}
            {adding && (
              <RegisterForm
                vehicle={data.vehicle}
                currentKm={scheduleFor(data).currentKm}
                onDone={() => setAdding(false)}
              />
            )}
          </>
        );
      }}
    </VehiclePage>
  );
}
