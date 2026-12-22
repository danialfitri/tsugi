import { type Answer, FOLLOW_UPS, type FollowUp } from './followups.ts';
import {
  type Possibility,
  type ProfessionalArea,
  RULES,
  type Rule,
  SAFETY_WORDS,
  type TriageLevel,
  VOCABULARY,
} from './rules.ts';
import { type Clause, NEGATORS, toClauses } from './text.ts';

export interface TriageInput {
  text: string;
  answers?: Partial<Record<string, Answer>>;
}

export interface MatchedRule {
  id: string;
  title: string;
  level: TriageLevel;
  advice: string;
}

export interface TriageResult {
  level: TriageLevel;
  /** The first thing to show. Always present. */
  headline: string;
  matched: MatchedRule[];
  possibilities: Possibility[];
  /** Areas found where Tsugi recommends professional inspection only, with no DIY steps. */
  professionalAreas: ProfessionalArea[];
  /** Questions still worth asking. Empty when the answer is already clear enough. */
  followUps: FollowUp[];
  /** True when the description was too vague to match anything. */
  uncertain: boolean;
}

const RANK: Record<TriageLevel, number> = { stop: 3, soon: 2, monitor: 1 };

export const HEADLINES: Record<TriageLevel | 'uncertain', string> = {
  stop: 'Stop driving as soon as it is safe, and do not drive on. Get professional help.',
  soon: 'Get this checked by a mechanic soon, before any long trip. If it gets worse, stop.',
  monitor:
    'This sounds minor. Keep an eye on it and mention it at the next service. If anything changes or gets worse, get it checked.',
  uncertain:
    'Tsugi cannot tell how serious this is from the description. Answer the questions below. Until then, treat it as needing a check soon, and if in doubt, do not drive.',
};

/** Where a term starts in the clause, or -1. A term with spaces must appear in order. */
function findTerm(words: string[], term: string): number {
  const parts = term.split(' ');
  for (let i = 0; i + parts.length <= words.length; i++) {
    if (parts.every((part, j) => words[i + j] === part)) return i;
  }
  return -1;
}

function patternMatches(clause: Clause, pattern: string[]): boolean {
  const starts = pattern.map((term) => findTerm(clause.words, term));
  if (starts.some((s) => s < 0)) return false;
  const first = Math.min(...starts);
  return !clause.words.slice(0, first).some((w) => NEGATORS.has(w));
}

function ruleMatches(rule: Rule, clauses: Clause[]): boolean {
  return clauses.some(
    (clause) =>
      !clause.normal &&
      !(rule.unless ?? []).some((w) => clause.words.includes(w)) &&
      rule.patterns.some((pattern) => patternMatches(clause, pattern)),
  );
}

/** A safety word that is not negated within the three words before it. */
function mentionsSafetyWord(clauses: Clause[]): boolean {
  return clauses.some(
    (clause) =>
      !clause.normal &&
      clause.words.some(
        (word, i) =>
          SAFETY_WORDS.has(word) &&
          !clause.words.slice(Math.max(0, i - 3), i).some((w) => NEGATORS.has(w)),
      ),
  );
}

function rulesFromAnswers(answers: TriageInput['answers']): Set<string> {
  return new Set(FOLLOW_UPS.filter((f) => answers?.[f.id] === 'yes').map((f) => f.ruleId));
}

function unique<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => !seen.has(key(item)) && seen.add(key(item)));
}

function pendingFollowUps(
  matched: Rule[],
  level: TriageLevel,
  input: TriageInput,
  floored: boolean,
): FollowUp[] {
  const vague = floored || matched.length === 0 || matched.some((r) => r.askFollowUps);
  if (level === 'stop' || !vague) return [];
  return FOLLOW_UPS.filter((f) => input.answers?.[f.id] === undefined);
}

/**
 * Judges how urgent a described symptom is, using fixed rules. It never reassures when the
 * description is unclear: anything it cannot place is treated as "get checked soon".
 */
export function triage(input: TriageInput): TriageResult {
  const clauses = toClauses(input.text, VOCABULARY);
  const fromAnswers = rulesFromAnswers(input.answers);
  const matched = RULES.filter((r) => fromAnswers.has(r.id) || ruleMatches(r, clauses)).sort(
    (a, b) => RANK[b.level] - RANK[a.level],
  );
  const ruleLevel: TriageLevel = matched[0]?.level ?? 'soon';
  const floored = ruleLevel === 'monitor' && mentionsSafetyWord(clauses);
  const uncertain = matched.length === 0 || floored;
  const level: TriageLevel = floored ? 'soon' : ruleLevel;
  return {
    level,
    headline: uncertain ? HEADLINES.uncertain : HEADLINES[level],
    matched: matched.map(({ id, title, level: l, advice }) => ({ id, title, level: l, advice })),
    possibilities: unique(
      matched.flatMap((r) => r.possibilities),
      (p) => p.text,
    ),
    professionalAreas: unique(
      matched.flatMap((r) => (r.area ? [r.area] : [])),
      (a) => a,
    ),
    followUps: pendingFollowUps(matched, level, input, floored),
    uncertain,
  };
}

export const NO_DIY_NOTE =
  'This involves a safety-critical system. Tsugi does not give do-it-yourself steps for it: have a qualified professional inspect it.';
