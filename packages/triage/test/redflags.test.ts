import { RED_FLAG_IDS, type RedFlagAnswer } from '@tsugi/schema';
import { describe, expect, it } from 'vitest';
import {
  ESCALATION_NOTE,
  HEADLINES,
  RED_FLAGS,
  type TriageLevel,
  redFlagLabel,
  triage,
} from '../src/index.ts';

/** Texts that give each text-only level, including unknown text and an empty box. */
const TEXTS: Record<string, { text: string; level: TriageLevel }> = {
  stop: { text: 'smoke from the engine', level: 'stop' },
  soon: { text: 'grinding when braking', level: 'soon' },
  monitor: { text: 'wipers streak', level: 'monitor' },
  uncertain: { text: 'weird noise', level: 'soon' },
  empty: { text: '', level: 'soon' },
  reassuring: { text: 'everything is fine, no smoke, no smell', level: 'soon' },
};

/** Every single flag, every pair, and all of them together. */
const FLAG_SETS = [
  ...RED_FLAG_IDS.map((id) => [id]),
  ...RED_FLAG_IDS.flatMap((a, i) => RED_FLAG_IDS.slice(i + 1).map((b) => [a, b])),
  [...RED_FLAG_IDS],
];

describe('red-flag check', () => {
  it('has a label for every flag', () => {
    expect(RED_FLAGS.map((f) => f.id)).toEqual([...RED_FLAG_IDS]);
    expect(redFlagLabel('brakes')).toMatch(/Brakes/);
  });

  it('text alone gives the expected levels', () => {
    for (const { text, level } of Object.values(TEXTS))
      expect(triage({ text }).textLevel).toBe(level);
  });

  it.each(Object.keys(TEXTS))('any flag always means stop now, with text "%s"', (key) => {
    const { text } = TEXTS[key] as { text: string };
    for (const flags of FLAG_SETS) {
      const result = triage({ text, redFlags: { kind: 'flags', flags } });
      expect(result.level, flags.join('+')).toBe('stop');
      expect(result.headline).toBe(HEADLINES.stop);
      expect(result.matched.slice(0, flags.length).map((m) => m.id)).toEqual(
        flags.map((f) => `red-flag:${f}`),
      );
      expect(result.followUps).toEqual([]);
    }
  });

  it('a "no" to every follow-up never overrides a flag', () => {
    const answers = { 'brake-pedal': 'no', smoke: 'no', steering: 'no' } as const;
    const result = triage({
      text: 'wipers streak',
      answers,
      redFlags: { kind: 'flags', flags: ['fuel'] },
    });
    expect(result.level).toBe('stop');
  });

  it.each(Object.keys(TEXTS))(
    '"Not sure" is never below get checked soon, with text "%s"',
    (key) => {
      const { text, level } = TEXTS[key] as { text: string; level: TriageLevel };
      const result = triage({ text, redFlags: { kind: 'unsure' } });
      expect(result.level).toBe(level === 'stop' ? 'stop' : 'soon');
      if (result.level !== 'stop') expect(result.followUps.length).toBeGreaterThan(0);
      expect(result.uncertain).toBe(true);
    },
  );

  it.each(Object.keys(TEXTS))('"None of these" leaves the text level unchanged for "%s"', (key) => {
    const { text, level } = TEXTS[key] as { text: string; level: TriageLevel };
    expect(triage({ text, redFlags: { kind: 'none' } }).level).toBe(level);
  });

  it('text can raise but never lower the red-flag floor', () => {
    const answers: RedFlagAnswer[] = [
      { kind: 'none' },
      { kind: 'unsure' },
      { kind: 'flags', flags: ['brakes'] },
    ];
    const floor = { none: 1, unsure: 2, flags: 3 };
    const rank = { monitor: 1, soon: 2, stop: 3 };
    for (const redFlags of answers)
      for (const { text, level } of Object.values(TEXTS)) {
        const result = triage({ text, redFlags });
        expect(rank[result.level]).toBe(Math.max(floor[redFlags.kind], rank[level]));
      }
  });

  it('marks an unanswered check so screens show it first, and never rates below soon', () => {
    const result = triage({ text: 'wipers streak' });
    expect(result.needsRedFlagCheck).toBe(true);
    expect(result.redFlagStatus).toBe('unanswered');
    expect(result.level).toBe('soon');
    expect(triage({ text: 'wipers streak', redFlags: { kind: 'none' } }).needsRedFlagCheck).toBe(
      false,
    );
  });

  it('never words a non-stop result as safe to drive', () => {
    expect(HEADLINES.monitor).toMatch(/cannot confirm your vehicle is safe/);
    expect(ESCALATION_NOTE).toMatch(/not a safety check/);
    for (const headline of Object.values(HEADLINES))
      expect(headline).not.toMatch(/safe to drive\b(?! is)/i);
  });
});

describe('fault code level', () => {
  it('raises the level but never lowers it', () => {
    const none = { kind: 'none' } as const;
    expect(triage({ text: 'wipers streak', redFlags: none, codeLevel: 'stop' }).level).toBe('stop');
    expect(triage({ text: 'brakes failed', redFlags: none, codeLevel: 'monitor' }).level).toBe(
      'stop',
    );
    expect(
      triage({ text: 'wipers streak', redFlags: { kind: 'unsure' }, codeLevel: 'monitor' }).level,
    ).toBe('soon');
  });
});
