/**
 * Mutation check for the safety rules: breaks each one in turn and confirms that the triage
 * evaluation or tests fail. Run with `npm run mutate:triage`. Files are restored after each step.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

interface Mutation {
  name: string;
  file: string;
  from: string;
  to: string;
}

const root = fileURLToPath(new URL('..', import.meta.url));
const src = (file: string) => `${root}packages/triage/src/${file}`;

const t = (name: string, from: string, to: string, file = 'triage.ts') => ({
  name,
  file,
  from,
  to,
});

const LOGIC: Mutation[] = [
  t(
    'ticked danger sign no longer forces stop',
    "if (status === 'flagged') return 'stop';",
    "if (status === 'flagged') return 'soon';",
  ),
  t(
    'unanswered or unsure danger check allows monitor',
    "return status === 'none' ? 'monitor' : 'soon';",
    "return 'monitor';",
  ),
  t(
    'text level ignored',
    'higher(higher(redFlagFloor(status), text.level)',
    'higher(higher(redFlagFloor(status), redFlagFloor(status))',
  ),
  t('fault code level ignored', "input.codeLevel ?? 'monitor'", "'monitor'"),
  t(
    'combining takes the lower level',
    '(RANK[a] >= RANK[b] ? a : b)',
    '(RANK[a] <= RANK[b] ? a : b)',
  ),
  t(
    'unmatched text defaults to monitor',
    "matched[0]?.level ?? 'soon'",
    "matched[0]?.level ?? 'monitor'",
  ),
  t(
    'safety-word floor removed',
    "const floored = ruleLevel === 'monitor' && mentionsSafetyWord(clauses);",
    'const floored = false;',
  ),
  t(
    'negation window widened to the whole clause',
    'export const NEGATION_WINDOW = 3;',
    'export const NEGATION_WINDOW = 99;',
    'text.ts',
  ),
  t(
    '"fine" cancels a match anywhere in the clause',
    'for (let i = Math.max(0, from - 2); i <= Math.min(words.length - 1, to + 4); i++) {',
    'for (let i = 0; i < words.length; i++) {',
    'text.ts',
  ),
];

function mutations(): Mutation[] {
  const rules = readFileSync(src('rules.ts'), 'utf8');
  const stopIds = [...rules.matchAll(/id: '([^']+)',\n {4}level: 'stop'/g)].map((m) => m[1] ?? '');
  const lowered = stopIds.map((id) => ({
    name: `stop rule "${id}" lowered to soon`,
    file: 'rules.ts',
    from: `id: '${id}',\n    level: 'stop'`,
    to: `id: '${id}',\n    level: 'soon'`,
  }));
  return [...lowered, ...LOGIC];
}

const fails = (cmd: string) =>
  spawnSync(cmd, { cwd: root, shell: true, encoding: 'utf8' }).status !== 0;

function check(m: Mutation): string {
  const path = src(m.file);
  const original = readFileSync(path, 'utf8');
  if (!original.includes(m.from))
    return `NOT APPLIED  ${m.name} (code changed; update this script)`;
  writeFileSync(path, original.replace(m.from, m.to));
  try {
    const evalFails = fails('node packages/triage/scripts/eval.ts');
    const testsFail = fails(
      'npx vitest run --project packages packages/triage --coverage.enabled=false',
    );
    return `${evalFails || testsFail ? 'CAUGHT' : 'MISSED'}  ${m.name}`;
  } finally {
    writeFileSync(path, original);
  }
}

const rows = mutations().map(check);
process.stdout.write(`${rows.join('\n')}\n`);
const caught = rows.filter((r) => r.startsWith('CAUGHT')).length;
process.stdout.write(`\n${caught}/${rows.length} mutations caught\n`);
process.exitCode = caught === rows.length ? 0 : 1;
