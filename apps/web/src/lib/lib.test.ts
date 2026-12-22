import { describe, expect, it } from 'vitest';
import {
  formatDistance,
  formatMoney,
  fromDisplayDistance,
  parseOptionalNumber,
  toDisplayDistance,
  todayIso,
  typedDistanceKm,
} from './format.ts';
import { type Route, href, parseRoute } from './route.ts';

describe('routes', () => {
  it.each([
    ['', { name: 'garage' }],
    ['#/', { name: 'garage' }],
    ['#/settings', { name: 'settings' }],
    ['#/vehicle/abc%20def', { name: 'vehicle', id: 'abc def' }],
    ['#/vehicle/', { name: 'garage' }],
    ['#/nowhere', { name: 'garage' }],
    ['#/vehicle/v1/register', { name: 'register', vehicleId: 'v1' }],
    ['#/vehicle/v1/bogus', { name: 'garage' }],
    ['#/vehicle/v1/register/x', { name: 'garage' }],
    ['#/vehicle/v1/issue', { name: 'garage' }],
    ['#/vehicle/v1/issue/i1', { name: 'issue', vehicleId: 'v1', issueId: 'i1' }],
    ['#/vehicle/v1/issue/i1/brief', { name: 'brief', vehicleId: 'v1', issueId: 'i1' }],
    ['#/learn', { name: 'learn' }],
    ['#/learn/x', { name: 'garage' }],
    ['#/learn/explainer', { name: 'garage' }],
    ['#/learn/dtc', { name: 'dtc' }],
    ['#/learn/dtc/P0301', { name: 'dtc', code: 'P0301' }],
    ['#/settings/extra', { name: 'garage' }],
  ])('reads "%s"', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route);
  });

  it('writes hashes that read back the same', () => {
    for (const route of [
      { name: 'garage' } as const,
      { name: 'settings' } as const,
      { name: 'vehicle', id: 'a/b' } as const,
      { name: 'register', vehicleId: 'v 1' } as const,
      { name: 'backfill', vehicleId: 'v1' } as const,
      { name: 'check', vehicleId: 'v1' } as const,
      { name: 'issues', vehicleId: 'v1' } as const,
      { name: 'issue', vehicleId: 'v1', issueId: 'i/1' } as const,
      { name: 'brief', vehicleId: 'v1', issueId: 'i1' } as const,
      { name: 'learn' } as const,
      { name: 'triage' } as const,
      { name: 'explainer', id: 'brake-fluid' } as const,
      { name: 'dtc' } as const,
      { name: 'dtc', code: 'P0420' } as const,
    ] satisfies Route[]) {
      expect(parseRoute(href(route))).toEqual(route);
    }
  });
});

describe('format helpers', () => {
  it('gives the local date as YYYY-MM-DD', () => {
    expect(todayIso(new Date(2027, 2, 5, 23, 30))).toBe('2027-03-05');
  });

  it('converts distances for display and back', () => {
    expect(toDisplayDistance(16_093.44, 'mi')).toBe(10_000);
    expect(toDisplayDistance(1234.4, 'km')).toBe(1234);
    expect(fromDisplayDistance(10_000, 'mi')).toBeCloseTo(16_093.44);
    expect(fromDisplayDistance(500, 'km')).toBe(500);
    expect(formatDistance(52_000, 'km')).toBe('52,000 km');
  });

  it('formats money in the chosen currency', () => {
    expect(formatMoney(180, 'USD')).toBe('$180.00');
  });

  it('parses optional numbers', () => {
    expect(parseOptionalNumber('  ')).toBeUndefined();
    expect(parseOptionalNumber('42.5')).toBe(42.5);
    expect(parseOptionalNumber('abc')).toBeNaN();
  });
});

describe('malformed hashes', () => {
  it('keeps a bad escape as typed instead of throwing', () => {
    expect(parseRoute('#/vehicle/%E0')).toEqual({ name: 'vehicle', id: '%E0' });
  });
});

describe('typed odometer readings', () => {
  it('keeps the known reading when the shown value is left unchanged', () => {
    expect(typedDistanceKm(toDisplayDistance(80_001, 'mi'), 80_001, 'mi')).toBe(80_001);
    expect(typedDistanceKm(50_000, 80_001, 'mi')).toBeCloseTo(80_467, 0);
  });
});
