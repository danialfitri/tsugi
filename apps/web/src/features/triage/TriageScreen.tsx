import type { RedFlagAnswer } from '@tsugi/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { href } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { TextAreaField } from '../../ui/fields.tsx';
import { RedFlagCheck, focusRedFlagCheck } from './RedFlagCheck.tsx';
import { useTriageView } from './useTriageView.tsx';

function BackToLearn() {
  const { t } = useTranslation();
  return (
    <a className="back-link" href={href({ name: 'learn' })}>
      <Icon name="back" size={20} /> {t('learn.title')}
    </a>
  );
}

/** Safety check first, then an optional description; the result appears once the check is answered. */
export function TriageScreen() {
  const { t } = useTranslation();
  const [redFlags, setRedFlags] = useState<RedFlagAnswer>();
  const [text, setText] = useState('');
  const { before, after } = useTriageView(text, redFlags, () => {
    setRedFlags(undefined);
    focusRedFlagCheck();
  });
  return (
    <main className="screen">
      <header className="screen-header">
        <BackToLearn />
        <h1>{t('triage.title')}</h1>
      </header>
      <p className="section-hint">{t('triage.intro')}</p>
      {before}
      <RedFlagCheck value={redFlags} onChange={setRedFlags} />
      <div className="card">
        <TextAreaField
          label={t('triage.input')}
          hint={t('triage.inputHint')}
          value={text}
          onChange={setText}
          rows={3}
        />
      </div>
      {after}
    </main>
  );
}
