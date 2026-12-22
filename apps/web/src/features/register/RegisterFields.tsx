import type { PressureUnit } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';
import { SelectField, TextField } from '../../ui/fields.tsx';
import type { RegisterValues } from './registerModel.ts';

interface FieldsProps {
  values: RegisterValues;
  set: (field: keyof RegisterValues) => (value: string) => void;
}

const UNITS = ['litres', 'grams', 'pieces'] as const;
const POSITIONS = [
  'all',
  'front',
  'rear',
  'front-left',
  'front-right',
  'rear-left',
  'rear-right',
  'spare',
] as const;

/** Brand, product, spec and amount. */
export function ProductFields({ values, set }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <div className="field-row">
        <TextField label={t('register.brand')} value={values.brand} onChange={set('brand')} />
        <TextField label={t('register.product')} value={values.product} onChange={set('product')} />
      </div>
      <TextField
        label={t('register.spec')}
        hint={t('register.specHint')}
        value={values.spec}
        onChange={set('spec')}
      />
      <div className="field-row">
        <TextField
          label={t('register.quantity')}
          value={values.quantity}
          onChange={set('quantity')}
          inputMode="decimal"
        />
        <SelectField
          label={t('register.unit')}
          value={values.unit}
          onChange={set('unit')}
          options={UNITS.map((u) => ({ value: u, label: t(`register.units.${u}`) }))}
        />
      </div>
    </>
  );
}

/** Date, odometer, cost, who did it and notes. */
export function WhenFields({
  values,
  set,
  unit,
  currency,
}: FieldsProps & { unit: string; currency: string }) {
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
    </>
  );
}

/** What the owner's manual says (typed by the user) and free notes. */
export function ManualFields({ values, set }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <TextField
        label={t('register.manualValue')}
        hint={t('register.manualValueHint')}
        value={values.manualValue}
        onChange={set('manualValue')}
      />
      <TextField label={t('service.notes')} value={values.notes} onChange={set('notes')} />
    </>
  );
}

function TyrePressureFields({
  values,
  set,
  pressureUnit,
}: FieldsProps & { pressureUnit: PressureUnit }) {
  const { t } = useTranslation();
  return (
    <div className="field-row">
      <TextField
        label={t('register.pressureFront', { unit: pressureUnit })}
        value={values.pressureFront}
        onChange={set('pressureFront')}
        inputMode="decimal"
      />
      <TextField
        label={t('register.pressureRear', { unit: pressureUnit })}
        value={values.pressureRear}
        onChange={set('pressureRear')}
        inputMode="decimal"
      />
    </div>
  );
}

function TyreFitFields({ values, set }: FieldsProps) {
  const { t } = useTranslation();
  const positions = POSITIONS.map((p) => ({ value: p, label: t(`register.positions.${p}`) }));
  return (
    <div className="field-row">
      <SelectField
        label={t('register.tyrePosition')}
        value={values.tyrePosition}
        onChange={set('tyrePosition')}
        options={[{ value: '', label: t('register.notSet') }, ...positions]}
      />
      <SelectField
        label={t('register.rotated')}
        value={values.rotated}
        onChange={set('rotated')}
        options={[
          { value: '', label: t('register.no') },
          { value: 'yes', label: t('register.yes') },
        ]}
      />
    </div>
  );
}

/** Size, DOT date code, pressures, position and rotation, shown only for tyres. */
export function TyreFields(props: FieldsProps & { pressureUnit: PressureUnit }) {
  const { t } = useTranslation();
  const { values, set } = props;
  return (
    <fieldset className="field-group">
      <legend>{t('register.tyreTitle')}</legend>
      <div className="field-row">
        <TextField
          label={t('register.tyreSize')}
          value={values.tyreSize}
          onChange={set('tyreSize')}
          placeholder="195/65 R15"
        />
        <TextField
          label={t('register.tyreDot')}
          hint={t('register.tyreDotHint')}
          value={values.tyreDot}
          onChange={set('tyreDot')}
          inputMode="numeric"
          maxLength={4}
        />
      </div>
      <TyrePressureFields {...props} />
      <TyreFitFields values={values} set={set} />
    </fieldset>
  );
}
