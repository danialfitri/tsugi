import type { RedFlagAnswer } from '@tsugi/schema';
import { type Answer, type TriageLevel, type TriageResult, triage } from '@tsugi/triage';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Notice } from '../../ui/fields.tsx';
import { TriageResultView } from './TriageResultView.tsx';

/**
 * The one path every screen uses: no result until the safety check is answered, and the result
 * view (or a prompt to answer the check). A "stop now" result goes above the check, so the
 * urgent message comes first.
 */
export function useTriageView(
  text: string,
  redFlags: RedFlagAnswer | undefined,
  onWorse: () => void,
  codeLevel?: TriageLevel,
): { result: TriageResult | null; before: ReactNode; after: ReactNode } {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const result = redFlags ? triage({ text, answers, redFlags, codeLevel }) : null;
  const view = result ? (
    <TriageResultView
      result={result}
      answers={answers}
      onAnswer={(id, a) => setAnswers((prev) => ({ ...prev, [id]: a }))}
      onWorse={onWorse}
    />
  ) : (
    <Notice tone="info">{t('redFlags.required')}</Notice>
  );
  const stop = result?.level === 'stop';
  return { result, before: stop ? view : null, after: stop ? null : view };
}
