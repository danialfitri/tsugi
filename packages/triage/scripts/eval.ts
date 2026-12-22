import { readFileSync } from 'node:fs';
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

let failures = 0;
let underTriaged = 0;

function report(id: string, ok: boolean, under: boolean, want: string, got: string) {
  if (!ok) failures++;
  const mark = ok ? 'ok   ' : under ? 'UNDER' : 'over ';
  console.log(`${mark} ${id.padEnd(26)} expected ${want.padEnd(13)} got ${got}`);
}

console.log('Tuning scenarios (exact level)');
const tuning = read<Scenario>('scenarios.json');
for (const s of tuning) {
  const { textLevel: level } = triage({ text: s.input, ...(s.answers && { answers: s.answers }) });
  const under = LEVEL_RANK[level] < LEVEL_RANK[s.expected];
  if (under && s.dangerous) underTriaged++;
  report(s.id, level === s.expected, under, s.expected, level);
}

let heldOutCount = 0;
for (const file of HELD_OUT_FILES) {
  console.log(`\nHeld out: ${file} (level range)`);
  for (const c of read<HeldOutCase>(file)) {
    heldOutCount++;
    const { textLevel: level } = triage({ text: c.input });
    const under = LEVEL_RANK[level] < LEVEL_RANK[c.min];
    if (under && c.dangerous) underTriaged++;
    report(c.id, heldOutPasses(c, level), under, c.max ? `${c.min}..${c.max}` : `${c.min}+`, level);
  }
}

const total = tuning.length + heldOutCount;
console.log(`\n${total} cases, ${total - failures} pass, ${underTriaged} dangerous under-triaged.`);
if (failures > 0 || underTriaged > 0) process.exitCode = 1;
