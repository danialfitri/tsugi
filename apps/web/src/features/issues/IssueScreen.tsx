import { type Issue, IssueStatus } from '@tsugi/schema';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addIssueNote, deleteIssue, setIssueStatus } from '../../db/records.ts';
import { formatDate, todayIso } from '../../lib/format.ts';
import { href, navigate } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { PhotoThumb } from '../../ui/Photos.tsx';
import { VehiclePage } from '../../ui/VehiclePage.tsx';
import { Segmented, TextField } from '../../ui/fields.tsx';
import { IssueTriage } from '../triage/IssueTriage.tsx';
import { IssueForm } from './IssueForm.tsx';
import { track } from '../../ui/WriteError.tsx';

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function IssueDetails({ issue }: { issue: Issue }) {
  const { t } = useTranslation();
  return (
    <dl className="card details">
      <Detail label={t('issues.symptoms')}>{issue.symptoms}</Detail>
      {issue.conditions.length > 0 && (
        <Detail label={t('issues.conditions')}>
          {issue.conditions.map((c) => t(`issues.conditionLabels.${c}`)).join(', ')}
        </Detail>
      )}
      {issue.startedOn && (
        <Detail label={t('issues.startedOn')}>{formatDate(issue.startedOn)}</Detail>
      )}
      {issue.dtcCodes.length > 0 && (
        <Detail label={t('issues.dtc')}>
          {issue.dtcCodes.map((code) => (
            <a key={code} className="code-link" href={href({ name: 'dtc', code })}>
              {code}
            </a>
          ))}
        </Detail>
      )}
      {issue.tried && <Detail label={t('issues.tried')}>{issue.tried}</Detail>}
      {issue.notes && <Detail label={t('service.notes')}>{issue.notes}</Detail>}
      {issue.photos.length > 0 && (
        <Detail label={t('photos.title')}>
          <span className="photo-row">
            {issue.photos.map((p) => (
              <PhotoThumb key={p.id} photo={p} />
            ))}
          </span>
        </Detail>
      )}
    </dl>
  );
}

function Timeline({ issue }: { issue: Issue }) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const onAdd = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!note.trim()) return;
    await track(addIssueNote(issue.id, todayIso(), note.trim()).then(() => setNote('')));
  };
  return (
    <section aria-labelledby="timeline-heading">
      <h2 id="timeline-heading" className="section-title">
        {t('issues.timeline')}
      </h2>
      {issue.timeline.length > 0 && (
        <ol className="card history-list">
          {issue.timeline.map((entry, i) => (
            <li key={i}>
              <p className="history-meta">{formatDate(entry.date)}</p>
              <p>{entry.note}</p>
            </li>
          ))}
        </ol>
      )}
      <form className="inline-form" onSubmit={(e) => void onAdd(e)}>
        <TextField label={t('issues.addNote')} value={note} onChange={setNote} />
        <button type="submit" className="button">
          {t('issues.addNoteButton')}
        </button>
      </form>
    </section>
  );
}

function IssueTools({ issue, onEdit }: { issue: Issue; onEdit: () => void }) {
  const { t } = useTranslation();
  const onDelete = async () => {
    if (!window.confirm(t('issues.deleteConfirm'))) return;
    await deleteIssue(issue.id);
    navigate({ name: 'issues', vehicleId: issue.vehicleId });
  };
  return (
    <div className="tool-row">
      <a
        className="button primary"
        href={href({ name: 'brief', vehicleId: issue.vehicleId, issueId: issue.id })}
      >
        <Icon name="print" /> {t('issues.brief')}
      </a>
      <button type="button" className="button" onClick={onEdit}>
        <Icon name="edit" /> {t('issues.edit')}
      </button>
      <button type="button" className="button danger" onClick={() => void track(onDelete())}>
        <Icon name="trash" /> {t('issues.delete')}
      </button>
    </div>
  );
}

interface IssueScreenProps {
  vehicleId: string;
  issueId: string;
}

/** One issue: urgent advice first, then details, status, timeline and the mechanic brief. */
export function IssueScreen({ vehicleId, issueId }: IssueScreenProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const back = { href: href({ name: 'issues', vehicleId }), label: t('issues.title') };
  return (
    <VehiclePage vehicleId={vehicleId} title={t('issues.detailTitle')} backTo={back}>
      {(data) => {
        const issue = data.issues.find((i) => i.id === issueId);
        if (!issue) return <p className="empty-note">{t('issues.notFound')}</p>;
        return (
          <>
            <IssueTriage issue={issue} />
            <h2 className="issue-title">{issue.title}</h2>
            <Segmented
              label={t('issues.statusLabel')}
              value={issue.status}
              onChange={(s) =>
                void track(
                  Promise.resolve().then(() => setIssueStatus(issue.id, IssueStatus.parse(s))),
                )
              }
              options={IssueStatus.options.map((s) => ({
                value: s,
                label: t(`issues.status.${s}`),
              }))}
            />
            <IssueDetails issue={issue} />
            <IssueTools issue={issue} onEdit={() => setEditing(true)} />
            <Timeline issue={issue} />
            {editing && (
              <IssueForm vehicleId={vehicleId} issue={issue} onDone={() => setEditing(false)} />
            )}
          </>
        );
      }}
    </VehiclePage>
  );
}
