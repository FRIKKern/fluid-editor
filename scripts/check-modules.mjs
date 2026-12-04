// Every app/src module parses as ESM (node --check), so an editor that cannot load is red here:
// an import named twice, or a name both imported and declared, is a SyntaxError before any code runs.
// Parse only: nothing is run, so a module that needs a browser still passes. No module to check fails.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = path.join(root, 'app', 'src');
const files = fs.readdirSync(src, { recursive: true }).map(String).filter((f) => f.endsWith('.js')).sort();
if (!files.length) {
  console.error('check-modules: no app/src/*.js module to check');
  process.exit(1);
}

const parse = (file) => new Promise((resolve) => {
  // package.json is "type": "module", so node --check reads each .js as ESM.
  execFile(process.execPath, ['--check', path.join(src, file)], (err, _out, stderr) => {
    if (!err) return resolve(null);
    const lines = String(stderr).split('\n').map((l) => l.trim()).filter(Boolean);
    const line = lines.map((l) => l.match(/:(\d+)$/)?.[1]).find(Boolean);
    const why = lines.find((l) => /^\w*Error\b/.test(l)) ?? err.message;
    resolve(`app/src/${file}: ${why}${line ? ` (line ${line})` : ''}`);
  });
});

const errors = [];
const queue = [...files];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) {
    const error = await parse(queue.shift());
    if (error) errors.push(error);
  }
}));

if (errors.length) {
  for (const e of errors.sort()) console.error(`check-modules: ${e}`);
  console.error(`check-modules: ${errors.length} of ${files.length} app/src modules do not parse`);
  process.exit(1);
}
console.log(`check-modules: ${files.length} app/src modules parse`);
