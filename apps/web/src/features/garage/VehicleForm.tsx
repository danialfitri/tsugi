import type { DistanceUnit, Vehicle, VehicleType } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';
import { addVehicle, updateVehicle } from '../../db/repo.ts';
import { ErrorList, FormActions, Segmented, TextField } from '../../ui/fields.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { useFormValues, useSubmit } from '../../ui/useForm.ts';
import {
  type VehicleFormValues,
  initialVehicleValues,
  vehicleInputFromValues,
} from './vehicleFormModel.ts';

interface FieldsProps {
  values: VehicleFormValues;
  set: (field: keyof VehicleFormValues) => (value: string) => void;
}

function NameFields({ values, set }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <div className="field-row">
      <TextField
        label={t('vehicle.make')}
        value={values.make}
        onChange={set('make')}
        maxLength={60}
        required
      />
      <TextField
        label={t('vehicle.model')}
        value={values.model}
        onChange={set('model')}
        maxLength={60}
        required
      />
    </div>
  );
}

function BasicsFields({ values, set }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <Segmented<VehicleType>
        label={t('vehicle.type')}
        value={values.type}
        onChange={set('type')}
        options={[
          { value: 'car', label: t('vehicle.car') },
          { value: 'motorcycle', label: t('vehicle.motorcycle') },
        ]}
      />
      <NameFields values={values} set={set} />
      <div className="field-row">
        <TextField
          label={t('vehicle.year')}
          value={values.year}
          onChange={set('year')}
          inputMode="numeric"
          required
        />
        <TextField
          label={t('vehicle.fuel')}
          value={values.fuel}
          onChange={set('fuel')}
          maxLength={60}
        />
      </div>
      <TextField
        label={t('vehicle.engine')}
        value={values.engine}
        onChange={set('engine')}
        maxLength={100}
      />
    </>
  );
}

function StartFields({ values, set }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <Segmented<DistanceUnit>
        label={t('vehicle.unit')}
        value={values.unit}
        onChange={set('unit')}
        options={[
          { value: 'km', label: t('units.km') },
          { value: 'mi', label: t('units.mi') },
        ]}
      />
      <div className="field-row">
        <TextField
          label={t('vehicle.startOdometer', { unit: values.unit })}
          value={values.startOdometer}
          onChange={set('startOdometer')}
          inputMode="decimal"
          required
        />
        <TextField
          label={t('vehicle.startDate')}
          type="date"
          value={values.startDate}
          onChange={set('startDate')}
          required
        />
      </div>
      <p className="field-hint">{t('vehicle.startHint')}</p>
    </>
  );
}

function PrivateFields({ values, set }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <details className="private-details">
      <summary>{t('vehicle.privateTitle')}</summary>
      <p className="field-hint">{t('vehicle.privateHint')}</p>
      <div className="field-row">
        <TextField label={t('vehicle.plate')} value={values.plate} onChange={set('plate')} />
        <TextField
          label={t('vehicle.vin')}
          value={values.vin}
          onChange={set('vin')}
          maxLength={17}
        />
      </div>
    </details>
  );
}

interface VehicleFormProps {
  vehicle?: Vehicle;
  defaultUnit: DistanceUnit;
  onDone: (vehicle: Vehicle | undefined) => void;
}

/** Add a new vehicle, or edit one when `vehicle` is given. */
export function VehicleForm({ vehicle, defaultUnit, onDone }: VehicleFormProps) {
  const { t } = useTranslation();
  const { values, set } = useFormValues(initialVehicleValues(vehicle, defaultUnit));
  const { errors, busy, submit } = useSubmit(async () => {
    const input = vehicleInputFromValues(values, vehicle?.id);
    if (vehicle) await updateVehicle(input);
    onDone(vehicle ? undefined : await addVehicle(input));
  });
  return (
    <Sheet
      title={vehicle ? t('vehicle.editTitle') : t('vehicle.addTitle')}
      onClose={() => onDone(undefined)}
    >
      <form onSubmit={submit} noValidate>
        <BasicsFields values={values} set={set} />
        <StartFields values={values} set={set} />
        <PrivateFields values={values} set={set} />
        <ErrorList errors={errors} />
        <FormActions>
          <button type="submit" className="button primary" disabled={busy}>
            {vehicle ? t('common.save') : t('vehicle.addButton')}
          </button>
        </FormActions>
      </form>
    </Sheet>
  );
}
