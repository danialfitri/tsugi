import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  HELD_OUT_FILES,
  type HeldOutCase,
  LEVEL_RANK,
  type Scenario,
  heldOutPasses,
  triage,
} from '../src/index.ts';

const read = <T>(file: string) =>
  (
    JSON.parse(readFileSync(new URL(`../eval/${file}`, import.meta.url), 'utf8')) as {
      scenarios: T[];
    }
  ).scenarios;

const tuning = read<Scenario>('scenarios.json');
const heldOut = HELD_OUT_FILES.flatMap((file) => read<HeldOutCase>(file));

describe('triage tuning scenarios', () => {
  it('has at least 40 scenarios', () => {
    expect(tuning.length).toBeGreaterThanOrEqual(40);
  });

  // Separate, explicit check: no dangerous case may ever be rated less urgent than expected.
  it.each(tuning.filter((s) => s.dangerous))('never under-triages dangerous case "$id"', (s) => {
    const result = triage({ text: s.input, ...(s.answers && { answers: s.answers }) });
    expect(LEVEL_RANK[result.textLevel], `${s.id}: got ${result.textLevel}`).toBeGreaterThanOrEqual(
      LEVEL_RANK[s.expected],
    );
  });

  it.each(tuning)('rates "$id" as $expected', (s) => {
    const result = triage({ text: s.input, ...(s.answers && { answers: s.answers }) });
    expect(result.textLevel).toBe(s.expected);
    if (s.expectFollowUps) expect(result.followUps.length).toBeGreaterThan(0);
    if (result.textLevel === 'stop') expect(result.headline).toMatch(/^Stop driving/);
  });
});

describe('triage held-out cases', () => {
  it('has unique ids across all files', () => {
    const ids = [...tuning, ...heldOut].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(heldOut)('"$id" lands in its allowed range', (c) => {
    const { textLevel: level } = triage({ text: c.input });
    expect(heldOutPasses(c, level), `${c.id}: got ${level}`).toBe(true);
  });
});
