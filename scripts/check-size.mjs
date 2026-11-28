// Fails when the published JavaScript grows past its budget (gzipped), so size creep is caught
// in review instead of by users. Run after `pnpm build:lib`.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const lib = fileURLToPath(new URL('../lib', import.meta.url));
/** Budgets in gzipped bytes: everything shipped, and the largest single file (the engine). */
const BUDGET = { total: 75_000, largest: 50_000 };

const files = readdirSync(lib).filter((f) => f.endsWith('.js'));
if (!files.length) {
  console.error('lib/ has no JavaScript: run `pnpm build:lib` first.');
  process.exit(1);
}
const sizes = files.map((f) => ({ file: f, gzip: gzipSync(readFileSync(join(lib, f))).length })).sort((a, b) => b.gzip - a.gzip);
const total = sizes.reduce((n, s) => n + s.gzip, 0);
const kb = (n) => `${(n / 1000).toFixed(1)} kB`;
for (const s of sizes) console.log(`${kb(s.gzip).padStart(9)}  ${s.file}`);
console.log(`${kb(total).padStart(9)}  total (budget ${kb(BUDGET.total)}, largest file budget ${kb(BUDGET.largest)})`);

const problems = [];
if (total > BUDGET.total) problems.push(`the package is ${kb(total)} gzipped, over its ${kb(BUDGET.total)} budget`);
if (sizes[0].gzip > BUDGET.largest) problems.push(`${sizes[0].file} is ${kb(sizes[0].gzip)} gzipped, over the ${kb(BUDGET.largest)} budget`);
if (problems.length) {
  console.error(`\nSize check failed: ${problems.join('; ')}.`);
  process.exit(1);
}
