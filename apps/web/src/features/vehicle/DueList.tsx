import type { ScheduleEntry } from '@tsugi/scheduler';
import type { ServiceItem } from '@tsugi/schema';
import { useTranslation } from 'react-i18next';
import { setItemApplicable } from '../../db/repo.ts';
import { DueRing } from '../../ui/DueRing.tsx';
import { track } from '../../ui/WriteError.tsx';

interface DueRowProps {
  entry: ScheduleEntry;
  item: ServiceItem;
  onLog: (itemId: string) => void;
  onEditInterval: (item: ServiceItem) => void;
}

function DueRow({ entry, item, onLog, onEditInterval }: DueRowProps) {
  const { t } = useTranslation();
  return (
    <li className={`due-row is-${entry.status}`}>
      <DueRing progress={entry.progress} status={entry.status} />
      <div className="due-row-body">
        <div className="due-row-title">
          <h3>{item.name}</h3>
          <span className={`status-pill is-${entry.status}`}>{t(`status.${entry.status}`)}</span>
        </div>
        <p className="due-row-explanation">{entry.explanation}</p>
        {item.safetyLevel === 'professional-recommended' && (
          <p className="due-row-note">{t('due.professional')}</p>
        )}
      </div>
      <div className="due-row-actions">
        <button type="button" className="button small" onClick={() => onLog(item.id)}>
          {t('due.logThis')}
        </button>
        <button type="button" className="button small ghost" onClick={() => onEditInterval(item)}>
          {t('due.editInterval')}
        </button>
        <button
          type="button"
          className="button small ghost"
          onClick={() => void track(setItemApplicable(item.id, false))}
        >
          {t('due.notApplicable')}
        </button>
      </div>
    </li>
  );
}

interface DueListProps {
  entries: ScheduleEntry[];
  items: ServiceItem[];
  onLog: (itemId: string) => void;
  onEditInterval: (item: ServiceItem) => void;
}

/** "What's due next": every applicable item, most urgent first. */
export function DueList({ entries, items, onLog, onEditInterval }: DueListProps) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return (
    <ul className="due-list">
      {entries.map((entry) => {
        const item = byId.get(entry.itemId);
        return item ? (
          <DueRow
            key={entry.itemId}
            entry={entry}
            item={item}
            onLog={onLog}
            onEditInterval={onEditInterval}
          />
        ) : null;
      })}
    </ul>
  );
}

/** Items the user marked as not applicable, with a way to bring them back. */
export function NotApplicableList({ items }: { items: ServiceItem[] }) {
  const { t } = useTranslation();
  const hidden = items.filter((item) => !item.applicable);
  if (hidden.length === 0) return null;
  return (
    <details className="card not-applicable">
      <summary>{t('due.hiddenTitle', { count: hidden.length })}</summary>
      <ul>
        {hidden.map((item) => (
          <li key={item.id}>
            <span>{item.name}</span>
            <button
              type="button"
              className="button small ghost"
              onClick={() => void track(setItemApplicable(item.id, true))}
            >
              {t('due.restore')}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
