// scripts/cases/chrome/code-look-comment-linear.mjs: a Markdown Code block's colours (code-look.js codeLines) read an
// unclosed '<!--' in linear time. markInline tried /^<!--[\s\S]*?-->/ at every '<', and with no '-->' after it each try read
// the rest of the paragraph, so a long run of '<!--' took the square of its length: 100,000 characters about 0.5 s, 200,000
// about 2 s, each time the block is drawn. Look only inside the current paragraph, stopping after the first miss.
// main's reader is this same file with its fast path off (plain = false: every '<' runs main's pattern), so both run the same
// walk. Each output, or the error thrown, is compared with isDeepStrictEqual. The rows that change a built-in (exec, slice or
// indexOf patched, or a getter on one set before code-look.js is imported, one that throws) each run in a child Node process.
import { rejects } from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const ME = fileURLToPath(import.meta.url);
const SRC = new URL('../../../app/src/code-look.js', import.meta.url);
const NEW_LINE = '  const s = p.text, runs = [], plain = nativeText(s);';
const MAIN_LINE = '  const s = p.text, runs = [], plain = false;';
const MODES = ['main', 'exec-patched', 'slice-patched', 'indexOf-patched', 'indexOf-getter', 'exec-getter-throws', 'globalThis-getter'];

async function load(text, tag) {
  if (!text.trim()) throw new Error(`${tag} source is empty`);
  const mod = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(`${text}\n// ${tag}`)}`);
  if (typeof mod.codeLines !== 'function') throw new Error(`${tag} has no codeLines function`);
  return mod;
}

export default async ({ errors }) => {
  await rejects(load('', 'new'), /new source is empty/);
  await rejects(load('  \n', 'main'), /main source is empty/);
  await rejects(load('// no reader', 'new'), /new has no codeLines function/);
  for (const mode of MODES) {
    let out;
    try {
      out = execFileSync(process.execPath, [ME], { env: { ...process.env, CODE_LOOK_COMMENT_CHILD: mode }, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 26, timeout: 180000 });
    } catch (e) {
      errors.push(`code look comment linear (${mode}): the child failed: ${String(e.stderr || e.message).replace(/data:text\/javascript\S*/g, 'data:…').slice(0, 600)}`);
      continue;
    }
    const got = JSON.parse(out.trim().split('\n').at(-1));
    for (const m of got.errors) errors.push(`code look comment linear (${mode}): ${m}`);
    if (!got.done) errors.push(`code look comment linear (${mode}): the child did not finish`);
  }
};

const outcome = (fn) => { try { return { ok: fn() }; } catch (e) { return { throws: `${e?.constructor?.name}: ${e?.message}` }; } };

async function child(mode) {
  const errs = [], say = (m) => errs.push(m);
  // The built-in changes, made before either module is imported. Each patched call or getter read is logged.
  let log = [], armed = false;
  const S = String.prototype, R = RegExp.prototype, G = globalThis, exec = R.exec;
  const wrap = (o, k) => { const f = o[k]; Object.defineProperty(o, k, { configurable: true, writable: true, value: function (...a) { log.push(k); return f.apply(this, a); } }); };
  if (mode === 'exec-patched') wrap(R, 'exec');
  if (mode === 'slice-patched') wrap(S, 'slice');
  if (mode === 'indexOf-patched') wrap(S, 'indexOf');
  if (mode === 'indexOf-getter') { const f = S.indexOf; Object.defineProperty(S, 'indexOf', { configurable: true, get() { log.push('get indexOf'); return f; } }); }
  if (mode === 'exec-getter-throws') Object.defineProperty(R, 'exec', { configurable: true, get() { if (armed) throw new Error('exec getter'); return exec; } });
  if (mode === 'globalThis-getter') { const O = G.Object; Object.defineProperty(G, 'Object', { configurable: true, get() { log.push('get Object'); return O; } }); }

  const text = readFileSync(SRC, 'utf8');
  // main's module: this file with its fast path off (on main itself, the file as it is).
  if (text.includes('nativeText') && text.split(NEW_LINE).length !== 2) throw new Error('expected one fast-path line in code-look.js');
  const mainText = text.replace(NEW_LINE, MAIN_LINE);
  const NEW = await load(text, 'new'), MAIN = await load(mainText, 'main');
  // A throwing getter throws only while codeLines runs: Node's own loader and this file read exec too.
  const run = (mod, t, lang) => {
    log = [];
    const out = outcome(() => {
      armed = mode === 'exec-getter-throws';
      try { return mod.codeLines(t, lang); } finally { armed = false; }
    });
    return { out, log };
  };
  if (mode === 'exec-getter-throws') {
    // Both readers share codeLines, so comparing them alone would miss a new read in their common code.
    if (!isDeepStrictEqual(run(NEW, '', undefined).out, { ok: [''] })) say('an empty plain line must not read exec');
    if (run(NEW, '<!--', 'markdown').out.throws !== 'Error: exec getter') say('Markdown must reach the throwing exec getter');
  }
  const same = (what, t, lang = 'markdown') => {
    const got = run(NEW, t, lang), want = run(MAIN, t, lang);
    if (!isDeepStrictEqual(got, want)) { say(`${what}: got ${JSON.stringify(got).slice(0, 300)}, want ${JSON.stringify(want).slice(0, 300)}`); return false; }
    return true;
  };

  // Long runs: timed only with the built-ins as the language has them (a patched one takes main's way on purpose).
  if (mode === 'main') {
    const N = 400000;
    const fast = (what, t) => {
      const at = performance.now();
      NEW.codeLines(t, 'markdown');
      const ms = performance.now() - at;
      if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    };
    fast(`${N.toLocaleString('en-US')} characters of '<!--'`, '<!--'.repeat(N / 4));
    fast(`${N.toLocaleString('en-US')} characters of 'a <!-- b' in one paragraph`, 'a <!-- b '.repeat(N / 9));
    fast(`${N.toLocaleString('en-US')} characters of '<!--' then one '-->'`, `${'<!--'.repeat(N / 4)}-->`);
    // An unbounded indexOf read the rest of the document once per paragraph. For 8x the input, allow up to
    // 16x the time (quadratic growth is 64x). Warm up, then alternate the order and compare five-run medians.
    const sizes = [1000, 2000, 4000, 8000];
    const cases = sizes.map((n) => ({ n, text: 'see <!-- note\n\n'.repeat(n), times: [] }));
    const measure = ({ n, text }) => {
      const start = performance.now();
      const lines = NEW.codeLines(text, 'markdown');
      const ms = performance.now() - start;
      if (!text.length || lines.length !== 2 * n + 1 || lines[0] !== 'see &lt;!-- note') throw new Error(`bad ${n}-paragraph fixture or output`);
      return ms;
    };
    for (const c of cases) measure(c);
    for (let k = 0; k < 5; k++) {
      for (const c of k % 2 ? [...cases].reverse() : cases) c.times.push(measure(c));
    }
    const times = cases.map((c) => c.times.sort((a, b) => a - b)[2]);
    if (!(times[0] > 0 && times[3] <= 16 * times[0])) say(`unclosed comments in ${sizes.join('/')} paragraphs took ${times.join('/')} ms, limit 16x for 8x the input`);
    same('a comment cannot close across a blank line', 'see <!-- note\n\nnext --> and <!-- closed -->');

    // Smaller copies of the same, against main's reader.
    same("20,000 characters of '<!--'", '<!--'.repeat(5000));
    same("20,000 characters of '<!--' then '-->'", `${'<!--'.repeat(5000)}-->`);
    same("'see <!-- note' on 2,000 lines", 'see <!-- note\n'.repeat(2000));
    same("'<!-- a --> b' 2,000 times", '<!-- a --> b '.repeat(2000));
  }

  // Drawn texts, the same 20,000 in every mode: comments open and shut, cut by a blank line, a '-->' that starts at the
  // '<!--' ('<!-->' and '<!--->'), inside code spans, links and headings, escaped, and a text that is no string.
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 15) % n; };
  const PARTS = ['<', '!', '-', '>', '<!--', '-->', '<!-->', '<!--->', '--', '\n', '\n\n', 'a', ' ', '`', '[', ']', '(x)', '\\', '*', '_',
    '# ', '> ', '- ', '&amp;', '<a>', '</a>', '<b x="1">', '<http://e.com>', '<me@e.com>', '    ', '```', '|'];
  const LANGS = ['markdown', 'markdown', 'markdown', 'html', 'css', 'javascript', undefined];
  let comments = 0, open = 0;
  for (let k = 0; k < 20000; k++) {
    const t = Array.from({ length: rnd(40) }, () => PARTS[rnd(PARTS.length)]).join('');
    if (t.includes('<!--')) { if (/<!--[\s\S]*?-->/.test(t)) comments++; else open++; }
    if (!same(`drawn text ${k} ${JSON.stringify(t)}`, t, LANGS[rnd(LANGS.length)])) break;
  }
  for (const [what, t] of [['null', null], ['a number', 5], ['a String object', new String('a <!-- b --> c <!-- d')], ['an empty text', ''], ['an array', ['<!--', '-->']]]) {
    same(what, t);
  }
  if (comments < 2000 || open < 2000) say(`the drawn texts met too few cases: ${comments} with a whole comment, ${open} with only an open one`);
  console.log(JSON.stringify({ errors: errs, done: true }));
}

if (process.env.CODE_LOOK_COMMENT_CHILD) await child(process.env.CODE_LOOK_COMMENT_CHILD);
