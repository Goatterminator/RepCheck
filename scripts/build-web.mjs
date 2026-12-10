// Copies the static web app into www/ (Capacitor's webDir). No bundling needed.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
const ENTRIES = ['index.html', 'manifest.json', 'service-worker.js', 'css', 'js', 'icons'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const e of ENTRIES) {
  const src = join(root, e);
  if (!existsSync(src)) throw new Error(`Hiányzik: ${e}`);
  cpSync(src, join(out, e), { recursive: true });
}
console.log('www/ kész:', ENTRIES.join(', '));
