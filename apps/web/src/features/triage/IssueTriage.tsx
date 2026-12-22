import { lookupCode } from '@tsugi/dtc';
import type { Issue } from '@tsugi/schema';
import { type Answer, triage } from '@tsugi/triage';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Notice } from '../../ui/fields.tsx';
import { TriageResultView } from './TriageResultView.tsx';

/** The words triage reads for an issue: title, symptoms and when it happens. */
export function issueText(issue: Issue, condition: (key: string) => string): string {
  return [issue.title, issue.symptoms, ...issue.conditions.map(condition)].join('. ');
}

/** Triage for a saved issue, shown above everything else on the issue page. */
export function IssueTriage({ issue }: { issue: Issue }) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const text = issueText(issue, (c) => t(`issues.conditionLabels.${c}`));
  const result = triage({ text, answers });
  const serious = issue.dtcCodes.filter((c) => lookupCode(c)?.entry?.seriousness === 'stop');
  return (
    <section aria-label={t('triage.title')}>
      {serious.length > 0 && (
        <Notice tone="danger">{t('triage.seriousCode', { codes: serious.join(', ') })}</Notice>
      )}
      <TriageResultView
        result={result}
        answers={answers}
        onAnswer={(id, a) => setAnswers((prev) => ({ ...prev, [id]: a }))}
      />
    </section>
  );
}
