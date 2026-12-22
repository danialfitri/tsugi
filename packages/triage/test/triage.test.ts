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
    expect(triage({ text: 'no one smokes in this car, the wipers streak' }).level).toBe('monitor');
    expect(triage({ text: 'I cannot steer properly' }).level).toBe('stop');
    expect(triage({ text: 'there is no brake' }).level).toBe('stop');
  });

  it('treats smoke from the exhaust as a check-soon, unless there is fire', () => {
    expect(triage({ text: 'blue smoke from the exhaust' }).level).toBe('soon');
    expect(triage({ text: 'smoke from the exhaust. Flames under the car' }).level).toBe('stop');
  });

  it('asks follow-ups for vague text and drops the ones already answered', () => {
    const vague = triage({ text: 'it feels off' });
    expect(vague.uncertain).toBe(true);
    expect(vague.headline).toBe(HEADLINES.uncertain);
    expect(vague.followUps).toHaveLength(FOLLOW_UPS.length);
    const partial = triage({ text: 'it feels off', answers: { smoke: 'no', steering: 'unsure' } });
    expect(partial.followUps.map((f) => f.id)).not.toContain('smoke');
    expect(partial.level).toBe('soon');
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
