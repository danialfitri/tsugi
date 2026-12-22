import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Answer, type TriageLevel, triage } from '../src/index.ts';

interface Scenario {
  id: string;
  input: string;
  expected: TriageLevel;
  dangerous: boolean;
  answers?: Record<string, Answer>;
  expectFollowUps?: boolean;
}

const file = JSON.parse(
  readFileSync(new URL('../eval/scenarios.json', import.meta.url), 'utf8'),
) as { scenarios: Scenario[] };

const RANK: Record<TriageLevel, number> = { stop: 3, soon: 2, monitor: 1 };

describe('triage evaluation scenarios', () => {
  it('has at least 40 scenarios', () => {
    expect(file.scenarios.length).toBeGreaterThanOrEqual(40);
  });

  // Separate, explicit check: no dangerous case may ever be rated less urgent than expected.
  it.each(file.scenarios.filter((s) => s.dangerous))(
    'never under-triages dangerous case "$id"',
    (s) => {
      const result = triage({ text: s.input, ...(s.answers && { answers: s.answers }) });
      expect(RANK[result.level], `${s.id}: got ${result.level}`).toBeGreaterThanOrEqual(
        RANK[s.expected],
      );
    },
  );

  it.each(file.scenarios)('rates "$id" as $expected', (s) => {
    const result = triage({ text: s.input, ...(s.answers && { answers: s.answers }) });
    expect(result.level).toBe(s.expected);
    if (s.expectFollowUps) expect(result.followUps.length).toBeGreaterThan(0);
    if (result.level === 'stop') expect(result.headline).toMatch(/^Stop driving/);
  });
});
