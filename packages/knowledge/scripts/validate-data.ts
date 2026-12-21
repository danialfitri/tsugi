import { validate } from '@tsugi/schema';
import { KnowledgeFile, rawGenericSchedules } from '../src/index.ts';

const result = validate(KnowledgeFile, rawGenericSchedules);

if (result.ok) {
  console.log(`generic-schedules.json is valid (${result.value.items.length} items).`);
} else {
  console.error('generic-schedules.json has problems:');
  for (const error of result.errors) console.error(`  - ${error}`);
  process.exitCode = 1;
}
