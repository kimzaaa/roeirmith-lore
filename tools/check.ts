// Checks the lore files for mistakes (bad YAML, unknown types, broken links).
// Run: npm run check

import path from 'node:path';
import { loadLore } from './lore.ts';

const data = loadLore(path.resolve(import.meta.dirname, '..', 'lore'));
const q = data.questions;
console.log(
  `Entities: ${data.entities.length} | Design notes: ${data.design.length} | Questions: ${q.next.length} next, ${q.answered.length} answered, ${q.parked.length} parked`,
);
if (data.warnings.length) {
  console.log(`\n${data.warnings.length} problem(s):`);
  for (const w of data.warnings) console.log(`  - ${w}`);
  process.exit(1);
}
console.log('Lore OK');
