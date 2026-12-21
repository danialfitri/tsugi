import { useTranslation } from 'react-i18next';
import type { VehicleData } from '../../db/hooks.ts';
import { formatDate, formatDistance, formatMoney } from '../../lib/format.ts';

/** Past services, newest first. */
export function History({ data }: { data: VehicleData }) {
  const { t } = useTranslation();
  const names = new Map(data.items.map((item) => [item.id, item.name]));
  const records = [...data.records].sort(
    (a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm,
  );
  const unit = data.vehicle.odometerUnitPreference;
  return (
    <section aria-labelledby="history-heading">
      <h2 id="history-heading" className="section-title">
        {t('history.title')}
      </h2>
      {records.length === 0 ? (
        <p className="section-hint">{t('history.empty')}</p>
      ) : (
        <ul className="card history-list">
          {records.map((record) => (
            <li key={record.id}>
              <div>
                <p className="history-name">
                  {names.get(record.itemId) ?? t('history.unknownItem')}
                </p>
                <p className="history-meta">
                  {formatDate(record.date)} · {formatDistance(record.odometerKm, unit)}
                  {record.performedBy && ` · ${record.performedBy}`}
                </p>
                {record.notes && <p className="history-notes">{record.notes}</p>}
              </div>
              {record.cost !== undefined && record.currency && (
                <span className="history-cost">{formatMoney(record.cost, record.currency)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
