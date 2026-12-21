import type { ServiceItem, Vehicle } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';
import { addServiceRecord } from '../../db/repo.ts';
import {
  fromDisplayDistance,
  newId,
  parseOptionalNumber,
  toDisplayDistance,
  todayIso,
} from '../../lib/format.ts';
import { ErrorList, FormActions, SelectField, TextField } from '../../ui/fields.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { useFormValues, useSubmit } from '../../ui/useForm.ts';

interface ServiceFormProps {
  vehicle: Vehicle;
  items: ServiceItem[];
  itemId: string | undefined;
  currentKm: number;
  currency: string;
  onDone: () => void;
}

type Values = Record<'itemId' | 'date' | 'odometer' | 'cost' | 'performedBy' | 'notes', string>;

function recordInput(values: Values, vehicle: Vehicle, currency: string): unknown {
  const odometer = parseOptionalNumber(values.odometer);
  const cost = parseOptionalNumber(values.cost);
  const unit = vehicle.odometerUnitPreference;
  return {
    id: newId(),
    vehicleId: vehicle.id,
    itemId: values.itemId,
    date: values.date,
    odometerKm: odometer === undefined ? undefined : fromDisplayDistance(odometer, unit),
    ...(cost !== undefined && { cost, currency }),
    ...(values.performedBy.trim() && { performedBy: values.performedBy.trim() }),
    notes: values.notes,
  };
}

function useServiceForm({ vehicle, items, itemId, currentKm, currency, onDone }: ServiceFormProps) {
  const unit = vehicle.odometerUnitPreference;
  const form = useFormValues<Values>({
    itemId: itemId ?? items.find((i) => i.applicable)?.id ?? '',
    date: todayIso(),
    odometer: String(toDisplayDistance(currentKm, unit)),
    cost: '',
    performedBy: '',
    notes: '',
  });
  const submission = useSubmit(async () => {
    await addServiceRecord(recordInput(form.values, vehicle, currency));
    onDone();
  });
  return { ...form, ...submission };
}

interface FieldsProps {
  values: Values;
  set: (field: keyof Values) => (value: string) => void;
  unit: string;
  currency: string;
}

function ServiceFields({ values, set, unit, currency }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <div className="field-row">
        <TextField
          label={t('service.date')}
          type="date"
          value={values.date}
          onChange={set('date')}
        />
        <TextField
          label={t('service.odometer', { unit })}
          value={values.odometer}
          onChange={set('odometer')}
          inputMode="decimal"
        />
      </div>
      <div className="field-row">
        <TextField
          label={t('service.cost', { currency })}
          value={values.cost}
          onChange={set('cost')}
          inputMode="decimal"
        />
        <TextField
          label={t('service.performedBy')}
          value={values.performedBy}
          onChange={set('performedBy')}
          placeholder={t('service.performedByPlaceholder')}
        />
      </div>
      <TextField label={t('service.notes')} value={values.notes} onChange={set('notes')} />
    </>
  );
}

/** Log a completed service. Odometer is entered in the vehicle's own unit. */
export function ServiceForm(props: ServiceFormProps) {
  const { t } = useTranslation();
  const { values, set, errors, busy, submit } = useServiceForm(props);
  const options = props.items
    .filter((i) => i.applicable)
    .map((i) => ({ value: i.id, label: i.name }));
  return (
    <Sheet title={t('service.title')} onClose={props.onDone}>
      <form onSubmit={submit} noValidate>
        <SelectField
          label={t('service.item')}
          value={values.itemId}
          onChange={set('itemId')}
          options={options}
        />
        <ServiceFields
          values={values}
          set={set}
          unit={props.vehicle.odometerUnitPreference}
          currency={props.currency}
        />
        <ErrorList errors={errors} />
        <FormActions>
          <button type="submit" className="button primary" disabled={busy}>
            {t('service.save')}
          </button>
        </FormActions>
      </form>
    </Sheet>
  );
}
