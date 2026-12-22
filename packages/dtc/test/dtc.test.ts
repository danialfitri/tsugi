import { describe, expect, it } from 'vitest';
import { DTC_ENTRIES, decodeAnatomy, lookupCode, searchCodes } from '../src/index.ts';

describe('decodeAnatomy', () => {
  it('explains a generic powertrain code', () => {
    expect(decodeAnatomy(' p0301 ')).toEqual({
      code: 'P0301',
      system: 'powertrain',
      systemLabel: expect.stringMatching(/^Powertrain/),
      scope: 'generic',
      scopeLabel: expect.stringMatching(/^Generic/),
      area: 'Ignition system or misfire',
      fault: '01',
    });
  });

  it.each([
    ['P1234', 'manufacturer'],
    ['P2135', 'generic'],
    ['P3000', 'manufacturer'],
    ['P3400', 'generic'],
    ['B0001', 'generic'],
    ['B1234', 'manufacturer'],
    ['C2100', 'manufacturer'],
    ['U3000', 'reserved'],
  ])('%s is %s', (code, scope) => {
    expect(decodeAnatomy(code)?.scope).toBe(scope);
  });

  it('names each system and only gives an area for P0 codes', () => {
    expect(decodeAnatomy('B0001')?.system).toBe('body');
    expect(decodeAnatomy('C0001')?.system).toBe('chassis');
    expect(decodeAnatomy('U0100')?.system).toBe('network');
    expect(decodeAnatomy('P2135')).not.toHaveProperty('area');
    expect(decodeAnatomy('P0A80')?.area).toBe('Hybrid propulsion');
    expect(decodeAnatomy('P0B00')).not.toHaveProperty('area');
  });

  it('rejects text that is not a code', () => {
    for (const bad of ['', 'P030', 'X0301', 'P03011', 'P0G01'])
      expect(decodeAnatomy(bad)).toBeNull();
  });
});

describe('code list', () => {
  it('has about 150 unique, well-formed generic codes', () => {
    expect(DTC_ENTRIES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(DTC_ENTRIES.map((e) => e.code)).size).toBe(DTC_ENTRIES.length);
    for (const e of DTC_ENTRIES) expect(decodeAnatomy(e.code)?.scope, e.code).toBe('generic');
  });

  it('marks overheating and low oil pressure as stop', () => {
    expect(lookupCode('P0217')?.entry?.seriousness).toBe('stop');
    expect(lookupCode('P0524')?.entry?.seriousness).toBe('stop');
  });

  it('builds sensor families with the expected wording', () => {
    expect(lookupCode('P0117')?.entry?.title).toBe(
      'Engine coolant temperature sensor: signal too low',
    );
    expect(lookupCode('P0135')?.entry?.title).toBe(
      'Oxygen sensor (bank 1, sensor 1): heater circuit fault',
    );
    expect(lookupCode('P0308')?.entry?.note).toMatch(/flashes/);
    expect(lookupCode('P0358')?.entry?.title).toMatch(/coil H/);
  });
});

describe('lookupCode', () => {
  it('says manufacturer codes depend on the maker and never guesses', () => {
    const result = lookupCode('P1456');
    expect(result?.entry).toBeUndefined();
    expect(result?.note).toMatch(/manufacturer-specific/);
  });

  it('is honest about generic codes it does not know', () => {
    expect(lookupCode('P0999')?.note).toMatch(/does not have a description/);
    expect(lookupCode('U3000')?.note).toMatch(/reserved/);
  });

  it('reminds that a code is not a parts list', () => {
    expect(lookupCode('P0420')?.note).toMatch(/qualified mechanic/);
    expect(lookupCode('nope')).toBeNull();
  });
});

describe('searchCodes', () => {
  it('matches by code prefix or description', () => {
    expect(searchCodes('P030').length).toBe(9);
    expect(searchCodes('catalytic').map((e) => e.code)).toContain('P0420');
    expect(searchCodes(' ')).toEqual([]);
    expect(searchCodes('sensor', 3)).toHaveLength(3);
  });
});
