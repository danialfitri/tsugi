import type { ServiceItem, Vehicle } from '@tsugi/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type VehicleData, scheduleFor, useSettings, useVehicleData } from '../../db/hooks.ts';
import { deleteVehicle } from '../../db/repo.ts';
import { formatDistance } from '../../lib/format.ts';
import { type Route, href, navigate } from '../../lib/route.ts';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import { VehicleForm } from '../garage/VehicleForm.tsx';
import { DueList, NotApplicableList } from './DueList.tsx';
import { History } from './History.tsx';
import { IntervalForm } from './IntervalForm.tsx';
import { OdometerForm } from './OdometerForm.tsx';
import { ServiceForm } from './ServiceForm.tsx';
import { track } from '../../ui/WriteError.tsx';

type Panel =
  | { kind: 'service'; itemId?: string }
  | { kind: 'odometer' }
  | { kind: 'interval'; item: ServiceItem }
  | { kind: 'edit' }
  | null;

function VehicleHeader({ vehicle, onEdit }: { vehicle: Vehicle; onEdit: () => void }) {
  const { t } = useTranslation();
  const onDelete = async () => {
    if (!window.confirm(t('vehicle.deleteConfirm', { name: `${vehicle.make} ${vehicle.model}` })))
      return;
    await deleteVehicle(vehicle.id);
    navigate({ name: 'garage' });
  };
  return (
    <header className="screen-header">
      <a className="back-link" href={href({ name: 'garage' })}>
        <Icon name="back" size={20} /> {t('garage.title')}
      </a>
      <p className="eyebrow">
        {vehicle.year}
        {vehicle.engine && ` · ${vehicle.engine}`}
        {vehicle.fuel && ` · ${vehicle.fuel}`}
      </p>
      <h1>
        {vehicle.make} {vehicle.model}
      </h1>
      <div className="header-tools">
        <button type="button" className="icon-button" onClick={onEdit}>
          <Icon name="edit" label={t('vehicle.edit')} />
        </button>
        <button type="button" className="icon-button danger" onClick={() => void track(onDelete())}>
          <Icon name="trash" label={t('vehicle.delete')} />
        </button>
      </div>
    </header>
  );
}

function OdometerHero({
  data,
  currentKm,
  setPanel,
}: {
  data: VehicleData;
  currentKm: number;
  setPanel: (p: Panel) => void;
}) {
  const { t } = useTranslation();
  return (
    <section className="card hero" aria-label={t('vehicle.odometer')}>
      <div>
        <p className="hero-label">{t('vehicle.odometer')}</p>
        <p className="hero-value">
          {formatDistance(currentKm, data.vehicle.odometerUnitPreference)}
        </p>
      </div>
      <div className="hero-actions">
        <button
          type="button"
          className="button primary"
          onClick={() => setPanel({ kind: 'service' })}
        >
          <Icon name="wrench" /> {t('vehicle.logService')}
        </button>
        <button type="button" className="button" onClick={() => setPanel({ kind: 'odometer' })}>
          <Icon name="gauge" /> {t('vehicle.updateOdometer')}
        </button>
      </div>
    </section>
  );
}

function ToolLink({
  to,
  icon,
  label,
  detail,
}: {
  to: Route;
  icon: IconName;
  label: string;
  detail?: string | undefined;
}) {
  return (
    <li>
      <a className="tool-link" href={href(to)}>
        <Icon name={icon} />
        <span className="tool-label">{label}</span>
        {detail && <span className="tool-detail">{detail}</span>}
      </a>
    </li>
  );
}

function VehicleTools({ data }: { data: VehicleData }) {
  const { t } = useTranslation();
  const vehicleId = data.vehicle.id;
  const open = data.issues.filter((i) => i.status !== 'resolved').length;
  return (
    <nav aria-label={t('tools.title')}>
      <ul className="tool-grid">
        <ToolLink
          to={{ name: 'register', vehicleId }}
          icon="drop"
          label={t('tools.register')}
          detail={t('tools.entries', { count: data.registerEntries.length })}
        />
        <ToolLink to={{ name: 'check', vehicleId }} icon="checklist" label={t('tools.check')} />
        <ToolLink
          to={{ name: 'issues', vehicleId }}
          icon="alert"
          label={t('tools.issues')}
          detail={open > 0 ? t('tools.openIssues', { count: open }) : undefined}
        />
        <ToolLink to={{ name: 'backfill', vehicleId }} icon="stack" label={t('tools.backfill')} />
      </ul>
    </nav>
  );
}

function PanelView({
  panel,
  data,
  currentKm,
  close,
}: {
  panel: Panel;
  data: VehicleData;
  currentKm: number;
  close: () => void;
}) {
  const settings = useSettings();
  const { vehicle, items } = data;
  if (panel?.kind === 'service') {
    return (
      <ServiceForm
        vehicle={vehicle}
        items={items}
        itemId={panel.itemId}
        currentKm={currentKm}
        currency={settings.currency}
        onDone={close}
      />
    );
  }
  if (panel?.kind === 'odometer')
    return <OdometerForm vehicle={vehicle} currentKm={currentKm} onDone={close} />;
  if (panel?.kind === 'interval')
    return <IntervalForm item={panel.item} unit={vehicle.odometerUnitPreference} onDone={close} />;
  if (panel?.kind === 'edit')
    return <VehicleForm vehicle={vehicle} defaultUnit={settings.distanceUnit} onDone={close} />;
  return null;
}

function VehicleView({ data }: { data: VehicleData }) {
  const { t } = useTranslation();
  const [panel, setPanel] = useState<Panel>(null);
  const { currentKm, entries } = scheduleFor(data);
  return (
    <main className="screen">
      <VehicleHeader vehicle={data.vehicle} onEdit={() => setPanel({ kind: 'edit' })} />
      <OdometerHero data={data} currentKm={currentKm} setPanel={setPanel} />
      <VehicleTools data={data} />
      <section aria-labelledby="due-heading">
        <h2 id="due-heading" className="section-title">
          {t('due.title')}
        </h2>
        <p className="section-hint">{t('due.genericNote')}</p>
        <DueList
          entries={entries}
          items={data.items}
          onLog={(itemId) => setPanel({ kind: 'service', itemId })}
          onEditInterval={(item) => setPanel({ kind: 'interval', item })}
        />
        <NotApplicableList items={data.items} />
      </section>
      <History data={data} />
      <PanelView panel={panel} data={data} currentKm={currentKm} close={() => setPanel(null)} />
    </main>
  );
}

export function VehicleScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const data = useVehicleData(id);
  if (data === undefined) return null;
  if (data === null) {
    return (
      <main className="screen">
        <a className="back-link" href={href({ name: 'garage' })}>
          <Icon name="back" size={20} /> {t('garage.title')}
        </a>
        <p>{t('vehicle.notFound')}</p>
      </main>
    );
  }
  return <VehicleView data={data} />;
}
