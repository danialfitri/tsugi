import { formatDisplayDate } from './dates.ts';
import { kmToMiles } from './units.ts';

export type DisplayDistanceUnit = 'km' | 'mi';

export interface ExplainInput {
  remainingKm?: number;
  remainingDays?: number;
  dueAtDate?: string;
  unit: DisplayDistanceUnit;
}

function formatDistance(km: number, unit: DisplayDistanceUnit): string {
  const value = Math.round(unit === 'mi' ? kmToMiles(km) : km);
  return `${value.toLocaleString('en-US')} ${unit}`;
}

function overdueParts({ remainingKm, remainingDays, dueAtDate, unit }: ExplainInput): string[] {
  const parts: string[] = [];
  if (remainingKm !== undefined && remainingKm < 0) {
    parts.push(`by ${formatDistance(-remainingKm, unit)}`);
  }
  if (remainingDays !== undefined && remainingDays < 0 && dueAtDate !== undefined) {
    parts.push(`since ${formatDisplayDate(dueAtDate)}`);
  }
  return parts;
}

function upcomingParts({ remainingKm, dueAtDate, unit }: ExplainInput): string[] {
  const parts: string[] = [];
  if (remainingKm !== undefined) parts.push(`in ${formatDistance(remainingKm, unit)}`);
  if (dueAtDate !== undefined) parts.push(`by ${formatDisplayDate(dueAtDate)}`);
  return parts;
}

/**
 * Plain-language summary, for example
 * "Due in 1,200 km or by 12 Mar 2027, whichever comes first" or "Overdue by 300 km".
 */
export function explain(input: ExplainInput): string {
  const overdue = overdueParts(input);
  if (overdue.length > 0) return `Overdue ${overdue.join(' and ')}`;
  if (input.remainingKm === 0 || input.remainingDays === 0) return 'Due now';
  const upcoming = upcomingParts(input);
  if (upcoming.length === 2) return `Due ${upcoming.join(' or ')}, whichever comes first`;
  return `Due ${upcoming.join('')}`;
}
