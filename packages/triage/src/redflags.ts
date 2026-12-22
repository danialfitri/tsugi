import type { RedFlagAnswer, RedFlagId } from '@tsugi/schema';

export interface RedFlag {
  id: RedFlagId;
  label: string;
}

/** Plain-language labels, in the order they are shown. */
export const RED_FLAGS: readonly RedFlag[] = [
  { id: 'brakes', label: 'Brakes weak, soft or not stopping the car' },
  { id: 'steering', label: 'Steering heavy, loose or not responding' },
  { id: 'smoke-fire', label: 'Smoke, flames or a burning smell' },
  { id: 'fuel', label: 'Fuel smell or fuel leaking' },
  { id: 'overheating', label: 'Temperature in the red, or steam' },
  {
    id: 'red-light',
    label: 'Red oil-pressure or red brake warning light, or any high-voltage warning',
  },
  { id: 'power-loss', label: 'Engine cut out or lost power while driving' },
  { id: 'wheel-tyre', label: 'Wheel or tyre loose, bulging or damaged' },
];

export const RED_FLAG_ADVICE =
  'You reported a danger sign. Stop as soon as it is safe, switch off, and get professional help. Do not drive on.';

/** Shown under every result below "stop now", so no result reads as "safe to drive". */
export const ESCALATION_NOTE =
  'This is not a safety check of your vehicle. Stop and get help straight away if any of these happen:';

export type RedFlagStatus = 'flagged' | 'none' | 'unsure' | 'unanswered';

export function redFlagStatus(answer: RedFlagAnswer | undefined): RedFlagStatus {
  if (!answer) return 'unanswered';
  return answer.kind === 'flags' ? 'flagged' : answer.kind;
}

export function flaggedIds(answer: RedFlagAnswer | undefined): RedFlagId[] {
  return answer?.kind === 'flags' ? answer.flags : [];
}

export function redFlagLabel(id: RedFlagId): string {
  return RED_FLAGS.find((f) => f.id === id)?.label ?? id;
}
