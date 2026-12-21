import type { DueStatus } from '@tsugi/scheduler';
import { useTranslation } from 'react-i18next';

const SIZE = 56;
const STROKE = 6;
const CENTRE = SIZE / 2;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function RingText({ percent, status }: { percent: number; status: DueStatus }) {
  if (status === 'overdue') {
    return (
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        className="due-ring-text is-alert"
      >
        !
      </text>
    );
  }
  return (
    <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="due-ring-text">
      {Math.min(percent, 100)}
      <tspan className="due-ring-unit">%</tspan>
    </text>
  );
}

/** A gauge-style ring showing how much of the service interval has been used. */
export function DueRing({ progress, status }: { progress: number; status: DueStatus }) {
  const { t } = useTranslation();
  const clamped = Math.min(Math.max(progress, 0), 1);
  const percent = Math.round(Math.max(progress, 0) * 100);
  const circle = { cx: CENTRE, cy: CENTRE, r: RADIUS, strokeWidth: STROKE };
  return (
    <svg
      className={`due-ring is-${status}`}
      width={SIZE}
      height={SIZE}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={t('due.ringLabel', { percent })}
    >
      <circle className="due-ring-track" {...circle} />
      <circle
        className="due-ring-value"
        {...circle}
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={CIRCUMFERENCE * (1 - clamped)}
        transform={`rotate(-90 ${CENTRE} ${CENTRE})`}
      />
      <RingText percent={percent} status={status} />
    </svg>
  );
}
