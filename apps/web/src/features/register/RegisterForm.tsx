import { checkMixups } from '@tsugi/knowledge/mixups';
import {
  FLUID_CATEGORIES,
  type LocalFileRef,
  PART_CATEGORIES,
  type RegisterCategory,
  type Vehicle,
  defaultUnitFor,
} from '@tsugi/schema';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../../db/hooks.ts';
import { addRegisterEntry, previousSpecs } from '../../db/records.ts';
import { toDisplayDistance } from '../../lib/format.ts';
import { ErrorList, FormActions, Notice, SelectField } from '../../ui/fields.tsx';
import { PhotoPicker } from '../../ui/Photos.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { useFormValues, useSubmit } from '../../ui/useForm.ts';
import { ManualFields, ProductFields, TyreFields, WhenFields } from './RegisterFields.tsx';
import { type RegisterValues, initialRegisterValues, registerInput } from './registerModel.ts';

interface RegisterFormProps {
  vehicle: Vehicle;
  currentKm: number;
  category?: RegisterCategory;
  onDone: () => void;
}

function MixupNotices({ vehicleId, values }: { vehicleId: string; values: RegisterValues }) {
  const { t } = useTranslation();
  const category = values.category as RegisterCategory;
  const specs = useLiveQuery(() => previousSpecs(vehicleId, category), [vehicleId, category]);
  const warnings = checkMixups({ category, spec: values.spec, previousSpecs: specs ?? [] });
  return (
    <>
      {warnings.map((w) => (
        <Notice key={w.key} tone={w.severity}>
          {w.message}
        </Notice>
      ))}
      <Notice tone="info">{t('register.neverRecommends')}</Notice>
    </>
  );
}

function useRegisterForm({ vehicle, currentKm, category, onDone }: RegisterFormProps) {
  const settings = useSettings();
  const odometer = String(toDisplayDistance(currentKm, vehicle.odometerUnitPreference));
  const form = useFormValues<RegisterValues>(
    initialRegisterValues(category ?? 'engine-oil', odometer),
  );
  const [attachments, setAttachments] = useState<LocalFileRef[]>([]);
  const submission = useSubmit(async () => {
    const ctx = { vehicle, attachments, ...settings };
    await addRegisterEntry(registerInput(form.values, ctx));
    onDone();
  });
  return { ...form, ...submission, attachments, setAttachments, settings };
}

function CategorySelect({
  values,
  set,
}: Pick<ReturnType<typeof useRegisterForm>, 'values' | 'set'>) {
  const { t } = useTranslation();
  const options = [...FLUID_CATEGORIES, ...PART_CATEGORIES].map((c) => ({
    value: c,
    label: t(`register.categories.${c}`),
  }));
  const onChange = (value: string) => {
    set('category')(value);
    set('unit')(defaultUnitFor(value as RegisterCategory));
  };
  return (
    <SelectField
      label={t('register.category')}
      value={values.category}
      onChange={onChange}
      options={options}
    />
  );
}

/** Record a fluid or part: what went in, how much, when, by whom, and what the manual says. */
export function RegisterForm(props: RegisterFormProps) {
  const { t } = useTranslation();
  const form = useRegisterForm(props);
  const { values, set, settings } = form;
  return (
    <Sheet title={t('register.addTitle')} onClose={props.onDone}>
      <form onSubmit={form.submit} noValidate>
        <CategorySelect values={values} set={set} />
        <MixupNotices vehicleId={props.vehicle.id} values={values} />
        <ProductFields values={values} set={set} />
        <WhenFields
          values={values}
          set={set}
          unit={props.vehicle.odometerUnitPreference}
          currency={settings.currency}
        />
        {values.category === 'tyres' && (
          <TyreFields values={values} set={set} pressureUnit={settings.pressureUnit} />
        )}
        <ManualFields values={values} set={set} />
        <PhotoPicker
          vehicleId={props.vehicle.id}
          photos={form.attachments}
          onChange={form.setAttachments}
          label={t('photos.addReceipt')}
        />
        <ErrorList errors={form.errors} />
        <FormActions>
          <button type="submit" className="button primary" disabled={form.busy}>
            {t('register.save')}
          </button>
        </FormActions>
      </form>
    </Sheet>
  );
}
