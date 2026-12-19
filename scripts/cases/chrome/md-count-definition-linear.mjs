// scripts/cases/chrome/md-count-definition-linear.mjs: a Markdown text's word count (md-count.js mdWordCount, the Code
// Editor's status line and Page Stats) reads lines ended by \r, U+2028 or U+2029 in linear time. Its definition-line
// pattern /^[ \t]*\[[^\]\n]+\]:.*$/gm has a line start after each of those (the m flag), and its label runs through them,
// so every such line's [ read on to the same next ] or line feed: 40,000 lines of '[a' ended by \r took about 4 s, and
// time grew with the square of the lines. The pattern now looks back and drops a line whose [ an earlier line's [ already
// covers. Main's pattern is put back into a copy of the module (it imports nothing) and both are run on the same texts:
// every count, every match of the two patterns and every logged built-in call is the same. The built-ins are wrapped in a
// child Node only, so this Node is never touched. Fixtures are made up.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const FILE = new URL('../../../app/src/md-count.js', import.meta.url);
const B = '\\', LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
// The two patterns as source text. NEW is built from pieces so this file holds no raw line separator.
const OLD_SRC = String.raw`^[ \t]*\[[^\]\n]+\]:.*$`;
const NEW_SRC = String.raw`^[ \t]*\[(?<!^[ \t]*\[[^\]\n]*?[\r` + `${B}u2028${B}u2029` + String.raw`][ \t]*\[)[^\]\n]+\]:.*$`;
const lit = (src) => `.replace(/${src}/gm, ' ')`;

export default async ({ errors }) => {
  const say = (what) => errors.push(`md-count definition linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const text = readFileSync(FILE, 'utf8');
  const holds = text.split(lit(NEW_SRC)).length - 1, old = text.split(lit(OLD_SRC)).length - 1;
  if (holds !== 1 || old !== 0) say(`md-count.js holds the linear pattern ${holds} times and main's ${old} times, want 1 and 0`);
  const fresh = await import(`${FILE.href}?case=${Date.now()}`);
  const was = await import(`data:text/javascript,${encodeURIComponent(text.split(lit(NEW_SRC)).join(lit(OLD_SRC)))}`);

  // The patterns themselves: the same matches (place and text) on every string, read from the start as replace reads.
  const OLD = () => new RegExp(OLD_SRC, 'gm'), NEW = () => new RegExp(NEW_SRC, 'gm');
  if (NEW().source !== NEW_SRC || NEW().flags !== 'gm') say(`the linear pattern reads ${j(NEW().source)} /${NEW().flags}`);
  const matches = (re, s) => [...s.matchAll(re)].map((m) => [m.index, m[0], m.length]);
  let read = 0, differ = 0;
  const same = (s) => {
    read++;
    const a = matches(OLD(), s), b = matches(NEW(), s);
    const n = was.mdWordCount(s), m = fresh.mdWordCount(s);
    if (j(a) !== j(b) || s.replace(OLD(), ' ') !== s.replace(NEW(), ' ') || n !== m) { if (differ++ < 5) say(`${j(s)}: main ${j(a)} (${n} words), now ${j(b)} (${m} words)`); }
  };
  // Every string of up to 6 characters from these 9, then made-up lines.
  const ALPHA = ['[', ']', ':', ' ', '\n', '\r', LS, PS, 'a'];
  const all = (s, d) => { same(s); if (d) for (const c of ALPHA) all(s + c, d - 1); };
  all('', 6);
  const PARTS = ['[', ']', ':', ' ', '\t', '\n', '\r', '\r\n', LS, PS, 'a', 'b c', '[a', ']:', ']: x', '\r[', `${LS}[`, '```', '<b>', '[x](y)', '[x][y]', '# ', '- '];
  let seed = 20261219;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 40000; i++) { let s = ''; for (let k = 1 + rnd(24); k > 0; k--) s += PARTS[rnd(PARTS.length)]; same(s); }
  if (read !== 597871 + 40000) say(`read ${read} strings, want ${597871 + 40000}`);

  // What main gave, written out, through the module's own exports.
  for (const [t, want] of [
    ['[a]: https://example.test/x\nword', 1], [`[a\rb]: https://example.test/x y`, 0], [`[a\r[b]: x\ry z`, 2], [`x\r[a]: y`, 1],
    [`[a${LS}[b${PS}[c]: d`, 0], [`[a\r[b\rc`, 3], [`  [a\r\t[b]: c\nd`, 1], ['[]: x', 1], [`[a]\r[b]: c`, 1], [`[a]x\r[b]: c`, 2],
  ]) {
    for (const [who, mod] of [['main', was], ['now', fresh]]) if (mod.mdWordCount(t) !== want) say(`${who}: ${j(t)} counts ${mod.mdWordCount(t)} words, want ${want}`);
    if (fresh.countText(t) !== was.countText(t) || fresh.countText(t, 1, t.length) !== was.countText(t, 1, t.length)) say(`countText(${j(t)}) differs from main`);
  }

  // Long texts: the right count, in time that follows the length. Main's took seconds at 40,000 lines.
  const LONG = [['[a then \\r', '[a\r', 1], ['[a then U+2028', `[a${LS}`, 1], ['[a then U+2029', `[a${PS}`, 1], ['[a and x lines by \\r', '[a\rx\r', 2],
    ['spaced [ a by \\r', '  \t[ a \r', 1], ['bare [ by \\r', '[\r', 0], ['[[[[ [ by U+2028', `[[[[ [${LS}`, 0]];
  const timed = (what, t, want, most) => {
    const at = performance.now(), got = fresh.mdWordCount(t), ms = performance.now() - at;
    if (got !== want) say(`${what}: ${got} words, want ${want}`);
    if (ms > most) say(`${what} took ${Math.round(ms)} ms, over ${most} ms`);
    return ms <= most;
  };
  let quick = true;
  for (const [what, line, words] of LONG) quick = timed(`40,000 lines of ${what}`, line.repeat(40000), 40000 * words, 400) && quick;
  // Only once the 40,000 rows are quick (else they have failed already, and main's way would take minutes here).
  if (quick) {
    for (const [what, line, words] of LONG) timed(`400,000 lines of ${what}`, line.repeat(400000), 400000 * words, 2500);
    timed(`one [a, then 200,000 x lines by \\r, then ]: x`, `[a\r${'x\r'.repeat(200000)}]: x`, 0, 1500);
    timed(`200,000 x lines then 200,000 [a by \\r`, 'x\r'.repeat(200000) + '[a\r'.repeat(200000), 400000, 1500);
  }

  // The built-ins in a child Node: loading the module makes the same calls as main's (its one split, and what the
  // loader of a data: module does), and running it makes the same calls, in the same order, on the same texts. Both are
  // loaded the same way, from their text.
  const child = String.raw`
    const log = [];
    let on = true;
    const wrap = (o, k, name) => { const d = Object.getOwnPropertyDescriptor(o, k), f = d.value;
      Object.defineProperty(o, k, { ...d, value: { [name](...a) { if (on) log.push(name + ':' + (this instanceof RegExp ? this.flags + ':' + this.lastIndex : typeof this) + ':' + a.length); return Reflect.apply(f, this, a); } }[name] }); };
    wrap(String.prototype, 'replace', 'replace'); wrap(String.prototype, 'match', 'match'); wrap(String.prototype, 'slice', 'slice');
    wrap(String.prototype, 'indexOf', 'indexOf'); wrap(String.prototype, 'split', 'split'); wrap(RegExp.prototype, 'exec', 'exec'); wrap(RegExp.prototype, 'test', 'test');
    wrap(RegExp.prototype, Symbol.replace, 'Symbol.replace'); wrap(RegExp.prototype, Symbol.match, 'Symbol.match');
    wrap(Function.prototype, 'toString', 'toString'); wrap(Set.prototype, 'has', 'has');
    const now = await import(process.env.NOW), loadNow = log.splice(0);
    const was = await import(process.env.WAS), loadWas = log.splice(0);
    const texts = JSON.parse(process.env.TEXTS), runs = [];
    for (const t of texts) { now.mdWordCount(t); const a = log.splice(0); was.mdWordCount(t); const b = log.splice(0); runs.push([a.length, JSON.stringify(a) === JSON.stringify(b)]); }
    on = false;
    process.stdout.write(JSON.stringify({ loadNow, loadWas, runs }));
  `;
  const texts = ['', 'one two', `[a\r[b]: x\ry`, `[a${LS}b]: x`, '[x](y) <b>z</b> &amp; w', '```\n[a]: b\n```', `  [a\r[b\rc]: d\n# e`];
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', child], {
    encoding: 'utf8', timeout: 60000,
    env: { ...process.env, NOW: `data:text/javascript,${encodeURIComponent(text)}`, WAS: `data:text/javascript,${encodeURIComponent(text.split(lit(NEW_SRC)).join(lit(OLD_SRC)))}`, TEXTS: JSON.stringify(texts) },
  });
  let out = null;
  try { out = JSON.parse(r.stdout); } catch { say(`the child gave ${j(String(r.stdout).slice(0, 200))} ${j(String(r.stderr).slice(0, 400))}`); }
  if (out) {
    if (j(out.loadNow) !== j(out.loadWas) || !out.loadNow.includes('split:string:1')) say(`calls while loading: now ${j(out.loadNow)}, main ${j(out.loadWas)}`);
    if (out.runs.length !== texts.length) say(`the child ran ${out.runs.length} texts, want ${texts.length}`);
    out.runs.forEach(([n, ok], i) => { if (!ok) say(`${j(texts[i])}: the built-in calls differ from main's`); if (n < 9) say(`${j(texts[i])}: only ${n} calls logged, the wrappers did not catch the replaces`); });
  }
};
