import { lookupCode } from '@tsugi/dtc';
import type { Issue, RedFlagAnswer } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { saveIssue } from '../../db/records.ts';
import { Notice } from '../../ui/fields.tsx';
import { RedFlagCheck, RedFlagSummary, focusRedFlagCheck } from './RedFlagCheck.tsx';
import { useTriageView } from './useTriageView.tsx';

/** The words triage reads for an issue: title, symptoms and when it happens. */
export function issueText(issue: Issue, condition: (key: string) => string): string {
  return [issue.title, issue.symptoms, ...issue.conditions.map(condition)].join('. ');
}

/** Saves the safety-check answer on the issue. No answer removes it. */
export function saveRedFlags(issue: Issue, answer: RedFlagAnswer | undefined) {
  const { redFlags: _old, ...rest } = issue;
  return saveIssue(answer ? { ...rest, redFlags: answer } : rest);
}

/**
 * Triage for a saved issue, above everything else on the issue page. The safety check is always
 * shown first; until it is answered (older issues, or issues opened from a weekly check), the
 * result stays hidden.
 */
export function IssueTriage({ issue }: { issue: Issue }) {
  const { t } = useTranslation();
  const text = issueText(issue, (c) => t(`issues.conditionLabels.${c}`));
  const serious = issue.dtcCodes.filter((c) => lookupCode(c)?.entry?.seriousness === 'stop');
  const [editing, setEditing] = useState(false);
  const { before, after } = useTriageView(text, issue.redFlags, () => {
    void saveRedFlags(issue, undefined);
    setEditing(true);
    setTimeout(focusRedFlagCheck);
  });
  const onAnswer = (answer: RedFlagAnswer | undefined) => {
    void saveRedFlags(issue, answer);
    // Ticking a danger sign keeps the list open so more can be ticked.
    if (answer?.kind !== 'flags') setEditing(false);
  };
  return (
    <section aria-label={t('triage.title')}>
      {serious.length > 0 && (
        <Notice tone="danger">{t('triage.seriousCode', { codes: serious.join(', ') })}</Notice>
      )}
      {before}
      {issue.redFlags && !editing ? (
        <RedFlagSummary value={issue.redFlags} onChange={() => setEditing(true)} />
      ) : (
        <RedFlagCheck value={issue.redFlags} onChange={onAnswer} />
      )}
      {after}
    </section>
  );
}
