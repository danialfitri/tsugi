/** Turns free text into clauses of normalised words, with negation marked. */

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan'?t\b/g, 'cannot'],
  [/\bwon'?t\b/g, 'will not'],
  [/\b(is|does|do|did|has|have|was|are|could|would|were)n'?t\b/g, '$1 not'],
  [/\ba\/c\b/g, 'ac'],
];

/** Common misspellings seen in symptom descriptions. */
const SPELLING: Record<string, string> = {
  breaks: 'brakes',
  brakeing: 'braking',
  spungy: 'spongy',
  sponge: 'spongy',
  comming: 'coming',
  engin: 'engine',
  enigne: 'engine',
  realy: 'really',
  hevy: 'heavy',
  smel: 'smell',
  smelll: 'smell',
  petral: 'petrol',
  overheatng: 'overheating',
  tire: 'tyre',
  tires: 'tyres',
  hood: 'bonnet',
};

/** Different words for the same thing, mapped to the word the rules use. */
const LEMMAS: Record<string, string> = {
  brakes: 'brake',
  braking: 'brake',
  braked: 'brake',
  tyres: 'tyre',
  wheels: 'wheel',
  petrol: 'fuel',
  gasoline: 'fuel',
  diesel: 'fuel',
  smoking: 'smoke',
  smoky: 'smoke',
  smokes: 'smoke',
  overheating: 'overheat',
  overheated: 'overheat',
  overheats: 'overheat',
  leaking: 'leak',
  leaks: 'leak',
  leaked: 'leak',
  dripping: 'drip',
  burning: 'burn',
  burnt: 'burn',
  burned: 'burn',
  flames: 'flame',
  flashing: 'flash',
  flashes: 'flash',
  blinking: 'flash',
  shaking: 'shake',
  shakes: 'shake',
  shook: 'shake',
  shudders: 'shudder',
  shuddering: 'shudder',
  vibrates: 'vibrate',
  vibrating: 'vibrate',
  vibration: 'vibrate',
  wobbles: 'wobble',
  wobbling: 'wobble',
  wobbly: 'wobble',
  grinding: 'grind',
  grinds: 'grind',
  pulls: 'pull',
  pulling: 'pull',
  clicking: 'click',
  clicks: 'click',
  rattling: 'rattle',
  rattles: 'rattle',
  clunking: 'clunk',
  knocking: 'knock',
  squeaking: 'squeak',
  squeaks: 'squeak',
  squealing: 'squeal',
  lights: 'light',
  wipers: 'wiper',
  fumes: 'fume',
  sinks: 'sink',
  sinking: 'sink',
  failed: 'fail',
  failing: 'fail',
  fails: 'fail',
  lose: 'lost',
  losing: 'lost',
  loss: 'lost',
  stalls: 'stall',
  stalled: 'stall',
  stalling: 'stall',
  turning: 'turn',
  rising: 'rise',
  rises: 'rise',
  bulging: 'bulge',
  boiling: 'boil',
  boils: 'boil',
  turned: 'turn',
  responding: 'respond',
  responsive: 'respond',
  mushy: 'soft',
  squishy: 'soft',
  spongey: 'spongy',
  hardly: 'barely',
  gas: 'fuel',
  temp: 'temperature',
  needle: 'gauge',
  acceleration: 'power',
  expressway: 'highway',
  freeway: 'highway',
  peeling: 'peel',
  peeled: 'peel',
  separating: 'peel',
  climbing: 'rise',
  climbs: 'rise',
  died: 'die',
  dies: 'die',
  dying: 'die',
  dead: 'die',
  coming: 'come',
  comes: 'come',
  falling: 'fall',
  overtaking: 'overtake',
  dropping: 'drop',
  drops: 'drop',
  dropped: 'drop',
  pumping: 'pump',
  pumped: 'pump',
  slowed: 'slow',
  smoked: 'smoke',
  cutting: 'cut',
  locked: 'lock',
  locking: 'lock',
  locks: 'lock',
  cuts: 'cut',
  pools: 'pool',
  puddles: 'puddle',
  cigarettes: 'cigarette',
};

export const NEGATORS = new Set(['no', 'not', 'never', 'without', 'cannot', 'none']);
/** Words that say a part is behaving normally, as in "brakes are fine". */
const NORMAL = new Set(['fine', 'ok', 'okay', 'normal', 'good']);

/** How many words before a term a negator still applies to it ("no" in "no warning light"). */
export const NEGATION_WINDOW = 3;

/** After a negator, these flip it round: "would not stop smoking" still means smoking. */
const NEGATION_BREAKERS = new Set(['stop', 'quit', 'keep', 'end']);

/** A negator within the few words before position `i`. */
export function negatedAt(words: string[], i: number): boolean {
  for (let k = Math.max(0, i - NEGATION_WINDOW); k < i; k++) {
    if (NEGATORS.has(words[k] ?? '') && !NEGATION_BREAKERS.has(words[k + 1] ?? '')) return true;
  }
  return false;
}

/**
 * Whether the words around a mention say that part is fine: "brakes are fine", but not
 * "the radio is fine and the brakes failed" or "the steering is not normal".
 */
export function saysNormalNear(words: string[], from: number, to: number): boolean {
  for (let i = Math.max(0, from - 2); i <= Math.min(words.length - 1, to + 4); i++) {
    if (NORMAL.has(words[i] ?? '') && !negatedAt(words, i)) return true;
  }
  return false;
}

const at = (row: number[], i: number) => row[i] as number;

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = at(row, 0);
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = at(row, j);
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(at(row, j) + 1, at(row, j - 1) + 1, prev + cost);
      prev = temp;
    }
  }
  return at(row, b.length);
}

/** Corrects a word to a known one when it is a likely typo. Short words are left alone. */
export function correctWord(word: string, vocabulary: ReadonlySet<string>): string {
  // Short words are often real words that look like typos (mushy, musty), so leave them alone.
  if (word.length < 6 || vocabulary.has(word)) return word;
  const limit = word.length >= 8 ? 2 : 1;
  let best = word;
  let bestDistance = limit + 1;
  for (const known of vocabulary) {
    if (Math.abs(known.length - word.length) > limit) continue;
    const distance = editDistance(word, known);
    if (distance < bestDistance) [best, bestDistance] = [known, distance];
  }
  return best;
}

export interface Clause {
  words: string[];
  /** Some part of the clause says something is normal. Matches only ignore it when nearby. */
  normal: boolean;
}

function normaliseWord(raw: string, vocabulary: ReadonlySet<string>): string {
  const spelled = SPELLING[raw] ?? raw;
  const lemma = LEMMAS[spelled] ?? spelled;
  const corrected = correctWord(lemma, vocabulary);
  return LEMMAS[corrected] ?? corrected;
}

/** Splits text into clauses at punctuation and "but", normalising each word. */
export function toClauses(text: string, vocabulary: ReadonlySet<string>): Clause[] {
  let lower = text.toLowerCase();
  for (const [pattern, replacement] of CONTRACTIONS) lower = lower.replace(pattern, replacement);
  return lower
    .split(/[.!?,;:\n]+|\bbut\b|\bhowever\b/)
    .map((part) =>
      part
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean),
    )
    .filter((words) => words.length > 0)
    .map((words) => {
      const normalised = words.map((w) => normaliseWord(w, vocabulary));
      return { words: normalised, normal: normalised.some((w) => NORMAL.has(w)) };
    });
}
