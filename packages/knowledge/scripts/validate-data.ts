import { validate } from '@tsugi/schema';
import type { z } from 'zod';
import { ExplainerFile, KnowledgeFile, rawExplainers, rawGenericSchedules } from '../src/index.ts';

function check(name: string, schema: z.ZodType, raw: unknown, count: (v: never) => string) {
  const result = validate(schema, raw);
  if (result.ok) {
    console.log(`${name} is valid (${count(result.value as never)}).`);
    return;
  }
  console.error(`${name} has problems:`);
  for (const error of result.errors) console.error(`  - ${error}`);
  process.exitCode = 1;
}

check(
  'generic-schedules.json',
  KnowledgeFile,
  rawGenericSchedules,
  (v: KnowledgeFile) => `${v.items.length} items`,
);
check(
  'explainers.json',
  ExplainerFile,
  rawExplainers,
  (v: ExplainerFile) => `${v.entries.length} entries`,
);
