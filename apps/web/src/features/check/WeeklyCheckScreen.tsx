import {
  type RedFlagAnswer,
  WEEKLY_CHECK_ITEMS,
  type WeeklyCheck,
  type WeeklyCheckItem,
  flaggedItems,
} from '@tsugi/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { VehicleData } from '../../db/hooks.ts';
import { addWeeklyCheck, openIssueFromCheck } from '../../db/records.ts';
import { formatDate, todayIso } from '../../lib/format.ts';
import { navigate } from '../../lib/route.ts';
import { VehiclePage } from '../../ui/VehiclePage.tsx';
import { ErrorList, Notice, Segmented, TextAreaField } from '../../ui/fields.tsx';
import { useSubmit } from '../../ui/useForm.ts';
import { RedFlagCheck, focusRedFlagCheck } from '../triage/RedFlagCheck.tsx';
import { useTriageView } from '../triage/useTriageView.tsx';
import { type CheckResults, allAnswered, checkInput, issueFromCheck } from './checkModel.ts';

function CheckRow({
  item,
  value,
  onChange,
}: {
  item: WeeklyCheckItem;
  value: CheckResults[WeeklyCheckItem];
  onChange: (v: 'ok' | 'attention' | 'skipped') => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="check-row">
      <Segmented
        label={t(`check.items.${item}`)}
        value={value ?? ('' as 'ok')}
        onChange={onChange}
        options={[
          { value: 'ok', label: t('check.ok') },
          { value: 'attention', label: t('check.attention') },
          { value: 'skipped', label: t('check.skipped') },
        ]}
      />
      <p className="field-hint">{t(`check.hints.${item}`)}</p>
    </div>
  );
}

function useOpenIssue(check: WeeklyCheck) {
  const { t } = useTranslation();
  return async (redFlags: RedFlagAnswer) => {
    const label = (item: WeeklyCheckItem) => t(`check.items.${item}`);
    const base = issueFromCheck(check, label, t('check.issueTitle'), new Date());
    const issue = await openIssueFromCheck(check.id, { ...base, redFlags });
    navigate({ name: 'issue', vehicleId: check.vehicleId, issueId: issue.id });
  };
}

/** Anything flagged goes through the same safety check and triage as a new issue. */
function FlaggedSummary({ check }: { check: WeeklyCheck }) {
  const { t } = useTranslation();
  const [redFlags, setRedFlags] = useState<RedFlagAnswer>();
  const openIssue = useOpenIssue(check);
  const opening = useSubmit(async () => {
    if (redFlags) await openIssue(redFlags);
  });
  const flagged = flaggedItems(check);
  const text = [...flagged.map((i) => t(`check.items.${i}`)), check.notes].join('. ');
  const { before, after } = useTriageView(text, redFlags, () => {
    setRedFlags(undefined);
    focusRedFlagCheck();
  });
  return (
    <div className="check-summary">
      {before}
      <Notice tone="caution">
        {t('check.flagged', { items: flagged.map((i) => t(`check.items.${i}`)).join(', ') })}
      </Notice>
      {flagged.includes('warning-lights') && (
        <Notice tone="danger">{t('check.warningLight')}</Notice>
      )}
      <RedFlagCheck value={redFlags} onChange={setRedFlags} />
      {after}
      {redFlags && (
        <button
          type="button"
          className="button primary wide"
          disabled={opening.busy}
          onClick={(e) => void opening.submit(e)}
        >
          {t('check.openIssue')}
        </button>
      )}
      <ErrorList errors={opening.errors} />
    </div>
  );
}

function CheckSummary({ check }: { check: WeeklyCheck }) {
  const { t } = useTranslation();
  if (flaggedItems(check).length === 0) return <Notice tone="info">{t('check.allOk')}</Notice>;
  return <FlaggedSummary check={check} />;
}

function CheckForm({ data, onSaved }: { data: VehicleData; onSaved: (c: WeeklyCheck) => void }) {
  const { t } = useTranslation();
  const [results, setResults] = useState<CheckResults>({});
  const [notes, setNotes] = useState('');
  const { errors, busy, submit } = useSubmit(async () => {
    if (!allAnswered(results)) throw new Error(t('check.answerAll'));
    onSaved(await addWeeklyCheck(checkInput(data.vehicle.id, todayIso(), results, notes)));
  });
  return (
    <form className="card" onSubmit={submit} noValidate>
      {WEEKLY_CHECK_ITEMS.map((item) => (
        <CheckRow
          key={item}
          item={item}
          value={results[item]}
          onChange={(v) => setResults((r) => ({ ...r, [item]: v }))}
        />
      ))}
      <TextAreaField label={t('service.notes')} value={notes} onChange={setNotes} />
      <ErrorList errors={errors} />
      <button type="submit" className="button primary wide" disabled={busy}>
        {t('check.save')}
      </button>
    </form>
  );
}

function PastChecks({ checks }: { checks: WeeklyCheck[] }) {
  const { t } = useTranslation();
  if (checks.length === 0) return null;
  const sorted = [...checks].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <section aria-labelledby="past-checks">
      <h2 id="past-checks" className="section-title">
        {t('check.past')}
      </h2>
      <ul className="card history-list">
        {sorted.map((c) => (
          <li key={c.id}>
            <p className="history-name">{formatDate(c.date)}</p>
            <span className="history-meta">
              {t('check.flaggedCount', { count: flaggedItems(c).length })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A two-minute walk-round: oil, coolant, tyres, lights, wipers and warning lights. */
export function WeeklyCheckScreen({ vehicleId }: { vehicleId: string }) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState<WeeklyCheck | null>(null);
  return (
    <VehiclePage vehicleId={vehicleId} title={t('check.title')}>
      {(data) => (
        <>
          <p className="section-hint">{t('check.intro')}</p>
          {saved ? <CheckSummary check={saved} /> : <CheckForm data={data} onSaved={setSaved} />}
          <PastChecks checks={data.weeklyChecks} />
        </>
      )}
    </VehiclePage>
  );
}
