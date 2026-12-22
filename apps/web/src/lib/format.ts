import { formatDisplayDate, kmToMiles, milesToKm } from '@tsugi/scheduler';
import type { DistanceUnit } from '@tsugi/schema';

/** Today's date on this device as `YYYY-MM-DD`. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function newId(): string {
  return crypto.randomUUID();
}

/** Kilometres to the number shown in the chosen unit, rounded to whole units. */
export function toDisplayDistance(km: number, unit: DistanceUnit): number {
  return Math.round(unit === 'mi' ? kmToMiles(km) : km);
}

/** A number typed in the chosen unit, converted back to kilometres for storage. */
export function fromDisplayDistance(value: number, unit: DistanceUnit): number {
  return unit === 'mi' ? milesToKm(value) : value;
}

export function formatDistance(km: number, unit: DistanceUnit): string {
  return `${toDisplayDistance(km, unit).toLocaleString('en-US')} ${unit}`;
}

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount);
}

export function formatDate(iso: string): string {
  return formatDisplayDate(iso);
}

/** Parses an optional number field. Empty text means "not set". */
export function parseOptionalNumber(text: string): number | undefined {
  const trimmed = text.trim();
  if (trimmed === '') return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : Number.NaN;
}

/**
 * Converts a typed distance to km, but returns `knownKm` unchanged when the typed value is just
 * that distance as displayed. Otherwise rounding to miles could turn an unchanged reading into
 * a slightly lower one.
 */
export function typedDistanceKm(typed: number, knownKm: number, unit: DistanceUnit): number {
  return typed === toDisplayDistance(knownKm, unit) ? knownKm : fromDisplayDistance(typed, unit);
}
