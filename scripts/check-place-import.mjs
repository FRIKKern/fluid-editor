// Cases for scripts/place-import.mjs: today's fixtures and the demo page import whole, each as a place section with
// both frames pinned and areas inside the content columns; an empty fixtures index exits 1; a demo heading imports
// as a level 1 heading with its words, and strong, em and a link become marks. Writes only under the OS temp folder.
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { htmlToBlocks } from './place-import.mjs';
import { DEMO } from '../app/src/demo-data.js';

const script = new URL('./place-import.mjs', import.meta.url).pathname;
const fixtures = JSON.parse(readFileSync(new URL('../fixtures/index.json', import.meta.url), 'utf8'));
const dir = mkdtempSync(join(tmpdir(), 'check-place-import-'));
const run = (...args) => { const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 60000 }); return { code: r.status, out: r.stdout + r.stderr }; };

let pass = 0, total = 0;
const add = (what, ok, detail) => { total++; if (ok) pass++; console.log(`${what.padEnd(64)} ${ok ? 'ok' : `FAIL ${String(detail).slice(0, 600)}`}`); };
try {
  const m = fixtures.length + DEMO.sections.length;
  const out = join(dir, 'out');
  let r = run('--out', out);
  add(`fixtures and demo import whole (${m} of ${m})`, m > DEMO.sections.length && r.code === 0 && r.out.includes(`imported ${m} of ${m} sections`), r.out);

  const files = readdirSync(out);
  add('one JSON per section', files.length === m, files.length);
  const bad = [];
  for (const f of files) {
    const s = JSON.parse(readFileSync(join(out, f), 'utf8'));
    const { wide, compact } = s.layout?.frames ?? {};
    const ids = s.blocks.map((b) => b.id);
    const placed = (wide?.places ?? []).flatMap((p) => p.blocks);
    const inside = (fr, cols) => fr.places.every((p) => p.area[1] >= 1 && p.area[3] <= cols + 1 && p.area[1] < p.area[3]);
    if (s.type !== 'section' || s.layout.mode !== 'place' || wide?.cols !== 24 || wide.ref !== true || compact?.cols !== 8
      || compact.pin?.by !== 'import' || !inside(wide, 24) || !inside(compact, 8)
      || JSON.stringify(placed) !== JSON.stringify(ids)
      || JSON.stringify(compact.places.flatMap((p) => p.blocks)) !== JSON.stringify(ids)) bad.push(f);
  }
  add('each has both frames pinned, content areas, wide reading order', files.length && !bad.length, bad.slice(0, 5).join(', ') || 'no files');

  const demo = JSON.parse(readFileSync(join(out, `demo--${DEMO.sections[0].id}.json`), 'utf8'));
  const h = demo.blocks.find((b) => b.type === 'heading');
  add('a demo heading imports as heading level 1 with its words', h?.type === 'heading' && h.level === 1
    && h.inline.map((t) => t.value).join('') === 'How Fluid Engine works', JSON.stringify(h));
  const fixture = files.filter((f) => !f.startsWith('demo--')).map((f) => JSON.parse(readFileSync(join(out, f), 'utf8'))).find((s) => s.blocks.length);
  add('a fixture block is a placeholder by id', fixture?.blocks.every((b) => b.type === 'placeholder' && b.id), JSON.stringify(fixture?.blocks[0]));

  const [p] = htmlToBlocks('<p>a <strong>b <em>c</em></strong> <a href="/x?y=1&amp;z=2">d</a>&amp;</p>', 'p1');
  add('strong, em and a link become marks', JSON.stringify(p) === JSON.stringify({ type: 'paragraph', id: 'p1', inline: [
    { type: 'text', value: 'a ', marks: [] },
    { type: 'text', value: 'b ', marks: ['strong'] },
    { type: 'text', value: 'c', marks: ['strong', 'em'] },
    { type: 'text', value: ' ', marks: [] },
    { type: 'text', value: 'd', marks: [{ type: 'link', href: '/x?y=1&z=2' }] },
    { type: 'text', value: '&', marks: [] },
  ] }), JSON.stringify(p));
  add('anything else becomes a placeholder naming its type', JSON.stringify(htmlToBlocks('<ul><li>x</li></ul>', 'u')) === JSON.stringify([{ type: 'placeholder', id: 'u', of: 'ul' }]), '');

  const empty = join(dir, 'index.json');
  writeFileSync(empty, '[]\n');
  r = run('--fixtures', empty);
  add('an empty fixtures index exits 1', r.code === 1 && /no captured section/.test(r.out), `exit ${r.code}: ${r.out}`);
} catch (e) {
  add('the cases ran', false, e.stack);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(`check-place-import: ${pass} of ${total}`);
if (!total || pass !== total) process.exit(1);
