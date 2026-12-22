import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { type VehicleData, useVehicleData } from '../db/hooks.ts';
import { href } from '../lib/route.ts';
import { Icon } from './Icon.tsx';

interface VehiclePageProps {
  vehicleId: string;
  title: string;
  /** Where the back link goes. Defaults to the vehicle page. */
  backTo?: { href: string; label: string };
  children: (data: VehicleData) => ReactNode;
}

/** A screen that belongs to one vehicle: back link, title, and the vehicle's data. */
export function VehiclePage({ vehicleId, title, backTo, children }: VehiclePageProps) {
  const { t } = useTranslation();
  const data = useVehicleData(vehicleId);
  if (data === undefined) return null;
  if (data === null) {
    return (
      <main className="screen">
        <a className="back-link" href={href({ name: 'garage' })}>
          <Icon name="back" size={20} /> {t('garage.title')}
        </a>
        <p className="empty-note">{t('vehicle.notFound')}</p>
      </main>
    );
  }
  const name = `${data.vehicle.make} ${data.vehicle.model}`;
  const back = backTo ?? { href: href({ name: 'vehicle', id: vehicleId }), label: name };
  return (
    <main className="screen">
      <header className="screen-header">
        <a className="back-link" href={back.href}>
          <Icon name="back" size={20} /> {back.label}
        </a>
        <p className="eyebrow">{name}</p>
        <h1>{title}</h1>
      </header>
      {children(data)}
    </main>
  );
}
