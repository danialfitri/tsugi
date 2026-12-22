import type { Issue } from '@tsugi/schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate } from '../../lib/format.ts';
import { href } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { VehiclePage } from '../../ui/VehiclePage.tsx';
import { IssueForm } from './IssueForm.tsx';

const ORDER = { open: 0, monitoring: 1, resolved: 2 } as const;

function IssueLink({ issue }: { issue: Issue }) {
  const { t } = useTranslation();
  return (
    <li>
      <a
        className="row-link"
        href={href({ name: 'issue', vehicleId: issue.vehicleId, issueId: issue.id })}
      >
        <span>
          <span className="history-name">{issue.title}</span>
          <span className="history-meta">{formatDate(issue.createdAt.slice(0, 10))}</span>
        </span>
        <span className={`badge status-${issue.status}`}>{t(`issues.status.${issue.status}`)}</span>
        <Icon name="chevron" size={18} />
      </a>
    </li>
  );
}

/** Every problem recorded for a vehicle, open ones first. */
export function IssuesScreen({ vehicleId }: { vehicleId: string }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  return (
    <VehiclePage vehicleId={vehicleId} title={t('issues.title')}>
      {(data) => {
        const issues = [...data.issues].sort(
          (a, b) => ORDER[a.status] - ORDER[b.status] || b.createdAt.localeCompare(a.createdAt),
        );
        return (
          <>
            <p className="section-hint">{t('issues.intro')}</p>
            <button type="button" className="button primary wide" onClick={() => setAdding(true)}>
              <Icon name="plus" /> {t('issues.new')}
            </button>
            {issues.length === 0 ? (
              <p className="empty-note">{t('issues.empty')}</p>
            ) : (
              <ul className="card link-list">
                {issues.map((i) => (
                  <IssueLink key={i.id} issue={i} />
                ))}
              </ul>
            )}
            {adding && <IssueForm vehicleId={vehicleId} onDone={() => setAdding(false)} />}
          </>
        );
      }}
    </VehiclePage>
  );
}
