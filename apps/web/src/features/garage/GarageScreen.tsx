import type { Vehicle } from '@tsugi/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { scheduleFor, useSettings, useVehicleData, useVehicles } from '../../db/hooks.ts';
import { formatDistance } from '../../lib/format.ts';
import { href, navigate } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { VehicleForm } from './VehicleForm.tsx';

function StatusSummary({ vehicleId }: { vehicleId: string }) {
  const { t } = useTranslation();
  const data = useVehicleData(vehicleId);
  // Keep the line's height while loading, so the cards below do not jump when it arrives.
  if (!data)
    return (
      <div className="vehicle-card-meta" aria-hidden="true">
        <span className="chip is-placeholder">&nbsp;</span>
      </div>
    );
  const { currentKm, entries } = scheduleFor(data);
  const overdue = entries.filter((e) => e.status === 'overdue').length;
  const soon = entries.filter((e) => e.status === 'dueSoon').length;
  return (
    <div className="vehicle-card-meta">
      <span>{formatDistance(currentKm, data.vehicle.odometerUnitPreference)}</span>
      {overdue > 0 && (
        <span className="chip is-overdue">{t('garage.overdue', { count: overdue })}</span>
      )}
      {soon > 0 && <span className="chip is-dueSoon">{t('garage.dueSoon', { count: soon })}</span>}
      {overdue + soon === 0 && <span className="chip is-ok">{t('garage.allGood')}</span>}
    </div>
  );
}

function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  return (
    <li>
      <a className="vehicle-card" href={href({ name: 'vehicle', id: vehicle.id })}>
        <span className="vehicle-card-icon">
          <Icon name={vehicle.type === 'motorcycle' ? 'motorcycle' : 'car'} size={30} />
        </span>
        <span className="vehicle-card-body">
          <span className="vehicle-card-year">{vehicle.year}</span>
          <span className="vehicle-card-title">
            {vehicle.make} {vehicle.model}
          </span>
          <StatusSummary vehicleId={vehicle.id} />
        </span>
      </a>
    </li>
  );
}

function EmptyGarage({ onAdd }: { onAdd: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="empty-state">
      <div className="empty-state-art">
        <Icon name="gauge" size={56} />
      </div>
      <h2>{t('garage.emptyTitle')}</h2>
      <p>{t('garage.emptyBody')}</p>
      <button type="button" className="button primary" onClick={onAdd}>
        <Icon name="plus" /> {t('garage.addFirst')}
      </button>
    </div>
  );
}

function GarageHeader({ onAdd }: { onAdd: (() => void) | undefined }) {
  const { t } = useTranslation();
  return (
    <header className="screen-header">
      <p className="eyebrow">{t('app.tagline')}</p>
      <h1>{t('garage.title')}</h1>
      {onAdd && (
        <button type="button" className="button primary header-action" onClick={onAdd}>
          <Icon name="plus" /> {t('garage.add')}
        </button>
      )}
    </header>
  );
}

export function GarageScreen() {
  const vehicles = useVehicles();
  const settings = useSettings();
  const [adding, setAdding] = useState(false);
  if (!vehicles) return null;
  return (
    <main className="screen">
      <GarageHeader onAdd={vehicles.length > 0 ? () => setAdding(true) : undefined} />
      {vehicles.length === 0 ? (
        <EmptyGarage onAdd={() => setAdding(true)} />
      ) : (
        <ul className="vehicle-list">
          {vehicles.map((v) => (
            <VehicleCard key={v.id} vehicle={v} />
          ))}
        </ul>
      )}
      {adding && (
        <VehicleForm
          defaultUnit={settings.distanceUnit}
          onDone={(added) => {
            setAdding(false);
            if (added) navigate({ name: 'vehicle', id: added.id });
          }}
        />
      )}
    </main>
  );
}
