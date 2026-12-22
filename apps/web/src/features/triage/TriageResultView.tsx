import { type Answer, NO_DIY_NOTE, type TriageResult } from '@tsugi/triage';
import { useTranslation } from 'react-i18next';
import { Notice, Segmented } from '../../ui/fields.tsx';
import { EscalationNote } from './RedFlagCheck.tsx';

const TONE = { stop: 'danger', soon: 'caution', monitor: 'info' } as const;

function FollowUps({
  result,
  answers,
  onAnswer,
}: {
  result: TriageResult;
  answers: Record<string, Answer>;
  onAnswer: (id: string, answer: Answer) => void;
}) {
  const { t } = useTranslation();
  if (result.followUps.length === 0) return null;
  return (
    <section className="card" aria-labelledby="followups">
      <h2 id="followups">{t('triage.followUps')}</h2>
      {result.followUps.map((f) => (
        <Segmented<Answer>
          key={f.id}
          label={f.question}
          value={answers[f.id] ?? ('' as Answer)}
          onChange={(a) => onAnswer(f.id, a)}
          options={[
            { value: 'yes', label: t('triage.yes') },
            { value: 'no', label: t('triage.no') },
            { value: 'unsure', label: t('triage.unsure') },
          ]}
        />
      ))}
    </section>
  );
}

function Details({ result }: { result: TriageResult }) {
  const { t } = useTranslation();
  return (
    <>
      {result.matched.length > 0 && (
        <ul className="card advice-list" aria-label={t('triage.advice')}>
          {result.matched.map((m) => (
            <li key={m.id}>
              <strong>{m.title}.</strong> {m.advice}
            </li>
          ))}
        </ul>
      )}
      {result.professionalAreas.length > 0 && <Notice tone="caution">{NO_DIY_NOTE}</Notice>}
      {result.possibilities.length > 0 && (
        <section className="card" aria-labelledby="possibilities">
          <h2 id="possibilities">{t('triage.possibilities')}</h2>
          <p className="field-hint">{t('triage.possibilitiesHint')}</p>
          <ul className="plain-list">
            {result.possibilities.map((p) => (
              <li key={p.text}>
                {p.text}{' '}
                <span className="confidence">({t(`triage.confidence.${p.confidence}`)})</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

interface TriageResultViewProps {
  result: TriageResult;
  answers: Record<string, Answer>;
  onAnswer: (id: string, answer: Answer) => void;
  /** Re-opens the safety check, for "it got worse". */
  onWorse: () => void;
}

/** The urgent message always comes first, then follow-up questions, advice and possibilities. */
export function TriageResultView({ result, answers, onAnswer, onWorse }: TriageResultViewProps) {
  const { t } = useTranslation();
  return (
    <div className="triage-result">
      <Notice tone={TONE[result.level]}>
        <span className="triage-level">{t(`triage.levels.${result.level}`)}</span>
        {result.headline}
      </Notice>
      <FollowUps result={result} answers={answers} onAnswer={onAnswer} />
      <Details result={result} />
      {result.level !== 'stop' && <EscalationNote onWorse={onWorse} />}
      <p className="section-hint">{t('redFlags.textBackup')}</p>
      <p className="section-hint">{t('triage.disclaimer')}</p>
    </div>
  );
}
