import { describe, expect, it } from 'vitest';
import {
  Explainer,
  ExplainerFile,
  explainers,
  findExplainer,
  rawExplainers,
  searchExplainers,
} from '../src/index.ts';

const base = {
  id: 'x',
  kind: 'part',
  title: 'X',
  summary: 'S',
  why: 'W',
  howOften: 'H',
  signs: ['a'],
  ifIgnored: 'I',
  safety: 'routine',
  professional: false,
};

describe('explainer data', () => {
  it('validates and has at least 40 entries, about 25 of them warning lights', () => {
    expect(ExplainerFile.safeParse(rawExplainers).success).toBe(true);
    expect(explainers.entries.length).toBeGreaterThanOrEqual(40);
    const lights = explainers.entries.filter((e) => e.kind === 'warning-light');
    expect(lights.length).toBeGreaterThanOrEqual(25);
    expect(explainers.license).toBe('CC-BY-4.0');
  });

  it("always points to the owner's manual", () => {
    expect(explainers.manualReminder).toMatch(/owner's manual/);
  });

  it('marks brakes, steering, airbags, fuel, high voltage and tyres as professional work', () => {
    for (const id of [
      'brake-fluid',
      'brake-pads',
      'brake-discs',
      'power-steering-fluid',
      'light-airbag',
      'fuel-filter',
      'light-hybrid-system',
      'tyres',
    ]) {
      expect(findExplainer(id)?.professional, id).toBe(true);
    }
  });

  it('treats every red warning light as at least caution', () => {
    for (const e of explainers.entries.filter((x) => x.colour === 'red')) {
      expect(e.safety, e.id).not.toBe('routine');
    }
  });
});

describe('Explainer schema', () => {
  it('needs a colour and action for warning lights', () => {
    expect(Explainer.safeParse({ ...base, kind: 'warning-light' }).success).toBe(false);
  });

  it('refuses a routine red light and unknown fields', () => {
    const light = { ...base, kind: 'warning-light', colour: 'red', action: 'Stop' };
    expect(Explainer.safeParse(light).success).toBe(false);
    expect(Explainer.safeParse({ ...base, extra: 1 }).success).toBe(false);
  });

  it('rejects duplicate ids and a reminder without the manual', () => {
    const file = rawExplainers as { entries: unknown[] };
    const dupes = { ...file, entries: [...file.entries, file.entries[0]] };
    expect(ExplainerFile.safeParse(dupes).success).toBe(false);
    expect(ExplainerFile.safeParse({ ...file, manualReminder: 'Be careful' }).success).toBe(false);
  });
});

describe('finding explainers', () => {
  it('finds by id and searches text', () => {
    expect(findExplainer('coolant')?.title).toMatch(/Coolant/);
    expect(findExplainer('nope')).toBeUndefined();
    expect(searchExplainers('spongy pedal').map((e) => e.id)).toContain('brake-fluid');
    expect(searchExplainers('  ')).toHaveLength(explainers.entries.length);
  });
});
