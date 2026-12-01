// Every app/src module parses as ESM (node --check), so a module that cannot load, such as editor.js
// importing a name it also declares, turns npm run check red and names the file. The guard first
// proves itself on a planted duplicate import in a temp folder.
// Usage: node scripts/check-parse.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = join(root, 'app', 'src');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []);

// node --check one file; .js under this repo is ESM ("type": "module"), the planted files are .mjs.
const parse = (file) => new Promise((done) => {
  const p = spawn(process.execPath, ['--check', file], { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = '';
  p.stderr.on('data', (d) => { err += d; });
  p.on('close', (code) => done({ file, ok: code === 0, err: err.trim().split('\n').slice(0, 5).join('\n') }));
});
const pool = async (files, n = 8) => {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < files.length) { const k = i++; out[k] = await parse(files[k]); } }));
  return out;
};

const errors = [];
// The guard itself: a duplicate import name fails, the same module without it passes.
const tmp = mkdtempSync(join(tmpdir(), 'check-parse-'));
const bad = join(tmp, 'bad.mjs'), good = join(tmp, 'good.mjs');
writeFileSync(bad, "import { boxOf } from './good.mjs';\nexport function boxOf() { return 1; }\n");
writeFileSync(good, 'export function boxOf() { return 1; }\n');
const [b, g] = await pool([bad, good]);
rmSync(tmp, { recursive: true, force: true });
if (b.ok) errors.push('the guard itself: a duplicate import name parsed');
if (!g.ok) errors.push(`the guard itself: a clean module failed (${g.err})`);

const files = walk(src).sort();
if (!files.length) errors.push('no app/src/*.js module found');
for (const r of await pool(files)) if (!r.ok) errors.push(`${relative(root, r.file)} does not parse:\n${r.err}`);

for (const e of errors) console.log(`parse DIFF ${e}`);
console.log(`check-parse: ${files.length} app/src modules, ${errors.length} failing`);
process.exit(errors.length ? 1 : 0);
