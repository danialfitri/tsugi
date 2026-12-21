import type { DistanceUnit, ServiceItem } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';
import { updateItemIntervals } from '../../db/repo.ts';
import { fromDisplayDistance, parseOptionalNumber, toDisplayDistance } from '../../lib/format.ts';
import { ErrorList, FormActions, TextField } from '../../ui/fields.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { useFormValues, useSubmit } from '../../ui/useForm.ts';

interface IntervalFormProps {
  item: ServiceItem;
  unit: DistanceUnit;
  onDone: () => void;
}

function useIntervalForm({ item, unit, onDone }: IntervalFormProps) {
  const form = useFormValues({
    distance: item.intervalKm === undefined ? '' : String(toDisplayDistance(item.intervalKm, unit)),
    months: item.intervalMonths === undefined ? '' : String(item.intervalMonths),
  });
  const submission = useSubmit(async () => {
    const distance = parseOptionalNumber(form.values.distance);
    await updateItemIntervals(item.id, {
      intervalKm: distance === undefined ? undefined : fromDisplayDistance(distance, unit),
      intervalMonths: parseOptionalNumber(form.values.months),
    });
    onDone();
  });
  return { ...form, ...submission };
}

/** Change how often an item is due, for example to match the owner's manual. */
export function IntervalForm(props: IntervalFormProps) {
  const { t } = useTranslation();
  const { item, unit, onDone } = props;
  const { values, set, errors, busy, submit } = useIntervalForm(props);
  return (
    <Sheet title={t('interval.title', { name: item.name })} onClose={onDone}>
      <form onSubmit={submit} noValidate>
        <p className="field-hint">{t('interval.hint')}</p>
        <div className="field-row">
          <TextField
            label={t('interval.distance', { unit })}
            value={values.distance}
            onChange={set('distance')}
            inputMode="decimal"
          />
          <TextField
            label={t('interval.months')}
            value={values.months}
            onChange={set('months')}
            inputMode="numeric"
          />
        </div>
        <ErrorList errors={errors} />
        <FormActions>
          <button type="submit" className="button primary" disabled={busy}>
            {t('common.save')}
          </button>
        </FormActions>
      </form>
    </Sheet>
  );
}
