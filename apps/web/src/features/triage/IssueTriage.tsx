import { lookupCode } from '@tsugi/dtc';
import type { Issue, RedFlagAnswer } from '@tsugi/schema';
import type { TriageLevel } from '@tsugi/triage';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { setIssueRedFlags } from '../../db/records.ts';
import { Notice } from '../../ui/fields.tsx';
import { RedFlagCheck, RedFlagSummary, focusRedFlagCheck } from './RedFlagCheck.tsx';
import { useTriageView } from './useTriageView.tsx';
import { track } from '../../ui/WriteError.tsx';

/** The words triage reads for an issue: title, symptoms and when it happens. */
export function issueText(issue: Issue, condition: (key: string) => string): string {
  return [issue.title, issue.symptoms, ...issue.conditions.map(condition)].join('. ');
}

const CODE_RANK = { monitor: 1, soon: 2, stop: 3 } as const;

/** The most serious level among an issue's known fault codes, so triage can be raised by it. */
export function codeLevel(codes: string[]): TriageLevel | undefined {
  let level: TriageLevel | undefined;
  for (const code of codes) {
    const s = lookupCode(code)?.entry?.seriousness;
    if (s && (!level || CODE_RANK[s] > CODE_RANK[level])) level = s;
  }
  return level;
}

/** Saves the safety-check answer on the issue. No answer removes it. */
export function saveRedFlags(issue: Issue, answer: RedFlagAnswer | undefined) {
  return setIssueRedFlags(issue.id, answer);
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
  // While the list is open, ticks build on this local answer rather than on the stored one,
  // which arrives a moment later; two quick ticks then both count.
  const [draft, setDraft] = useState<RedFlagAnswer | undefined>(issue.redFlags);
  const onWorse = () => {
    setDraft(undefined);
    void track(saveRedFlags(issue, undefined));
    setEditing(true);
    setTimeout(focusRedFlagCheck);
  };
  const { before, after } = useTriageView(text, issue.redFlags, onWorse, codeLevel(issue.dtcCodes));
  const onAnswer = (answer: RedFlagAnswer | undefined) => {
    setDraft(answer);
    void track(saveRedFlags(issue, answer));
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
        <RedFlagSummary
          value={issue.redFlags}
          onChange={() => {
            setDraft(issue.redFlags);
            setEditing(true);
          }}
        />
      ) : (
        <RedFlagCheck value={editing ? draft : issue.redFlags} onChange={onAnswer} />
      )}
      {after}
    </section>
  );
}
