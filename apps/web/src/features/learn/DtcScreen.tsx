import { type DtcLookup, lookupCode, searchCodes } from '@tsugi/dtc';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { href } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Notice, TextField } from '../../ui/fields.tsx';

function LookupResult({ result }: { result: DtcLookup }) {
  const { t } = useTranslation();
  const { anatomy, entry } = result;
  return (
    <section className="card" aria-live="polite" aria-labelledby="dtc-result">
      <h2 id="dtc-result" className="code-title">
        {anatomy.code}
        {entry && <span> · {entry.title}</span>}
      </h2>
      {entry?.seriousness === 'stop' && <Notice tone="danger">{t('dtc.stop')}</Notice>}
      {entry?.note && <Notice tone="caution">{entry.note}</Notice>}
      <dl className="details">
        <div className="detail">
          <dt>{t('dtc.letter', { letter: anatomy.code[0] })}</dt>
          <dd>{anatomy.systemLabel}</dd>
        </div>
        <div className="detail">
          <dt>{t('dtc.second', { digit: anatomy.code[1] })}</dt>
          <dd>{anatomy.scopeLabel}</dd>
        </div>
        {anatomy.area && (
          <div className="detail">
            <dt>{t('dtc.third', { digit: anatomy.code[2] })}</dt>
            <dd>{anatomy.area}</dd>
          </div>
        )}
        <div className="detail">
          <dt>{t('dtc.last', { digits: anatomy.fault })}</dt>
          <dd>{t('dtc.lastHint')}</dd>
        </div>
      </dl>
      <p className="field-hint">{result.note}</p>
    </section>
  );
}

function Matches({ query }: { query: string }) {
  const { t } = useTranslation();
  const matches = searchCodes(query, 20);
  if (matches.length === 0) return <p className="empty-note">{t('dtc.noMatch')}</p>;
  return (
    <ul className="card link-list">
      {matches.map((m) => (
        <li key={m.code}>
          <a className="row-link" href={href({ name: 'dtc', code: m.code })}>
            <span>
              <span className="history-name code-text">{m.code}</span>
              <span className="history-meta">{m.title}</span>
            </span>
            <Icon name="chevron" size={18} />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Explains a fault code's structure and, for common generic codes, what it usually means. */
export function DtcScreen({ code }: { code?: string | undefined }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState(code ?? '');
  const result = lookupCode(query);
  return (
    <main className="screen">
      <header className="screen-header">
        <a className="back-link" href={href({ name: 'learn' })}>
          <Icon name="back" size={20} /> {t('learn.title')}
        </a>
        <h1>{t('dtc.title')}</h1>
      </header>
      <p className="section-hint">{t('dtc.intro')}</p>
      <TextField
        label={t('dtc.input')}
        value={query}
        onChange={setQuery}
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="P0301"
      />
      {result ? <LookupResult result={result} /> : query.trim() && <Matches query={query} />}
    </main>
  );
}
