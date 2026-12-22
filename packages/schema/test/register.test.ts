import { describe, expect, it } from 'vitest';
import {
  DtcCode,
  Issue,
  RegisterEntry,
  WeeklyCheck,
  defaultUnitFor,
  flaggedItems,
  isFluidCategory,
  kpaToPsi,
  parseDotDateCode,
  psiToKpa,
  tyreAgeYears,
} from '../src/index.ts';
import { issueInput } from './fixtures.ts';

const entry = {
  id: 'e1',
  vehicleId: 'v1',
  category: 'brake-fluid',
  date: '2026-06-01',
  odometerKm: 48_500,
};

describe('RegisterEntry', () => {
  it('fills text fields and attachments with defaults', () => {
    const parsed = RegisterEntry.parse(entry);
    expect(parsed).toMatchObject({ brand: '', product: '', spec: '', notes: '', attachments: [] });
  });

  it('keeps tyre details and the manual value the user typed', () => {
    const parsed = RegisterEntry.parse({
      ...entry,
      category: 'tyres',
      manualValue: '230 kPa front',
      tyre: { size: '195/65 R15', dotCode: '2423', pressureFrontKpa: 230, position: 'front' },
    });
    expect(parsed.tyre).toMatchObject({ dotCode: '2423', rotated: false });
    expect(parsed.manualValue).toBe('230 kPa front');
  });

  it('rejects an impossible DOT week', () => {
    const result = RegisterEntry.safeParse({
      ...entry,
      category: 'tyres',
      tyre: { dotCode: '5823' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects unknown categories', () => {
    expect(RegisterEntry.safeParse({ ...entry, category: 'flux-capacitor' }).success).toBe(false);
  });
});

describe('register helpers', () => {
  it('tells fluids from parts', () => {
    expect(isFluidCategory('coolant')).toBe(true);
    expect(isFluidCategory('battery')).toBe(false);
  });

  it('suggests a unit per category', () => {
    expect(defaultUnitFor('engine-oil')).toBe('litres');
    expect(defaultUnitFor('ac-refrigerant')).toBe('grams');
    expect(defaultUnitFor('wipers')).toBe('pieces');
  });

  it('reads DOT date codes', () => {
    expect(parseDotDateCode('2423')).toEqual({ week: 24, year: 2023 });
    expect(parseDotDateCode('0099')).toBeNull();
  });

  it('works out tyre age in whole years', () => {
    expect(tyreAgeYears('0120', '2026-12-22')).toBe(6);
    expect(tyreAgeYears('5226', '2026-12-22')).toBe(0);
    expect(tyreAgeYears('bad', '2026-12-22')).toBeNull();
  });

  it('converts tyre pressures', () => {
    expect(psiToKpa(32)).toBeCloseTo(220.63, 1);
    expect(kpaToPsi(psiToKpa(35))).toBeCloseTo(35, 6);
  });
});

describe('WeeklyCheck', () => {
  const check = {
    id: 'c1',
    vehicleId: 'v1',
    date: '2026-12-20',
    results: { lights: 'attention', 'engine-oil-level': 'ok', 'warning-lights': 'attention' },
  };

  it('accepts a partial set of results', () => {
    expect(WeeklyCheck.parse(check).notes).toBe('');
  });

  it('lists flagged items in the standard order', () => {
    expect(flaggedItems(WeeklyCheck.parse(check))).toEqual(['lights', 'warning-lights']);
  });

  it('rejects unknown check items', () => {
    expect(WeeklyCheck.safeParse({ ...check, results: { horn: 'ok' } }).success).toBe(false);
  });
});

describe('Issue', () => {
  it('normalises fault codes to upper case', () => {
    const parsed = Issue.parse({ ...issueInput, dtcCodes: ['p0301'], conditions: ['braking'] });
    expect(parsed.dtcCodes).toEqual(['P0301']);
    expect(parsed.timeline).toEqual([]);
  });

  it('rejects malformed fault codes', () => {
    expect(DtcCode.safeParse('X1234').success).toBe(false);
    expect(DtcCode.safeParse('P03011').success).toBe(false);
  });
});
