import type { RedFlagAnswer, RedFlagId } from '@tsugi/schema';
import { type Answer, FOLLOW_UPS, type FollowUp } from './followups.ts';
import {
  RED_FLAG_ADVICE,
  type RedFlagStatus,
  flaggedIds,
  redFlagLabel,
  redFlagStatus,
} from './redflags.ts';
import {
  type Possibility,
  type ProfessionalArea,
  RULES,
  type Rule,
  SAFETY_WORDS,
  type TriageLevel,
  VOCABULARY,
} from './rules.ts';
import { type Clause, negatedAt, saysNormalNear, toClauses } from './text.ts';

export interface TriageInput {
  text: string;
  answers?: Partial<Record<string, Answer>>;
  /** The red-flag check. Any flag means stop now; text can only raise the level, never lower it. */
  redFlags?: RedFlagAnswer | undefined;
  /** The most serious level of any fault code on the issue. Like text, it can only raise the level. */
  codeLevel?: TriageLevel | undefined;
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
  redFlagStatus: RedFlagStatus;
  flagged: RedFlagId[];
  /** The red-flag check has not been answered: show it before this result. */
  needsRedFlagCheck: boolean;
  /** What the text rules alone gave, before the red-flag check. */
  textLevel: TriageLevel;
}

type TextResult = Omit<
  TriageResult,
  'redFlagStatus' | 'flagged' | 'needsRedFlagCheck' | 'textLevel'
>;

const RANK: Record<TriageLevel, number> = { stop: 3, soon: 2, monitor: 1 };

export const HEADLINES: Record<TriageLevel | 'uncertain', string> = {
  stop: 'Stop driving as soon as it is safe, and do not drive on. Get professional help.',
  soon: 'Get this checked by a mechanic soon, before any long trip. If it gets worse, stop.',
  monitor:
    'Nothing here matches a known urgent problem, but Tsugi cannot confirm your vehicle is safe. Keep an eye on it and mention it at the next service.',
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
  const last = Math.max(...starts);
  return !negatedAt(clause.words, first) && !saysNormalNear(clause.words, first, last);
}

function ruleMatches(rule: Rule, clauses: Clause[]): boolean {
  return clauses.some(
    (clause) =>
      !(rule.unless ?? []).some((w) => clause.words.includes(w)) &&
      rule.patterns.some((pattern) => patternMatches(clause, pattern)),
  );
}

/** A safety word that is not negated within the three words before it. */
function mentionsSafetyWord(clauses: Clause[]): boolean {
  return clauses.some((clause) =>
    clause.words.some(
      (word, i) =>
        SAFETY_WORDS.has(word) &&
        !negatedAt(clause.words, i) &&
        !saysNormalNear(clause.words, i, i),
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
function textTriage(input: TriageInput): TextResult {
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

const higher = (a: TriageLevel, b: TriageLevel): TriageLevel => (RANK[a] >= RANK[b] ? a : b);

/** The least urgent level the red-flag answer allows. */
function redFlagFloor(status: RedFlagStatus): TriageLevel {
  if (status === 'flagged') return 'stop';
  return status === 'none' ? 'monitor' : 'soon';
}

function flagRules(flagged: RedFlagId[]): MatchedRule[] {
  return flagged.map((id) => ({
    id: `red-flag:${id}`,
    title: redFlagLabel(id),
    level: 'stop',
    advice: RED_FLAG_ADVICE,
  }));
}

function followUpsFor(
  level: TriageLevel,
  status: RedFlagStatus,
  text: TextResult,
  input: TriageInput,
) {
  if (level === 'stop') return [];
  if (status !== 'unsure') return text.followUps;
  return FOLLOW_UPS.filter((f) => input.answers?.[f.id] === undefined);
}

/**
 * Judges how urgent a problem is. The red-flag check sets the floor: any flag is "stop now",
 * "not sure" or no answer is at least "get checked soon". The text rules can only raise it.
 */
export function triage(input: TriageInput): TriageResult {
  const text = textTriage(input);
  const status = redFlagStatus(input.redFlags);
  const level = higher(higher(redFlagFloor(status), text.level), input.codeLevel ?? 'monitor');
  const uncertain = text.uncertain || status === 'unsure' || status === 'unanswered';
  const flagged = flaggedIds(input.redFlags);
  return {
    ...text,
    level,
    headline: level === text.level ? text.headline : HEADLINES[level],
    matched: [...flagRules(flagged), ...text.matched],
    followUps: followUpsFor(level, status, text, input),
    uncertain,
    redFlagStatus: status,
    flagged,
    needsRedFlagCheck: status === 'unanswered',
    textLevel: text.level,
  };
}
