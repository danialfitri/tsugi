import { readFileSync } from 'node:fs';
import { type Answer, type TriageLevel, triage } from '../src/index.ts';

interface Scenario {
  id: string;
  input: string;
  expected: TriageLevel;
  dangerous: boolean;
  answers?: Record<string, Answer>;
}

const RANK: Record<TriageLevel, number> = { stop: 3, soon: 2, monitor: 1 };
const { scenarios } = JSON.parse(
  readFileSync(new URL('../eval/scenarios.json', import.meta.url), 'utf8'),
) as { scenarios: Scenario[] };

let failures = 0;
let underTriaged = 0;
for (const s of scenarios) {
  const { level } = triage({ text: s.input, ...(s.answers && { answers: s.answers }) });
  const under = RANK[level] < RANK[s.expected];
  if (level !== s.expected) failures++;
  if (under && s.dangerous) underTriaged++;
  const mark = level === s.expected ? 'ok  ' : under ? 'UNDER' : 'over';
  console.log(`${mark} ${s.id.padEnd(26)} expected ${s.expected.padEnd(7)} got ${level}`);
}
console.log(
  `\n${scenarios.length} scenarios, ${scenarios.length - failures} match, ${underTriaged} dangerous under-triaged.`,
);
if (failures > 0 || underTriaged > 0) process.exitCode = 1;
