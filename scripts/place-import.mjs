// Turns every captured section (fixtures/index.json, read through lib/parse.mjs) and every section of the demo page
// (app/src/demo-data.js) into a PortableDoc place section: a wide frame of 24 columns, the reference, and a compact
// frame of 8, pinned as imported. Areas are [rowStart, colStart, rowEnd, colEnd] in content columns (the gutter track
// removed: lines 1..25 wide, 1..9 compact); a block reaching a gutter is clamped to the content and marked bleed: true.
// A place holds the blocks one source block became, and the section's blocks run in wide reading order.
// Demo text becomes heading and paragraph blocks; anything else, and every fixture block (CSS only), a placeholder.
// Prints "imported N of M sections" and each section it could not import; exits 1 when there is no captured section,
// M is 0, or any section fails.
// Usage: node scripts/place-import.mjs [--out <dir>] [--fixtures <index.json>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSectionCss } from './lib/parse.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const COLS = { wide: 24, compact: 8 };
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => e[0] !== '#' || e === '#39'
  ? ENTITIES[e.toLowerCase()] ?? m
  : String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)));

// The inline runs of one element's inner HTML: strong/b, em/i and a links become marks; <br> a line break.
function inlineOf(html) {
  const runs = [], marks = [];
  for (const [, close, tag, attrs, text] of html.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)) {
    if (text !== undefined) {
      const value = decode(text);
      const last = runs.at(-1);
      if (last && JSON.stringify(last.marks) === JSON.stringify(marks)) last.value += value;
      else runs.push({ type: 'text', value, marks: [...marks] });
      continue;
    }
    const t = tag.toLowerCase();
    if (t === 'br') { runs.push({ type: 'text', value: '\n', marks: [...marks] }); continue; }
    const mark = t === 'strong' || t === 'b' ? 'strong' : t === 'em' || t === 'i' ? 'em'
      : t === 'a' ? { type: 'link', href: decode(attrs.match(/href="([^"]*)"/)?.[1] ?? '') } : null;
    if (!mark) continue;
    if (!close) { marks.push(mark); continue; }
    const kind = typeof mark === 'string' ? mark : 'link';
    const at = marks.findLastIndex((m) => (typeof m === 'string' ? m : 'link') === kind);
    if (at >= 0) marks.splice(at, 1);
  }
  return runs;
}

// One demo text block's HTML as PortableDoc blocks: h1-h4 headings, p paragraphs, anything else a placeholder.
export function htmlToBlocks(html, id) {
  const out = [];
  for (const [, tag, inner] of html.matchAll(/<(\w+)[^>]*>([\s\S]*?)<\/\1>/g)) {
    const t = tag.toLowerCase();
    const bid = out.length ? `${id}~${out.length + 1}` : id;
    if (/^h[1-4]$/.test(t)) out.push({ type: 'heading', id: bid, level: +t[1], inline: inlineOf(inner) });
    else if (t === 'p') out.push({ type: 'paragraph', id: bid, inline: inlineOf(inner) });
    else out.push({ type: 'placeholder', id: bid, of: t });
  }
  return out.length ? out : [{ type: 'placeholder', id, of: 'text' }];
}

// A grid-area in the full grid (gutter tracks at line 1 and cols + 2) as content columns, and whether it bleeds.
function place(area, cols) {
  const [r1, c1, r2, c2] = area;
  const bleed = c1 <= 1 || c2 >= cols + 3;
  const start = Math.min(Math.max(c1 - 1, 1), cols);
  const end = Math.max(Math.min(c2 - 1, cols + 1), start + 1);
  return { area: [r1, start, r2, end], ...(bleed && { bleed: true }) };
}

// One parsed or demo section, with blocks as { id, layout: { mobile, desktop }, blocks: [PortableDoc] }.
export function toPlaceSection(section, blocksOf) {
  for (const b of section.blocks) {
    if (!b.layout?.desktop) throw new Error(`block ${b.id} has no wide place`);
    if (!b.layout?.mobile) throw new Error(`block ${b.id} has no compact place`);
  }
  const order = [...section.blocks].sort((a, b) => {
    const x = a.layout.desktop, y = b.layout.desktop;
    return x.area[0] - y.area[0] || x.area[1] - y.area[1] || x.z - y.z;
  });
  const blocks = [], wide = [], compact = [];
  for (const b of order) {
    const made = blocksOf(b);
    blocks.push(...made);
    const ids = made.map((m) => m.id);
    wide.push({ blocks: ids, ...place(b.layout.desktop.area, COLS.wide), z: b.layout.desktop.z });
    compact.push({ blocks: ids, ...place(b.layout.mobile.area, COLS.compact), z: b.layout.mobile.z });
  }
  return {
    type: 'section',
    id: section.id,
    layout: {
      mode: 'place',
      grid: { row: 'token:row.m', gap: 'token:gap.m' },
      frames: {
        wide: { cols: COLS.wide, ref: true, rows: section.rows?.desktop ?? null, places: wide },
        compact: { cols: COLS.compact, pin: { by: 'import', reason: 'imported phone layout' }, rows: section.rows?.mobile ?? null, places: compact },
      },
    },
    blocks,
  };
}

const demoBlocks = (b) => b.html ? htmlToBlocks(b.html, b.id) : [{ type: 'placeholder', id: b.id, of: b.type }];
const fixtureBlocks = (b) => [{ type: 'placeholder', id: b.id }];

async function main(argv) {
  const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
  const out = opt('--out');
  const indexFile = path.resolve(opt('--fixtures') ?? path.join(root, 'fixtures', 'index.json'));
  const jobs = [];
  let index = [];
  try { index = JSON.parse(fs.readFileSync(indexFile, 'utf8')); if (!Array.isArray(index)) throw new Error('not a list'); } catch (e) { index = []; jobs.push({ name: path.basename(indexFile), fail: `cannot read the fixtures index (${e.message})` }); }
  for (const e of index) {
    const name = path.basename(e.file, '.css');
    jobs.push({ name, make: () => {
      const s = parseSectionCss(fs.readFileSync(path.join(path.dirname(indexFile), e.file), 'utf8'));
      if (!s) throw new Error('no Fluid Engine section in the file');
      return toPlaceSection(s, fixtureBlocks);
    } });
  }
  const { DEMO } = await import(new URL('../app/src/demo-data.js', import.meta.url));
  for (const s of DEMO.sections) jobs.push({ name: `demo--${s.id}`, make: () => toPlaceSection(s, demoBlocks) });

  // A file two index rows name (one section on two pages) is written once per row: name, name-2, ...
  const seen = new Map();
  for (const j of jobs) { const n = (seen.get(j.name) ?? 0) + 1; seen.set(j.name, n); if (n > 1) j.name += `-${n}`; }
  const failed = [];
  let imported = 0;
  if (out) fs.mkdirSync(out, { recursive: true });
  for (const j of jobs) {
    try {
      if (j.fail) throw new Error(j.fail);
      const section = j.make();
      if (out) fs.writeFileSync(path.join(out, `${j.name}.json`), JSON.stringify(section, null, 2) + '\n');
      imported++;
    } catch (e) { failed.push(`${j.name}: ${e.message}`); }
  }
  const total = jobs.filter((j) => !j.fail).length;
  console.log(`imported ${imported} of ${total} sections`);
  if (!index.length) failed.push(`${path.relative(process.cwd(), indexFile) || indexFile}: no captured section`);
  for (const f of failed) console.log(`  not imported: ${f}`);
  return total && !failed.length ? 0 : 1;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
