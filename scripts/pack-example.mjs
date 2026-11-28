// Build the checkout and give an example a stable local tarball filename.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const example = resolve(process.cwd());
const root = fileURLToPath(new URL('../', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'amsal-pack-'));
try {
  execFileSync('npm', ['run', 'build:lib'], { cwd: root, stdio: 'inherit' });
  const result = execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', temp], { cwd: root, encoding: 'utf8' });
  copyFileSync(join(temp, JSON.parse(result)[0].filename), join(example, 'amsal-avatars.tgz'));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
