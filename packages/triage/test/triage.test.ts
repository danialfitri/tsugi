import { describe, expect, it } from 'vitest';
import {
  FOLLOW_UPS,
  HEADLINES,
  RULES,
  VOCABULARY,
  correctWord,
  toClauses,
  triage,
} from '../src/index.ts';

describe('text handling', () => {
  it('splits clauses, expands contractions and normalises words', () => {
    const clauses = toClauses("Brakes can't stop; A/C is warm, but tires are fine", VOCABULARY);
    expect(clauses.map((c) => c.words.join(' '))).toEqual([
      'brake cannot stop',
      'ac is warm',
      'tyre are fine',
    ]);
    expect(clauses.map((c) => c.normal)).toEqual([false, false, true]);
  });

  it('corrects likely typos only for longer words', () => {
    expect(correctWord('stearing', VOCABULARY)).toBe('steering');
    expect(correctWord('smok', VOCABULARY)).toBe('smok');
    expect(correctWord('banana', VOCABULARY)).toBe('banana');
  });
});

describe('triage', () => {
  it('puts the urgent headline first and lists matched rules by severity', () => {
    const result = triage({ text: 'ABS light is on and the brakes feel spongy' });
    expect(result.level).toBe('stop');
    expect(result.headline).toBe(HEADLINES.stop);
    expect(result.matched[0]?.id).toBe('brake-failure');
    expect(result.matched.map((m) => m.id)).toContain('abs');
  });

  it('never gives DIY steps for safety-critical areas: it names them for professional inspection', () => {
    expect(triage({ text: 'grinding when braking' }).professionalAreas).toEqual(['brakes']);
    expect(triage({ text: 'tyre pressure light' }).professionalAreas).toEqual(['tyres']);
    expect(triage({ text: 'wipers streak' }).professionalAreas).toEqual([]);
  });

  it('keeps possibilities honest and without duplicates', () => {
    const result = triage({ text: 'car shakes and shudders' });
    const texts = result.possibilities.map((p) => p.text);
    expect(new Set(texts).size).toBe(texts.length);
    expect(result.possibilities.every((p) => ['common', 'possible'].includes(p.confidence))).toBe(
      true,
    );
  });

  it('respects negation before a term but not inside a phrase', () => {
    expect(triage({ text: 'no one smokes in this car, the wipers streak' }).textLevel).toBe(
      'monitor',
    );
    expect(triage({ text: 'I cannot steer properly' }).textLevel).toBe('stop');
    expect(triage({ text: 'there is no brake' }).textLevel).toBe('stop');
  });

  it('treats smoke from the exhaust as a check-soon, unless there is fire', () => {
    expect(triage({ text: 'blue smoke from the exhaust' }).textLevel).toBe('soon');
    expect(triage({ text: 'smoke from the exhaust. Flames under the car' }).textLevel).toBe('stop');
  });

  it('asks follow-ups for vague text and drops the ones already answered', () => {
    const vague = triage({ text: 'it feels off' });
    expect(vague.uncertain).toBe(true);
    expect(vague.headline).toBe(HEADLINES.uncertain);
    expect(vague.followUps).toHaveLength(FOLLOW_UPS.length);
    const partial = triage({ text: 'it feels off', answers: { smoke: 'no', steering: 'unsure' } });
    expect(partial.followUps.map((f) => f.id)).not.toContain('smoke');
    expect(partial.textLevel).toBe('soon');
  });

  it('does not ask follow-ups when the answer is already stop or clear', () => {
    expect(triage({ text: 'engine overheating' }).followUps).toEqual([]);
    expect(triage({ text: 'wipers streak' }).followUps).toEqual([]);
  });

  it('only uses known areas and has a unique id per rule', () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
    for (const f of FOLLOW_UPS)
      expect(
        RULES.some((r) => r.id === f.ruleId),
        f.id,
      ).toBe(true);
  });
});

describe('safety floor', () => {
  it('never returns monitor when a safety word appears that no rule understood', () => {
    const result = triage({ text: 'brake pedal is mushy and the aircon smells musty' });
    expect(result.level).not.toBe('monitor');
  });

  it('raises a minor match to soon with follow-ups when a safety word is present', () => {
    const result = triage({ text: 'wipers streak and the steering feels odd' });
    expect(result.level).toBe('soon');
    expect(result.uncertain).toBe(true);
    expect(result.followUps.length).toBeGreaterThan(0);
  });

  it('ignores negated or normal safety words', () => {
    expect(triage({ text: 'wipers streak, brakes are fine' }).textLevel).toBe('monitor');
    expect(triage({ text: 'radio broken, not smoking at all' }).textLevel).toBe('monitor');
  });

  it('does not correct short real words into other words', () => {
    expect(correctWord('mushy', VOCABULARY)).toBe('mushy');
  });
});

describe('stop rules', () => {
  // Pinned on purpose: removing or lowering any of these must be a visible, reviewed change.
  const STOP_IDS = [
    'brake-failure',
    'brake-warning',
    'steering-loss',
    'smoke-fire',
    'fumes',
    'fuel-leak',
    'overheating',
    'oil-pressure',
    'power-loss',
    'high-voltage',
    'tyre-failure',
    'wheel-loose',
    'misfire-flashing',
    'red-warning',
  ];

  it('keeps exactly the reviewed set of stop rules', () => {
    expect(RULES.filter((r) => r.level === 'stop').map((r) => r.id)).toEqual(STOP_IDS);
  });

  it.each(STOP_IDS)('%s gives stop on its own wording', (id) => {
    const rule = RULES.find((r) => r.id === id);
    const text = (rule?.patterns ?? []).map((pattern) => pattern.join(' ')).join('. ');
    const result = triage({ text });
    expect(result.matched).toContainEqual(expect.objectContaining({ id, level: 'stop' }));
    expect(result.textLevel).toBe('stop');
  });
});

describe('review findings (22 Dec 2026)', () => {
  it.each([
    "the engine wouldn't stop smoking",
    "it wouldn't stop leaking fuel",
    "couldn't stop it overheating",
  ])('"not stop" does not cancel the danger: %s', (text) => {
    expect(triage({ text }).textLevel).toBe('stop');
  });

  it.each([
    "battery couldn't hold a charge",
    "car battery can't hold a charge",
    "can't control the heater fan",
    "couldn't hold idle",
    'battery died while the engine was off',
    "engine won't cut off",
  ])('is not a steering or power-loss stop: %s', (text) => {
    const ids = triage({ text }).matched.map((m) => m.id);
    expect(ids).not.toContain('steering-loss');
    expect(ids).not.toContain('power-loss');
  });
});
