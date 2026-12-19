// Keep raw captures out of Git (O3), no conflict markers in any text file Git knows, every finding
// parses, no finding names the trial site or holds an SVG path string (O2: measurements and labels only), and UNREAD's
// counts match its rows and each row names known items, a known state and a yes/no safeRead.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { findingJson } from './oracle/finding-json.mjs';

const ROOT = new URL('..', import.meta.url);
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|mp4|webm)$/i;

const rawFixture = (path) => /^fixtures\/raw(?:\/|$)/i.test(path);
const MARKER = /^(<{7}|>{7})/m;
const PATH_DATA = /<path\b|\bd=["']|(?:^|[^A-Za-z])[Mm]\s*-?[\d.]+[ ,]+-?[\d.]+\s*[LlCcQqAaZzHhVvSsTtMm-]/;

// The strings in a parsed finding, keys left out: a key named d is often a letter, as in CAP-FORMSUBS and CAP-U5CRAWL.
function* strings(v) {
  if (typeof v === 'string') yield v;
  else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* strings(x);
}
const hasPath = (json) => [...strings(json)].some((s) => PATH_DATA.test(s));

function staleCounts(unread) {
  const rows = unread.entries, by = (key, value) => rows.filter((e) => e[key] === value).length;
  const want = { total: rows.length, yes: by('safeRead', 'yes'), no: by('safeRead', 'no'), read: by('state', 'read'), notPressed: by('state', 'notPressed'), open: by('state', 'open') };
  const seen = unread.counts || {};
  return [...new Set([...Object.keys(want), ...Object.keys(seen)])].filter((k) => seen[k] !== want[k]).map((k) => `${k}: says ${seen[k]}, rows give ${want[k]}`);
}

const ITEMS = new Set(JSON.parse(readFileSync(new URL('parity/items.json', ROOT), 'utf8')).map((i) => i.id));
const STATES = ['read', 'notPressed', 'open'], SAFE = ['yes', 'no'];

// An entry's item may be a comma list, as in "T12, U5"; each part must be an item in parity/items.json.
function badEntries(unread, items = ITEMS) {
  const out = [];
  (unread.entries || []).forEach((e, i) => {
    const at = `entry ${i + 1} (${e.what ?? 'no what'})`;
    for (const id of String(e.item ?? '').split(',').map((s) => s.trim())) if (!items.has(id)) out.push(`${at}: item "${id}" is not in parity/items.json`);
    if (!STATES.includes(e.state)) out.push(`${at}: state "${e.state}" is not one of ${STATES.join(', ')}`);
    if (!SAFE.includes(e.safeRead)) out.push(`${at}: safeRead "${e.safeRead}" is not yes or no`);
  });
  return out;
}

const fails = [];

// Proof that each guard can fail, on planted text. The marker is built here, so this file holds none.
const planted = `a\n${'<'.repeat(7)} HEAD\nb\n`;
const proof = (name, ok) => { if (!ok) fails.push(`the guard itself: ${name}`); };
proof('raw captures stay local', rawFixture('fixtures/raw/site.html') && rawFixture('fixtures/raw/sub/site.json'));
proof('other fixture paths pass', !rawFixture('fixtures/raw-data.css') && !rawFixture('fixtures/css/site.css'));
proof('a marker at a line start', MARKER.test(planted));
proof('a marker inside a line is fine', !MARKER.test(`x ${'<'.repeat(7)} y`));
proof('path data', hasPath({ a: ['M171,0 H334 A8,8 0 0 1 342,8'] }));
proof('path markup', hasPath({ a: '<path fill="red"/>' }));
proof('a letter d is no path', !hasPath({ d: 'darkAccent' }));
proof('words with numbers are no path', !hasPath({ a: 'left 5, bottom 0, 34 by 0', b: 'zoom. 5 gives 0.3', c: 'M 12 x 3' }));
proof('stale counts', staleCounts({ counts: { total: 2 }, entries: [{}] }).length > 0);
const known = new Set(['T12', 'U5']), ok = { item: 'T12, U5', state: 'read', safeRead: 'yes' };
proof('a known comma list passes', badEntries({ entries: [ok] }, known).length === 0);
proof('an unknown item', badEntries({ entries: [{ ...ok, item: 'T12, sweep' }] }, known).length === 1);
proof('an unknown state', badEntries({ entries: [{ ...ok, state: 'done' }] }, known).length === 1);
proof('an unknown safeRead', badEntries({ entries: [{ ...ok, safeRead: 'maybe' }] }, known).length === 1);

// JSON.stringify escapes the quotes around href values. Redaction must leave those escapes intact.
const html = '<a href="https://trial.sqsp.example/edit">Trial</a> <a href="http://example.invalid/help">Help</a>';
const expectedHtml = '<a href="<url>">Trial</a> <a href="<http>example.invalid/help">Help</a>';
const capture = findingJson({ reads: { link: { html } } });
try {
  proof('capture redacts href targets and preserves the HTML', JSON.parse(capture).reads?.link?.html === expectedHtml);
} catch (e) {
  fails.push(`capture redaction wrote invalid JSON for quoted hrefs: ${e.message}`);
}

// .gitignore hides local captures, but a force-added page still appears in the index.
const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
for (const path of listed) {
  if (rawFixture(path)) {
    fails.push('O3: keep fixtures/raw/ out of Git. Commit extracted fixtures only.');
    continue;
  }
  const u = new URL(path, ROOT);
  if (BINARY.test(path) || !existsSync(u)) continue;
  const buf = readFileSync(u);
  if (buf.includes(0)) continue; // binary without a known extension
  if (MARKER.test(buf.toString('utf8'))) fails.push(`conflict marker: ${path}`);
}

const FINDINGS = new URL('parity/findings/', ROOT);
let count = 0;
for (const name of readdirSync(FINDINGS).filter((n) => n.endsWith('.json'))) {
  count++;
  const text = readFileSync(new URL(name, FINDINGS), 'utf8');
  if (text.includes('squarespace.com')) fails.push(`names the trial site: parity/findings/${name}: findings hold a path, no URL`);
  let json;
  try { json = JSON.parse(text); } catch (e) { fails.push(`does not parse: parity/findings/${name}: ${e.message}`); continue; }
  if (hasPath(json)) fails.push(`SVG path string (O2): parity/findings/${name}: keep numbers and labels`);
  if (name === 'UNREAD.json') {
    for (const c of staleCounts(json)) fails.push(`UNREAD.json counts, ${c}`);
    for (const c of badEntries(json)) fails.push(`UNREAD.json ${c}`);
  }
}

for (const f of fails) console.log(f);
console.log(fails.length ? `check-findings: ${fails.length} failed` : `findings ok: ${count} files, no raw fixtures in Git, no markers, no path strings`);
process.exit(fails.length ? 1 : 0);
