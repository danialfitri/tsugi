import type { Issue } from '@tsugi/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { saveIssue } from '../../db/records.ts';
import { navigate } from '../../lib/route.ts';
import { PhotoPicker } from '../../ui/Photos.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import {
  CheckboxGroup,
  ErrorList,
  FormActions,
  TextAreaField,
  TextField,
} from '../../ui/fields.tsx';
import { useSubmit } from '../../ui/useForm.ts';
import { RedFlagCheck } from '../triage/RedFlagCheck.tsx';
import { CONDITIONS, type IssueValues, initialIssueValues, issueInput } from './issueModel.ts';

interface IssueFormProps {
  vehicleId: string;
  issue?: Issue;
  onDone: () => void;
}

type Setter = <K extends keyof IssueValues>(field: K) => (value: IssueValues[K]) => void;

function IssueFields({
  vehicleId,
  values,
  set,
}: {
  vehicleId: string;
  values: IssueValues;
  set: Setter;
}) {
  return (
    <>
      <RedFlagCheck value={values.redFlags} onChange={set('redFlags')} />
      <IssueWhatFields values={values} set={set} />
      <IssueMoreFields values={values} set={set} />
      <PhotoPicker vehicleId={vehicleId} photos={values.photos} onChange={set('photos')} />
    </>
  );
}

function IssueWhatFields({ values, set }: { values: IssueValues; set: Setter }) {
  const { t } = useTranslation();
  return (
    <>
      <TextField
        label={t('issues.titleLabel')}
        value={values.title}
        onChange={set('title')}
        maxLength={120}
      />
      <TextAreaField
        label={t('issues.symptoms')}
        hint={t('issues.symptomsHint')}
        value={values.symptoms}
        onChange={set('symptoms')}
        rows={4}
      />
      <CheckboxGroup
        label={t('issues.conditions')}
        values={values.conditions}
        onChange={set('conditions')}
        options={CONDITIONS.map((c) => ({ value: c, label: t(`issues.conditionLabels.${c}`) }))}
      />
    </>
  );
}

function IssueMoreFields({ values, set }: { values: IssueValues; set: Setter }) {
  const { t } = useTranslation();
  return (
    <>
      <div className="field-row">
        <TextField
          label={t('issues.startedOn')}
          type="date"
          value={values.startedOn}
          onChange={set('startedOn')}
        />
        <TextField
          label={t('issues.dtc')}
          hint={t('issues.dtcHint')}
          value={values.dtc}
          onChange={set('dtc')}
        />
      </div>
      <TextAreaField label={t('issues.tried')} value={values.tried} onChange={set('tried')} />
      <TextAreaField label={t('service.notes')} value={values.notes} onChange={set('notes')} />
    </>
  );
}

/** Describe a problem: what happens, when, since when, and what has been tried. */
export function IssueForm({ vehicleId, issue, onDone }: IssueFormProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState<IssueValues>(() => initialIssueValues(issue));
  const set: Setter = (field) => (value) => setValues((v) => ({ ...v, [field]: value }));
  const { errors, busy, submit } = useSubmit(async () => {
    if (!values.redFlags) throw new Error(t('redFlags.required'));
    const saved = await saveIssue(issueInput(values, vehicleId, issue, new Date()));
    onDone();
    if (!issue) navigate({ name: 'issue', vehicleId, issueId: saved.id });
  });
  return (
    <Sheet title={issue ? t('issues.editTitle') : t('issues.newTitle')} onClose={onDone}>
      <form onSubmit={submit} noValidate>
        <IssueFields vehicleId={vehicleId} values={values} set={set} />
        <ErrorList errors={errors} />
        <FormActions>
          <button type="submit" className="button primary" disabled={busy}>
            {t('issues.save')}
          </button>
        </FormActions>
      </form>
    </Sheet>
  );
}
