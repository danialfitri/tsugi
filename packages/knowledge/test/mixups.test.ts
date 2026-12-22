import { describe, expect, it } from 'vitest';
import { brakeFluidFamily, checkMixups } from '../src/index.ts';

const keys = (...args: Parameters<typeof checkMixups>) => checkMixups(...args).map((w) => w.key);

describe('brakeFluidFamily', () => {
  it.each([
    ['DOT 4', 'glycol'],
    ['dot3', 'glycol'],
    ['DOT 5.1', 'glycol'],
    ['DOT 5', 'silicone'],
    ['Silicone brake fluid', 'silicone'],
    ['LHM', 'mineral'],
    ['Mineral oil', 'mineral'],
    ['Something else', null],
  ])('%s is %s', (spec, family) => {
    expect(brakeFluidFamily(spec)).toBe(family);
  });
});

describe('checkMixups', () => {
  it('flags DOT 5 after DOT 4 as dangerous', () => {
    const warnings = checkMixups({
      category: 'brake-fluid',
      spec: 'DOT 5',
      previousSpecs: ['DOT 4'],
    });
    expect(warnings.map((w) => w.key)).toEqual(['brake-family-mix', 'brake-dot5']);
    expect(warnings.every((w) => w.severity === 'danger')).toBe(true);
  });

  it('flags DOT 4 after DOT 5 as a family mix', () => {
    expect(keys({ category: 'brake-fluid', spec: 'DOT 4', previousSpecs: ['DOT 5'] })).toEqual([
      'brake-family-mix',
    ]);
  });

  it('does not treat DOT 5.1 after DOT 4 as a mix', () => {
    expect(keys({ category: 'brake-fluid', spec: 'DOT 5.1', previousSpecs: ['DOT 4'] })).toEqual(
      [],
    );
  });

  it('warns about DOT 5 even with no history', () => {
    expect(keys({ category: 'brake-fluid', spec: 'DOT 5', previousSpecs: [] })).toEqual([
      'brake-dot5',
    ]);
  });

  it('flags different refrigerants', () => {
    expect(
      keys({ category: 'ac-refrigerant', spec: 'R-1234yf', previousSpecs: ['R134a'] }),
    ).toEqual(['refrigerant-mix']);
    expect(keys({ category: 'ac-refrigerant', spec: 'R134a', previousSpecs: ['R-134a'] })).toEqual(
      [],
    );
  });

  it('flags CVT fluid after ATF and gear oil after CVT', () => {
    expect(keys({ category: 'transmission', spec: 'CVT fluid', previousSpecs: ['ATF'] })).toEqual([
      'gearbox-mix',
    ]);
    expect(keys({ category: 'transmission', spec: 'GL-4 75W-90', previousSpecs: ['CVT'] })).toEqual(
      ['gearbox-mix'],
    );
    expect(keys({ category: 'transmission', spec: 'DCT fluid', previousSpecs: ['dct'] })).toEqual(
      [],
    );
  });

  it('cautions when coolant or steering fluid type changes', () => {
    const coolant = checkMixups({ category: 'coolant', spec: 'OAT', previousSpecs: ['', 'IAT'] });
    expect(coolant).toEqual([expect.objectContaining({ key: 'coolant-mix', severity: 'caution' })]);
    expect(keys({ category: 'power-steering', spec: 'PSF', previousSpecs: ['ATF'] })).toEqual([
      'steering-mix',
    ]);
  });

  it('stays quiet when the type matches, is blank, or there is no history', () => {
    expect(keys({ category: 'coolant', spec: 'oat ', previousSpecs: ['OAT'] })).toEqual([]);
    expect(keys({ category: 'coolant', spec: '', previousSpecs: ['OAT'] })).toEqual([]);
    expect(keys({ category: 'coolant', spec: 'OAT', previousSpecs: [] })).toEqual([]);
  });

  it('has no rules for categories without known mix-ups', () => {
    expect(keys({ category: 'engine-oil', spec: '0W-20', previousSpecs: ['10W-40'] })).toEqual([]);
  });
});
