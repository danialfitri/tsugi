import type { ServiceItem } from '@tsugi/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type VehicleData, useSettings } from '../../db/hooks.ts';
import { InputError, addServiceRecords } from '../../db/repo.ts';
import { useSubmit } from '../../ui/useForm.ts';
import { navigate } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { PhotoPicker } from '../../ui/Photos.tsx';
import { VehiclePage } from '../../ui/VehiclePage.tsx';
import { ErrorList, SelectField, TextField } from '../../ui/fields.tsx';
import { type BackfillRow, emptyRow, validateRows } from './backfillModel.ts';

interface RowProps {
  row: BackfillRow;
  index: number;
  items: ServiceItem[];
  data: VehicleData;
  currency: string;
  onChange: (row: BackfillRow) => void;
  onRemove: () => void;
}

function CostFields({
  row,
  set,
  currency,
}: {
  row: BackfillRow;
  set: (f: keyof BackfillRow) => (v: string) => void;
  currency: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="field-row">
      <TextField
        label={t('service.cost', { currency })}
        value={row.cost}
        onChange={set('cost')}
        inputMode="decimal"
      />
      <TextField
        label={t('service.performedBy')}
        value={row.performedBy}
        onChange={set('performedBy')}
      />
    </div>
  );
}

function RowFields({ row, index, items, data, currency, onChange, onRemove }: RowProps) {
  const { t } = useTranslation();
  const set = (field: keyof BackfillRow) => (value: string) => onChange({ ...row, [field]: value });
  const unit = data.vehicle.odometerUnitPreference;
  return (
    <fieldset className="card backfill-row">
      <legend>{t('backfill.row', { number: index + 1 })}</legend>
      <SelectField
        label={t('service.item')}
        value={row.itemId}
        onChange={set('itemId')}
        options={items.map((i) => ({ value: i.id, label: i.name }))}
      />
      <div className="field-row">
        <TextField label={t('service.date')} type="date" value={row.date} onChange={set('date')} />
        <TextField
          label={t('service.odometer', { unit })}
          value={row.odometer}
          onChange={set('odometer')}
          inputMode="decimal"
        />
      </div>
      <CostFields row={row} set={set} currency={currency} />
      <PhotoPicker
        vehicleId={data.vehicle.id}
        photos={row.photos}
        onChange={(photos) => onChange({ ...row, photos })}
        label={t('photos.addReceipt')}
      />
      <button type="button" className="button subtle" onClick={onRemove}>
        {t('backfill.remove')}
      </button>
    </fieldset>
  );
}

function useBackfill(data: VehicleData) {
  const { t } = useTranslation();
  const { currency } = useSettings();
  const items = data.items.filter((i) => i.applicable);
  const firstItem = items[0]?.id ?? '';
  const [rows, setRows] = useState(() => [
    emptyRow(firstItem),
    emptyRow(firstItem),
    emptyRow(firstItem),
  ]);
  const update = (key: string, next: BackfillRow) =>
    setRows((r) => r.map((x) => (x.key === key ? next : x)));
  // useSubmit disables the button while saving, so a double click cannot save twice.
  const {
    errors,
    busy,
    submit: onSave,
  } = useSubmit(async () => {
    const result = validateRows(rows, data.vehicle, currency);
    if (result.errors.length > 0) throw new InputError(result.errors);
    if (result.records.length === 0) throw new InputError([t('backfill.nothing')]);
    await addServiceRecords(result.records);
    navigate({ name: 'vehicle', id: data.vehicle.id });
  });
  const addRow = () => setRows((r) => [...r, emptyRow(r.at(-1)?.itemId ?? firstItem)]);
  const removeRow = (key: string) => setRows((r) => r.filter((x) => x.key !== key));
  return { rows, errors, busy, items, currency, update, addRow, removeRow, onSave };
}

function BackfillForm({ data }: { data: VehicleData }) {
  const { t } = useTranslation();
  const { rows, errors, busy, items, currency, update, addRow, removeRow, onSave } =
    useBackfill(data);
  return (
    <form onSubmit={(e) => void onSave(e)} noValidate>
      {rows.map((row, index) => (
        <RowFields
          key={row.key}
          {...{ row, index, items, data, currency }}
          onChange={(next) => update(row.key, next)}
          onRemove={() => removeRow(row.key)}
        />
      ))}
      <button type="button" className="button wide" onClick={addRow}>
        <Icon name="plus" /> {t('backfill.addRow')}
      </button>
      <ErrorList errors={errors} />
      <button type="submit" className="button primary wide" disabled={busy}>
        {t('backfill.save')}
      </button>
    </form>
  );
}

/** Enter many past services quickly, for example from a paper service book. */
export function BackfillScreen({ vehicleId }: { vehicleId: string }) {
  const { t } = useTranslation();
  return (
    <VehiclePage vehicleId={vehicleId} title={t('backfill.title')}>
      {(data) => (
        <>
          <p className="section-hint">{t('backfill.intro')}</p>
          <BackfillForm data={data} />
        </>
      )}
    </VehiclePage>
  );
}
