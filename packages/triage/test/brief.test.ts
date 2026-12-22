import {
  Issue,
  type RedFlagAnswer,
  RegisterEntry,
  ServiceItem,
  ServiceRecord,
  Vehicle,
} from '@tsugi/schema';
import { describe, expect, it } from 'vitest';
import {
  BRIEF_DISCLAIMER,
  HIDDEN,
  briefToText,
  buildMechanicBrief,
  safetyCheckText,
  triage,
} from '../src/index.ts';

const vehicle = Vehicle.parse({
  id: 'v1',
  type: 'car',
  make: 'Example Motors',
  model: 'Hatch',
  year: 2019,
  engine: '1.5 L',
  baseline: { date: '2025-01-01', odometerKm: 40_000 },
  private: { plate: 'TEST 1', vin: 'TEST0000000000001' },
});
const issue = Issue.parse({
  id: 'i1',
  vehicleId: 'v1',
  title: 'Grinding when braking',
  symptoms: 'Grinding from the front when braking',
  conditions: ['braking', 'low-speed'],
  startedOn: '2026-12-01',
  tried: 'Nothing yet',
  dtcCodes: ['P0301', 'P1999'],
  timeline: [{ date: '2026-12-10', note: 'Louder now' }],
  createdAt: '2026-12-01T08:00:00Z',
});
const items = [
  ServiceItem.parse({
    id: 's1',
    vehicleId: 'v1',
    name: 'Brake pads',
    category: 'brakes',
    intervalKm: 30_000,
  }),
];
const records = [
  ServiceRecord.parse({
    id: 'r1',
    vehicleId: 'v1',
    itemId: 's1',
    date: '2025-06-01',
    odometerKm: 45_000,
    performedBy: 'Sam',
  }),
  ServiceRecord.parse({
    id: 'r2',
    vehicleId: 'v1',
    itemId: 'gone',
    date: '2026-01-01',
    odometerKm: 50_000,
  }),
];
const registerEntries = [
  RegisterEntry.parse({
    id: 'e1',
    vehicleId: 'v1',
    category: 'brake-fluid',
    spec: 'DOT 4',
    date: '2024-01-01',
    odometerKm: 41_000,
  }),
  RegisterEntry.parse({
    id: 'e2',
    vehicleId: 'v1',
    category: 'brake-fluid',
    brand: 'Sample',
    spec: 'DOT 4',
    date: '2026-01-01',
    odometerKm: 50_000,
  }),
];

const format = {
  date: (iso: string) => `[${iso}]`,
  distance: (km: number) => `${km} km`,
  condition: (c: string) => c.toUpperCase(),
  category: (c: string) => `cat:${c}`,
  code: (c: string) => (c === 'P0301' ? 'Misfire cylinder 1' : undefined),
};

function build(showPrivate?: boolean) {
  return buildMechanicBrief({
    vehicle,
    currentKm: 52_000,
    issue,
    triage: triage({ text: issue.symptoms }),
    items,
    records,
    registerEntries,
    today: '2026-12-22',
    format,
    ...(showPrivate !== undefined && { showPrivate }),
  });
}

describe('buildMechanicBrief', () => {
  it('hides plate, VIN and names by default', () => {
    const brief = build();
    expect(brief.vehicle).toContainEqual({ label: 'Plate', value: HIDDEN });
    expect(brief.vehicle).toContainEqual({ label: 'VIN', value: HIDDEN });
    expect(brief.history.find((h) => h.label === '[2025-06-01]')?.value).toContain(HIDDEN);
    expect(briefToText(brief)).not.toMatch(/TEST 1|TEST0000000000001|\bSam\b/);
  });

  it('shows private details only when asked', () => {
    const text = briefToText(build(true));
    expect(text).toContain('Plate: TEST 1');
    expect(text).toContain('Sam');
  });

  it('includes symptoms, timeline, codes, history and the latest fluid per kind', () => {
    const brief = build();
    expect(brief.symptoms).toContainEqual({ label: 'When', value: 'BRAKING, LOW-SPEED' });
    expect(brief.timeline).toEqual([{ label: '[2026-12-10]', value: 'Louder now' }]);
    expect(brief.codes).toEqual([
      { label: 'P0301', value: 'Misfire cylinder 1' },
      { label: 'P1999', value: 'No description' },
    ]);
    expect(brief.history[0]).toEqual({ label: '[2026-01-01]', value: 'Service · 50000 km' });
    expect(brief.fluids).toEqual([
      { label: 'cat:brake-fluid', value: 'Sample DOT 4 · [2026-01-01]' },
    ]);
  });

  it('frames causes as possibilities and adds area questions', () => {
    const brief = build();
    expect(brief.urgency).toMatch(/Get this checked/);
    expect(brief.possibilities[0]).toMatch(/\((a common cause|possible)\)$/);
    expect(brief.questions.some((q) => /brake pads and discs/.test(q))).toBe(true);
    expect(brief.disclaimer).toBe(BRIEF_DISCLAIMER);
  });

  it('writes plain text with the urgent line before the details and skips empty sections', () => {
    const minimal = Issue.parse({
      ...issue,
      conditions: [],
      startedOn: undefined,
      tried: '',
      dtcCodes: [],
      timeline: [],
    });
    const text = briefToText(
      buildMechanicBrief({
        vehicle: Vehicle.parse({ ...vehicle, private: {}, engine: '' }),
        currentKm: 52_000,
        issue: minimal,
        triage: triage({ text: 'wipers streak', redFlags: { kind: 'none' } }),
        items: [],
        records: [],
        registerEntries: [],
        today: '2026-12-22',
        format,
      }),
    );
    const lines = text.split('\n');
    expect(lines[3]).toMatch(/cannot confirm your vehicle is safe/);
    expect(lines[4]).toBe('Owner reported none of the listed danger signs.');
    expect(text).not.toMatch(/FAULT CODES|TIMELINE|Plate|Engine/);
    expect(text.trim().endsWith(BRIEF_DISCLAIMER)).toBe(true);
  });

  it('states the danger-sign answer in every case', () => {
    const answers: [RedFlagAnswer | undefined, RegExp][] = [
      [{ kind: 'flags', flags: ['brakes', 'fuel'] }, /^Danger signs reported: Brakes.*; Fuel/],
      [{ kind: 'unsure' }, /not sure/],
      [undefined, /not answered/],
    ];
    for (const [redFlags, pattern] of answers) {
      expect(safetyCheckText(triage({ text: 'x', redFlags }))).toMatch(pattern);
    }
  });
});
