// Doc rules from QUALITY.md: README stays at or under 80 lines, every relative
// link in a tracked Markdown file points at a file that exists (and, for a
// #anchor into Markdown, at a heading there), every table row has as many cells
// as its header, the generated pictures and PARITY.md match parity/items.json,
// every scripts/check-*.mjs runs in npm run check and is named in QUALITY.md,
// and README's plain-Node guard count equals the checks npm run check runs.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.md'], { cwd: root, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
const errors = [];
const stripCode = (text) => text.replace(/```[\s\S]*?```/g, '');

// Heading anchors as GitHub makes them: inline markup dropped, lower case,
// punctuation dropped, spaces to -, repeats suffixed -1, -2.
function anchorsIn(markdown) {
  const seen = new Map();
  const anchors = new Set();
  for (const [, raw] of stripCode(markdown).matchAll(/^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/gm)) {
    const text = raw.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, '').replace(/[`*~]/g, '');
    const base = text.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-');
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    anchors.add(n ? `${base}-${n}` : base);
  }
  return anchors;
}
const anchorCache = new Map();
function anchorsOf(abs) {
  if (!anchorCache.has(abs)) anchorCache.set(abs, anchorsIn(fs.readFileSync(abs, 'utf8')));
  return anchorCache.get(abs);
}

// Link errors in one file's text; exists and anchors are passed in so the proofs below can plant them.
function linkErrors(file, markdown, exists = fs.existsSync, anchors = anchorsOf) {
  const out = [];
  for (const [, target] of stripCode(markdown).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:)/.test(target)) continue;
    const [rel, anchor] = target.split('#');
    const abs = rel ? path.join(root, path.dirname(file), rel) : path.join(root, file);
    if (!exists(abs)) out.push(`${file}: broken link ${target}`);
    else if (anchor && /\.md$/i.test(abs) && !anchors(abs).has(decodeURIComponent(anchor).toLowerCase())) out.push(`${file}: no heading for ${target}`);
  }
  return out;
}

const readmeLines = fs.readFileSync(path.join(root, 'README.md'), 'utf8').trimEnd().split('\n').length;
if (readmeLines > 80) errors.push(`README.md: ${readmeLines} lines, cap is 80`);

for (const file of files) errors.push(...linkErrors(file, fs.readFileSync(path.join(root, file), 'utf8')));

// Table rows: cells split on pipes that are not escaped (\\|), outer pipes
// dropped; fenced code is skipped, so line numbers stay true.
const cellsOf = (line) => line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).length;
const delimiter = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
function tableErrors(file, markdown) {
  const out = [];
  const lines = markdown.split('\n');
  let fence = null;
  let header = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (mark && (!fence || mark[1][0] === fence[0] && mark[1].length >= fence.length)) { fence = fence ? null : mark[1]; header = 0; continue; }
    if (fence) continue;
    if (header) {
      if (!line.includes('|') || !line.trim()) header = 0;
      else if (cellsOf(line) !== header) out.push(`${file}:${i + 1}: table row has ${cellsOf(line)} cells, header has ${header}`);
    } else if (line.includes('|') && i + 1 < lines.length && lines[i + 1].includes('-') && delimiter.test(lines[i + 1])) {
      header = cellsOf(line);
      if (cellsOf(lines[i + 1]) !== header) out.push(`${file}:${i + 2}: table delimiter has ${cellsOf(lines[i + 1])} cells, header has ${header}`);
      i++;
    }
  }
  return out;
}
for (const file of files) errors.push(...tableErrors(file, fs.readFileSync(path.join(root, file), 'utf8')));

// Proof that the link and table rules can fail, on planted Markdown held in memory.
const proof = (name, ok) => { if (!ok) errors.push(`the guard itself: ${name}`); };
const plantedQuality = anchorsIn('# Quality\n\n## Gate A: `fast` checks\n\n```\n# not a heading\n```\n');
const plantedLinks = (target) => linkErrors('README.md', `see [it](${target})`, () => true, () => plantedQuality);
proof('a #anchor with no heading fails', plantedLinks('QUALITY.md#nope').length === 1);
proof('a real heading\'s anchor passes', plantedLinks('QUALITY.md#gate-a-fast-checks').length === 0);
proof('a heading inside fenced code is no anchor', plantedLinks('QUALITY.md#not-a-heading').length === 1);
proof('a two-cell row under three columns fails', tableErrors('t.md', '| a | b | c |\n|---|---|---|\n| 1 | 2 | 3 |\n| 1 | 2 |\n').length === 1);
proof('a full row and an escaped pipe pass', tableErrors('t.md', '| a | b | c |\n|---|---|---|\n| 1 | 2 \\| x | 3 |\n').length === 0);

// Every scripts/check-*.mjs runs in `npm run check` and is named in QUALITY.md,
// and README's guard count equals the chain's length, so a new guard can't be
// left out of the chain or the docs.
const chain = [...JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts.check.matchAll(/node scripts\/(check-[\w-]+)\.mjs/g)].map((m) => m[1]);
const quality = fs.readFileSync(path.join(root, 'QUALITY.md'), 'utf8');
for (const name of fs.readdirSync(path.join(root, 'scripts')).filter((f) => /^check-.*\.mjs$/.test(f)).map((f) => f.slice(0, -4)).sort()) {
  if (!chain.includes(name)) errors.push(`package.json: scripts/${name}.mjs is not in npm run check`);
  if (!new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(quality)) errors.push(`QUALITY.md: never names ${name}`);
}
const guards = fs.readFileSync(path.join(root, 'README.md'), 'utf8').match(/(\d+) plain-Node guards/);
if (!guards) errors.push('README.md: no "N plain-Node guards" count');
else if (Number(guards[1]) !== chain.length) errors.push(`README.md: says ${guards[1]} plain-Node guards, npm run check runs ${chain.length}`);

// On a push to main, housekeeping regenerates these from the same push, so drift
// there is a warning, not a red main. Pull requests and local runs still fail.
const pushToMain = process.env.GITHUB_EVENT_NAME === 'push' && process.env.GITHUB_REF === 'refs/heads/main';
const generated = ['docs/images/parity.svg', 'docs/PARITY.md', 'docs/KNOWN-MISSES.md'];
const before = generated.map((f) => (fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8') : ''));
execFileSync(process.execPath, ['scripts/generate-parity.mjs'], { cwd: root, stdio: 'ignore' });
generated.forEach((f, i) => {
  if (fs.readFileSync(path.join(root, f), 'utf8') === before[i]) return;
  if (pushToMain) console.warn(`::warning::${f}: out of date with parity/items.json; housekeeping refreshes it`);
  else errors.push(`${f}: was out of date with parity/items.json (now regenerated, commit it)`);
});

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`docs ok: ${files.length} files, README ${readmeLines} lines`);
