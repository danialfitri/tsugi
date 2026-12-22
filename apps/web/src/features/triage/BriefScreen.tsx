import { lookupCode } from '@tsugi/dtc';
import type { Issue } from '@tsugi/schema';
import { type MechanicBrief, briefToText, buildMechanicBrief, triage } from '@tsugi/triage';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type VehicleData, scheduleFor } from '../../db/hooks.ts';
import { formatDate, formatDistance, todayIso } from '../../lib/format.ts';
import { href } from '../../lib/route.ts';
import { Icon } from '../../ui/Icon.tsx';
import { VehiclePage } from '../../ui/VehiclePage.tsx';
import { codeLevel, issueText, saveRedFlags } from './IssueTriage.tsx';
import { Notice } from '../../ui/fields.tsx';
import { RedFlagCheck } from './RedFlagCheck.tsx';
import { track } from '../../ui/WriteError.tsx';

function useBrief(data: VehicleData, issue: Issue, showPrivate: boolean): MechanicBrief {
  const { t } = useTranslation();
  const condition = (c: string) => t(`issues.conditionLabels.${c}`);
  return buildMechanicBrief({
    vehicle: data.vehicle,
    currentKm: scheduleFor(data).currentKm,
    issue,
    triage: triage({
      text: issueText(issue, condition),
      redFlags: issue.redFlags,
      codeLevel: codeLevel(issue.dtcCodes),
    }),
    items: data.items,
    records: data.records,
    registerEntries: data.registerEntries,
    showPrivate,
    today: todayIso(),
    format: {
      date: formatDate,
      distance: (km) => formatDistance(km, data.vehicle.odometerUnitPreference),
      condition,
      category: (c) => t(`register.categories.${c}`),
      code: (c) => lookupCode(c)?.entry?.title,
    },
  });
}

function Lines({ title, lines }: { title: string; lines: { label: string; value: string }[] }) {
  if (lines.length === 0) return null;
  return (
    <section className="brief-section">
      <h2>{title}</h2>
      <dl>
        {lines.map((l, i) => (
          <div key={`${l.label}-${i}`} className="brief-line">
            <dt>{l.label}</dt>
            <dd>{l.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="brief-section">
      <h2>{title}</h2>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function BriefPage({ brief }: { brief: MechanicBrief }) {
  const { t } = useTranslation();
  return (
    <article className="brief" aria-label={t('brief.title')}>
      <header>
        <p className="eyebrow">
          {t('brief.title')} · {brief.date}
        </p>
        <h2 className="brief-title">{brief.title}</h2>
        <p className="brief-urgency">{brief.urgency}</p>
        <p className="brief-safety">{brief.safetyCheck}</p>
      </header>
      <Lines title={t('brief.vehicle')} lines={brief.vehicle} />
      <Lines title={t('brief.symptoms')} lines={brief.symptoms} />
      <Lines title={t('brief.timeline')} lines={brief.timeline} />
      <Lines title={t('brief.codes')} lines={brief.codes} />
      <Lines title={t('brief.history')} lines={brief.history} />
      <Lines title={t('brief.fluids')} lines={brief.fluids} />
      <List title={t('brief.possibilities')} items={brief.possibilities} />
      <List title={t('brief.questions')} items={brief.questions} />
      <p className="brief-disclaimer">{brief.disclaimer}</p>
    </article>
  );
}

function useCopy(brief: MechanicBrief) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState('');
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(briefToText(brief));
      setCopied(t('brief.copied'));
    } catch {
      setCopied(t('brief.copyFailed'));
    }
  };
  return { copied, onCopy };
}

function BriefTools({
  brief,
  showPrivate,
  setShowPrivate,
}: {
  brief: MechanicBrief;
  showPrivate: boolean;
  setShowPrivate: (v: boolean) => void;
}) {
  const { t } = useTranslation();
  const { copied, onCopy } = useCopy(brief);
  return (
    <div className="no-print">
      <label className="checkbox">
        <input
          type="checkbox"
          checked={showPrivate}
          onChange={(e) => setShowPrivate(e.target.checked)}
        />
        {t('brief.showPrivate')}
      </label>
      <div className="tool-row">
        <button type="button" className="button primary" onClick={() => window.print()}>
          <Icon name="print" /> {t('brief.print')}
        </button>
        <button type="button" className="button" onClick={() => void onCopy()}>
          <Icon name="copy" /> {t('brief.copy')}
        </button>
      </div>
      <p role="status" className="success">
        {copied}
      </p>
    </div>
  );
}

/** Until the safety check is answered, the brief (and its urgency line) stays hidden. */
function BriefView({ data, issue }: { data: VehicleData; issue: Issue }) {
  const { t } = useTranslation();
  if (!issue.redFlags) {
    return (
      <>
        <RedFlagCheck value={undefined} onChange={(a) => void track(saveRedFlags(issue, a))} />
        <Notice tone="info">{t('redFlags.required')}</Notice>
      </>
    );
  }
  return <AnsweredBrief data={data} issue={issue} />;
}

function AnsweredBrief({ data, issue }: { data: VehicleData; issue: Issue }) {
  const [showPrivate, setShowPrivate] = useState(false);
  const brief = useBrief(data, issue, showPrivate);
  return (
    <>
      <BriefTools brief={brief} showPrivate={showPrivate} setShowPrivate={setShowPrivate} />
      <BriefPage brief={brief} />
    </>
  );
}

/** A one-page summary for a mechanic: print it, save it as PDF, or copy it as text. */
export function BriefScreen({ vehicleId, issueId }: { vehicleId: string; issueId: string }) {
  const { t } = useTranslation();
  const back = {
    href: href({ name: 'issue', vehicleId, issueId }),
    label: t('issues.detailTitle'),
  };
  return (
    <VehiclePage vehicleId={vehicleId} title={t('brief.title')} backTo={back}>
      {(data) => {
        const issue = data.issues.find((i) => i.id === issueId);
        return issue ? (
          <BriefView data={data} issue={issue} />
        ) : (
          <p className="empty-note">{t('issues.notFound')}</p>
        );
      }}
    </VehiclePage>
  );
}
