import { describe, expect, it } from 'vitest';
import { AppSettings, DEFAULT_SETTINGS } from '../src/index.ts';

describe('AppSettings', () => {
  it('defaults to kilometres, US dollars and psi', () => {
    expect(DEFAULT_SETTINGS).toEqual({ distanceUnit: 'km', currency: 'USD', pressureUnit: 'psi' });
  });

  it('accepts miles and another currency, and rejects bad values', () => {
    expect(AppSettings.parse({ distanceUnit: 'mi', currency: 'MYR' }).currency).toBe('MYR');
    expect(AppSettings.safeParse({ currency: 'ringgit' }).success).toBe(false);
  });
});
