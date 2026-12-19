// scripts/cases/chrome/code-outline-js-linear.mjs: the Code Editor view's Outline (code-outline.js jsOutline) reads a
// JavaScript line of many spaces in linear time. Its function and method patterns took the spaces after a '*' as
// \s*\*?\s*, so a run of n spaces with no name after it was split every way: n * n steps. Comments and strings are
// blanked to spaces first, so one 40,000-character comment line in a class took about 1.3 s on every draw. The patterns
// now read \s*(?:\*\s*)?, the same language. Main's jsOutline is copied in below: on made-up texts both give the same
// items, and in a child Node with a logging RegExp.prototype.exec put in before load, both make the same exec calls.
import { spawnSync } from 'node:child_process';
import { jsOutline } from '../../../app/src/code-outline.js';

const OUTLINE = new URL('../../../app/src/code-outline.js', import.meta.url).href;

// main's jsOutline and the blank it reads, as they were before this change.
const OLD_SRC = String.raw`function blank(text, quotes, line) {
  let out = '';
  for (let i = 0; i < text.length;) {
    const c = text[i], two = text.slice(i, i + 2);
    let end = -1;
    if (two === '/*') end = (text.indexOf('*/', i + 2) + 1 || text.length - 1) + 1;
    else if (line && two === '//') end = text.indexOf('\n', i) < 0 ? text.length : text.indexOf('\n', i);
    else if (quotes.includes(c)) {
      end = i + 1;
      while (end < text.length && text[end] !== c && !(c !== '${'`'}' && text[end] === '\n')) end += text[end] === '\\' ? 2 : 1;
      end = Math.min(end + 1, text.length);
      out += c + text.slice(i + 1, end - 1).replace(/[^\n]/g, ' ') + (end - 1 > i ? text[end - 1] : '');
      i = end;
      continue;
    }
    if (end < 0) { out += c; i++; continue; }
    out += text.slice(i, end).replace(/[^\n]/g, ' ');
    i = end;
  }
  return out;
}
const ID = '[A-Za-z_$][\\w$]*';
const JS_LINE = [
  new RegExp(${'`'}^\\s*(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?function\\s*\\*?\\s*(${'${ID}'})${'`'}),
  new RegExp(${'`'}^\\s*(?:export\\s+)?(?:default\\s+)?class\\s+(${'${ID}'})${'`'}),
  new RegExp(${'`'}^\\s*(?:export\\s+)?(?:const|let|var)\\s+(${'${ID}'})\\s*=\\s*(?:async\\s+)?(?:function\\b|(?:\\([^)]*\\)|${'${ID}'})\\s*=>)${'`'}),
];
const METHOD = new RegExp(${'`'}^\\s*(?:static\\s+)?(?:async\\s+)?(?:[gs]et\\s+)?\\*?\\s*(#?${'${ID}'})\\s*\\([^)]*\\)\\s*\\{${'`'});
const NOT_METHOD = /^(?:if|for|while|switch|catch|with|function|return)$/;
return function jsOutline(text) {
  const lines = blank(String(text), '"\'${'`'}', true).split('\n'), out = [], stack = [];
  let depth = 0;
  lines.forEach((l, i) => {
    while (stack.length && stack.at(-1).at >= depth) stack.pop();
    let name = null, cls = false;
    for (const [k, re] of JS_LINE.entries()) { const m = re.exec(l); if (m) { name = m[1]; cls = k === 1; break; } }
    if (!name && stack.at(-1)?.cls && stack.at(-1).at === depth - 1) { const m = METHOD.exec(l); if (m && !NOT_METHOD.test(m[1])) name = m[1]; }
    if (name) { out.push({ name, line: i + 1, depth: stack.length }); stack.push({ at: depth, cls }); }
    for (const c of l) depth += c === '{' ? 1 : c === '}' ? -1 : 0;
    depth = Math.max(0, depth);
  });
  return out;
};`;

// Made-up JavaScript: lines of words, spaces, tabs, '*', '#', brackets, comments and strings, from one seed.
const PIECES = [' ', '  ', '\t', ' ', ' ', '*', '#', '(', ')', '()', '{', '}', '=', '=>', ';', 'a', 'go', '_x', '$', 'if', 'for',
  'return', 'function', 'static', 'async', 'get', 'set', 'export', 'default', 'class', 'const', 'let', 'var', 'class A {', '}',
  '// note', '/* c */', '/*', '*/', "'s'", '"t"', '`u`', '`', 'x() {', 'static *gen() {', 'get  v() {', 'async*f() {', 'function * g() {'];
const madeUp = (count, seed) => {
  let s = seed;
  const next = (n) => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s % n; };
  const texts = [];
  for (let t = 0; t < count; t++) {
    const lines = [];
    for (let l = 1 + next(12); l > 0; l--) {
      let line = ' '.repeat(next(4));
      for (let p = next(7); p > 0; p--) line += PIECES[next(PIECES.length)];
      lines.push(line);
    }
    texts.push(lines.join('\n'));
  }
  return texts;
};

const N = 40000;
// Lines of N spaces (or what blanks to them) that no name follows, with the items main lists: each split the run every
// way on main.
const A = { name: 'A', line: 1, depth: 0 }, GO = (line) => ({ name: 'go', line, depth: 1 });
const LONG = {
  'a class with a 40,000-character comment line': [`class A {\n  // ${'x'.repeat(N)}\n  go() {\n  }\n}`, [A, GO(3)]],
  'a class with a 40,000-character line in a template string': [`class A {\n  t = \`\n${'y'.repeat(N)}\n\`;\n  go() {\n  }\n}`, [A, GO(5)]],
  'a class with a line of 40,000 spaces': [`class A {\n${' '.repeat(N)}\n  go() {\n  }\n}`, [A, GO(3)]],
  "a class's set and 40,000 tabs": [`class A {\n  set${'\t'.repeat(N)}(){\n  }\n}`, [A, { name: 'set', line: 2, depth: 1 }]],
  "a class's static, async, get and * with 40,000 spaces each": [`class A {\n  static${' '.repeat(N)}async${' '.repeat(N)}get${' '.repeat(N)}*${' '.repeat(N)}(\n}`, [A]],
  'function and 40,000 spaces, no name': [`function${' '.repeat(N)}(`, []],
  "function, 40,000 spaces, '*' and 40,000 spaces, no name": [`function${' '.repeat(N)}*${' '.repeat(N)}(`, []],
};

const CHILD = String.raw`
const calls = [];
const exec = RegExp.prototype.exec;
RegExp.prototype.exec = function (s) { calls.push(String(s)); return Reflect.apply(exec, this, [s]); };
const { jsOutline } = await import(process.env.OUTLINE);
const old = new Function(process.env.OLD_SRC)();
const texts = JSON.parse(process.env.TEXTS);
const runs = (f) => { calls.length = 0; const items = texts.map((t) => f(t)); return { items, calls: [...calls] }; };
const a = runs(old), b = runs(jsOutline);
process.stdout.write(JSON.stringify({ same: JSON.stringify(a) === JSON.stringify(b), calls: a.calls.length, items: a.items.flat().length }));
`;

export default ({ errors }) => {
  const say = (m) => errors.push(`code outline js linear: ${m}`);
  const old = new Function(OLD_SRC)();
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) say(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

  // Items as main lists them, on hand-made lines and on 4,000 made-up texts.
  same('names after *, get, set, static and async', jsOutline('class A {\n  static *gen() {\n  }\n  get  v() {\n  }\n  async *f() {\n  }\n  #p () {\n  }\n}\nfunction * g() {}\nasync function*h() {}\nexport default function\tk() {}'),
    [{ name: 'A', line: 1, depth: 0 }, { name: 'gen', line: 2, depth: 1 }, { name: 'v', line: 4, depth: 1 }, { name: 'f', line: 6, depth: 1 }, { name: '#p', line: 8, depth: 1 },
      { name: 'g', line: 11, depth: 0 }, { name: 'h', line: 12, depth: 0 }, { name: 'k', line: 13, depth: 0 }]);
  same('a method named static, get or set', jsOutline('class B {\n  static () {\n  }\n  get() {\n  }\n  set  () {\n  }\n}'),
    [{ name: 'B', line: 1, depth: 0 }, { name: 'static', line: 2, depth: 1 }, { name: 'get', line: 4, depth: 1 }, { name: 'set', line: 6, depth: 1 }]);
  const texts = madeUp(4000, 7);
  let differ = 0, items = 0;
  for (const t of texts) {
    const a = old(t), b = jsOutline(t);
    items += a.length;
    if (JSON.stringify(a) !== JSON.stringify(b) && differ++ < 3) say(`made-up text ${JSON.stringify(t)}: got ${JSON.stringify(b)}, main gave ${JSON.stringify(a)}`);
  }
  if (items < 500) say(`the made-up texts list only ${items} items, too few to compare`);
  for (const [what, [text, want]] of Object.entries(LONG)) same(`${what}: items`, jsOutline(text), want);

  // In a child Node, a logging RegExp.prototype.exec, put in before the module loads, sees the same calls from both.
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', CHILD], {
    encoding: 'utf8', env: { ...process.env, OUTLINE, OLD_SRC, TEXTS: JSON.stringify(texts.slice(0, 600)) },
  });
  let child = null;
  try { child = JSON.parse(r.stdout); } catch { say(`the child gave no answer: ${r.stderr || r.stdout}`); }
  if (child && !child.same) say('with a logging RegExp.prototype.exec, the exec calls or items differ from main\'s');
  if (child && child.calls < 1000) say(`the child logged only ${child.calls} exec calls`);

  // Each long line in well under a second: main took about 1.3 s for each one-run row and twice that for two runs.
  for (const [what, [text]] of Object.entries(LONG)) {
    jsOutline(text);
    const t = performance.now();
    jsOutline(text);
    const ms = performance.now() - t;
    if (ms > 150) say(`${what} took ${Math.round(ms)} ms`);
  }
};
