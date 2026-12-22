import { type Explainer, explainers, findExplainer } from '@tsugi/knowledge';
import { useTranslation } from 'react-i18next';
import { href } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Notice } from '../../ui/fields.tsx';

function BackLink() {
  const { t } = useTranslation();
  return (
    <a className="back-link" href={href({ name: 'learn' })}>
      <Icon name="back" size={20} /> {t('learn.title')}
    </a>
  );
}

function UrgentAdvice({ entry }: { entry: Explainer }) {
  const { t } = useTranslation();
  return (
    <>
      {entry.action && (
        <Notice tone={entry.safety === 'urgent' ? 'danger' : 'caution'}>
          <strong>{t('learn.whatToDo')}</strong> {entry.action}
        </Notice>
      )}
      {entry.warning && <Notice tone="danger">{entry.warning}</Notice>}
      {entry.professional && <Notice tone="caution">{t('learn.professional')}</Notice>}
    </>
  );
}

function Body({ entry }: { entry: Explainer }) {
  const { t } = useTranslation();
  return (
    <dl className="card details">
      <div className="detail">
        <dt>{t('learn.whatItDoes')}</dt>
        <dd>{entry.summary}</dd>
      </div>
      <div className="detail">
        <dt>{t('learn.why')}</dt>
        <dd>{entry.why}</dd>
      </div>
      {entry.kind !== 'warning-light' && (
        <div className="detail">
          <dt>{t('learn.howOften')}</dt>
          <dd>{entry.howOften}</dd>
        </div>
      )}
      <div className="detail">
        <dt>{t('learn.signs')}</dt>
        <dd>
          <ul className="plain-list">
            {entry.signs.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </dd>
      </div>
      <div className="detail">
        <dt>{t('learn.ifIgnored')}</dt>
        <dd>{entry.ifIgnored}</dd>
      </div>
    </dl>
  );
}

/** One explainer. Urgent advice comes first. */
export function ExplainerScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const entry = findExplainer(id);
  if (!entry) {
    return (
      <main className="screen">
        <BackLink />
        <p className="empty-note">{t('learn.notFound')}</p>
      </main>
    );
  }
  return (
    <main className="screen">
      <header className="screen-header">
        <BackLink />
        <p className="eyebrow">
          {t(`learn.kinds.${entry.kind}`)} · {t(`learn.safety.${entry.safety}`)}
        </p>
        <h1>{entry.title}</h1>
      </header>
      <UrgentAdvice entry={entry} />
      <Body entry={entry} />
      <p className="section-hint">{explainers.manualReminder}</p>
    </main>
  );
}
