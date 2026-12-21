import { describe, expect, it } from 'vitest';
import {
  formatDistance,
  formatMoney,
  fromDisplayDistance,
  parseOptionalNumber,
  toDisplayDistance,
  todayIso,
} from './format.ts';
import { href, parseRoute } from './route.ts';

describe('routes', () => {
  it.each([
    ['', { name: 'garage' }],
    ['#/', { name: 'garage' }],
    ['#/settings', { name: 'settings' }],
    ['#/vehicle/abc%20def', { name: 'vehicle', id: 'abc def' }],
    ['#/vehicle/', { name: 'garage' }],
    ['#/nowhere', { name: 'garage' }],
  ])('reads "%s"', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route);
  });

  it('writes hashes that read back the same', () => {
    for (const route of [
      { name: 'garage' } as const,
      { name: 'settings' } as const,
      { name: 'vehicle', id: 'a/b' } as const,
    ]) {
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
