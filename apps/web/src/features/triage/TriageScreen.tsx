import { type Answer, triage } from '@tsugi/triage';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { href } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { TextAreaField } from '../../ui/fields.tsx';
import { TriageResultView } from './TriageResultView.tsx';

function BackToLearn() {
  const { t } = useTranslation();
  return (
    <a className="back-link" href={href({ name: 'learn' })}>
      <Icon name="back" size={20} /> {t('learn.title')}
    </a>
  );
}

/** Describe a symptom in your own words and see how urgent it may be. */
export function TriageScreen() {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const onSubmit = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setSubmitted(text);
    setAnswers({});
  };
  const result = submitted.trim() ? triage({ text: submitted, answers }) : null;
  return (
    <main className="screen">
      <header className="screen-header">
        <BackToLearn />
        <h1>{t('triage.title')}</h1>
      </header>
      <p className="section-hint">{t('triage.intro')}</p>
      <form className="card" onSubmit={onSubmit}>
        <TextAreaField
          label={t('triage.input')}
          hint={t('triage.inputHint')}
          value={text}
          onChange={setText}
          rows={4}
        />
        <button type="submit" className="button primary" disabled={!text.trim()}>
          {t('triage.check')}
        </button>
      </form>
      {result && (
        <TriageResultView
          result={result}
          answers={answers}
          onAnswer={(id, a) => setAnswers((prev) => ({ ...prev, [id]: a }))}
        />
      )}
    </main>
  );
}
