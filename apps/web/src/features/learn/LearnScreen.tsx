import { type Explainer, explainers, searchExplainers } from '@tsugi/knowledge';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { href } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { TextField } from '../../ui/fields.tsx';

const GROUPS = ['warning-light', 'fluid', 'part'] as const;

function ExplainerLink({ entry }: { entry: Explainer }) {
  return (
    <li>
      <a className="row-link" href={href({ name: 'explainer', id: entry.id })}>
        {entry.colour && <span className={`light-dot light-${entry.colour}`} aria-hidden="true" />}
        <span className="history-name">{entry.title}</span>
        <Icon name="chevron" size={18} />
      </a>
    </li>
  );
}

function ShortcutCards() {
  const { t } = useTranslation();
  return (
    <ul className="tool-grid">
      <li>
        <a className="tool-link" href={href({ name: 'triage' })}>
          <Icon name="alert" />
          <span className="tool-label">{t('learn.triage')}</span>
          <span className="tool-detail">{t('learn.triageHint')}</span>
        </a>
      </li>
      <li>
        <a className="tool-link" href={href({ name: 'dtc' })}>
          <Icon name="search" />
          <span className="tool-label">{t('learn.dtc')}</span>
          <span className="tool-detail">{t('learn.dtcHint')}</span>
        </a>
      </li>
    </ul>
  );
}

/** Plain-language explainers, the fault code lookup and the symptom checker. */
export function LearnScreen() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const results = searchExplainers(query);
  return (
    <main className="screen">
      <header className="screen-header">
        <p className="eyebrow">{t('app.name')}</p>
        <h1>{t('learn.title')}</h1>
      </header>
      <ShortcutCards />
      <TextField label={t('learn.search')} type="search" value={query} onChange={setQuery} />
      {results.length === 0 && <p className="empty-note">{t('learn.noResults')}</p>}
      {GROUPS.map((kind) => {
        const entries = results.filter((e) => e.kind === kind);
        if (entries.length === 0) return null;
        return (
          <section key={kind} aria-labelledby={`learn-${kind}`}>
            <h2 id={`learn-${kind}`} className="section-title">
              {t(`learn.groups.${kind}`)}
            </h2>
            <ul className="card link-list">
              {entries.map((e) => (
                <ExplainerLink key={e.id} entry={e} />
              ))}
            </ul>
          </section>
        );
      })}
      <p className="section-hint">{explainers.manualReminder}</p>
    </main>
  );
}
