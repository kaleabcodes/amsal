// Stages the npm package in .npm-package/ for publishing: the built files plus a package.json
// without the fields that only matter inside this repo (dev dependencies, build scripts, the
// package manager pin). Run `pnpm build:lib` first; publish with `npm publish .npm-package`.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, '.npm-package');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

if (!existsSync(join(root, 'lib', 'index.js'))) {
  console.error('lib/ is missing: run `pnpm build:lib` first.');
  process.exit(1);
}

const { devDependencies, scripts, packageManager, ...published } = pkg;
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const entry of pkg.files) cpSync(join(root, entry), join(out, entry), { recursive: true });
writeFileSync(join(out, 'package.json'), `${JSON.stringify(published, null, 2)}\n`);

console.log(`Staged ${pkg.name}@${pkg.version} in .npm-package/ without ${Object.keys(devDependencies ?? {}).length} dev dependencies.`);
