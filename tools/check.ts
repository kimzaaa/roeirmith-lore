// Checks the lore files for mistakes (bad YAML, unknown types, broken links).
// Run: npm run check

import path from 'node:path';
import { loadLore } from './lore.ts';

const data = loadLore(path.resolve(import.meta.dirname, '..', 'lore'));
const q = data.questions;
console.log(
  `Entities: ${data.entities.length} | Design notes: ${data.design.length} | Questions: ${q.next.length} next, ${q.answered.length} answered, ${q.parked.length} parked`,
);
for (const p of data.projects) {
  const own = data.entities.filter((e) => e.projects.includes(p.slug)).length;
  console.log(`Project: ${p.name} [${p.status}] — ${own} own entries`);
}
const bar = (p: number) => '#'.repeat(Math.round(p / 5)).padEnd(20, '.');
for (const g of data.progress) {
  console.log(`\n${g.title}${g.projects.length ? ` (${g.projects.join(', ')})` : ''}: [${bar(g.percent)}] ${g.percent}% (${g.done}/${g.total} items done)`);
  const missing = g.sections.flatMap((s) => s.items).filter((i) => i.state !== 'done');
  for (const i of missing.slice(0, 6)) {
    const extra = i.parked.length ? ` [parked: ${i.parked.join(', ')}]` : '';
    console.log(`  - ${i.text}${extra}`);
  }
  if (missing.length > 6) console.log(`  … and ${missing.length - 6} more`);
}
if (data.warnings.length) {
  console.log(`\n${data.warnings.length} problem(s):`);
  for (const w of data.warnings) console.log(`  - ${w}`);
  process.exit(1);
}
console.log('Lore OK');
