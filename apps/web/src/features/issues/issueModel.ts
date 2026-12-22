import type { Issue, IssueCondition, LocalFileRef, RedFlagAnswer } from '@tsugi/schema';
import { newId } from '../../lib/format.ts';

export const CONDITIONS: IssueCondition[] = [
  'cold-start',
  'warm-engine',
  'idle',
  'accelerating',
  'braking',
  'turning',
  'low-speed',
  'highway',
  'bumps',
  'rain',
  'after-refuelling',
  'all-the-time',
];

export interface IssueValues {
  title: string;
  symptoms: string;
  startedOn: string;
  tried: string;
  notes: string;
  dtc: string;
  conditions: IssueCondition[];
  photos: LocalFileRef[];
  redFlags: RedFlagAnswer | undefined;
}

const EMPTY: IssueValues = {
  title: '',
  symptoms: '',
  startedOn: '',
  tried: '',
  notes: '',
  dtc: '',
  conditions: [],
  photos: [],
  redFlags: undefined,
};

export function initialIssueValues(issue?: Issue): IssueValues {
  if (!issue) return EMPTY;
  const { title, symptoms, startedOn = '', tried, notes, conditions, photos } = issue;
  return {
    title,
    symptoms,
    startedOn,
    tried,
    notes,
    dtc: issue.dtcCodes.join(', '),
    conditions,
    photos,
    redFlags: issue.redFlags,
  };
}

/** Splits "P0301, p0420 c1234" into separate codes. Validation happens in the schema. */
export function splitCodes(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .map((c) => c.trim())
    .filter(Boolean);
}

export function issueInput(
  values: IssueValues,
  vehicleId: string,
  existing: Issue | undefined,
  now: Date,
) {
  return {
    ...existing,
    id: existing?.id ?? newId(),
    vehicleId,
    title: values.title,
    symptoms: values.symptoms,
    ...(values.startedOn ? { startedOn: values.startedOn } : { startedOn: undefined }),
    tried: values.tried,
    notes: values.notes,
    dtcCodes: splitCodes(values.dtc),
    conditions: values.conditions,
    photos: values.photos,
    redFlags: values.redFlags,
    createdAt: existing?.createdAt ?? now.toISOString(),
  };
}
