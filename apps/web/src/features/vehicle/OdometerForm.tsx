import type { Vehicle } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';
import { addOdometerReading } from '../../db/repo.ts';
import {
  newId,
  parseOptionalNumber,
  toDisplayDistance,
  todayIso,
  typedDistanceKm,
} from '../../lib/format.ts';
import { ErrorList, FormActions, TextField } from '../../ui/fields.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { useFormValues, useSubmit } from '../../ui/useForm.ts';

interface OdometerFormProps {
  vehicle: Vehicle;
  currentKm: number;
  onDone: () => void;
}

function useOdometerForm({ vehicle, currentKm, onDone }: OdometerFormProps) {
  const unit = vehicle.odometerUnitPreference;
  const form = useFormValues({
    date: todayIso(),
    odometer: String(toDisplayDistance(currentKm, unit)),
  });
  const submission = useSubmit(async () => {
    const reading = parseOptionalNumber(form.values.odometer);
    await addOdometerReading({
      id: newId(),
      vehicleId: vehicle.id,
      date: form.values.date,
      odometerKm: reading === undefined ? undefined : typedDistanceKm(reading, currentKm, unit),
    });
    onDone();
  });
  return { ...form, ...submission };
}

export function OdometerForm(props: OdometerFormProps) {
  const { t } = useTranslation();
  const unit = props.vehicle.odometerUnitPreference;
  const { values, set, errors, busy, submit } = useOdometerForm(props);
  const shown = errors.map((e) => (e.includes('lower than') ? t('odometer.backwards') : e));
  return (
    <Sheet title={t('odometer.title')} onClose={props.onDone}>
      <form onSubmit={submit} noValidate>
        <div className="field-row">
          <TextField
            label={t('odometer.reading', { unit })}
            value={values.odometer}
            onChange={set('odometer')}
            inputMode="decimal"
          />
          <TextField
            label={t('odometer.date')}
            type="date"
            value={values.date}
            onChange={set('date')}
          />
        </div>
        <ErrorList errors={shown} />
        <FormActions>
          <button type="submit" className="button primary" disabled={busy}>
            {t('odometer.save')}
          </button>
        </FormActions>
      </form>
    </Sheet>
  );
}
