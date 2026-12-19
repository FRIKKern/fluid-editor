// scripts/cases/chrome/code-look-class-linear.mjs: a JavaScript Code block's colours (code-look.js codeLines) find
// whether a { opens a class body by reading back only to the brace before it. At each { the colourer ran
// /\bclass\b[^{}]*$/ on all the script before it, so a script of many { took time with the square of its length:
// 80,000 lines of x={}; took about 3 s on each keystroke. A method in a class body is still coloured, and a { after
// any other word, or after class in another word, is not.
import { codeLines } from '../../../app/src/code-look.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`code look class linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => (s.length > 80 ? `${s.slice(0, 40)}… (${s.length})` : s);
  const kw = (w) => `<span class="c-kw">${w}</span>`, cls = (w) => `<span class="c-cls">${w}</span>`, pdef = (w) => `<span class="c-pdef">${w}</span>`;
  const look = (t) => codeLines(t, 'javascript', null).join('|');

  for (const [text, want] of [
    ['class A { m() {} }', `${kw('class')} ${cls('A')} { ${pdef('m')}() {} }`],
    ['class A extends B { m() {} }', `${kw('class')} ${cls('A')} ${kw('extends')} B { ${pdef('m')}() {} }`],
    ['class A {}\nm() {}', `${kw('class')} ${cls('A')} {}|m() {}`],
    ['x = {}; m() {}', 'x = {}; m() {}'],
    ['a.xclass = { m() {} }', 'a.xclass = { m() {} }'],
    ['class_ = { m() {} }', 'class_ = { m() {} }'],
    ['"class" = { m() {} }', `<span class="c-str">"class"</span> = { ${pdef('m')}() {} }`],
    ['// class\nx = { m() {} }', `<span class="c-com">// class</span>|x = { ${pdef('m')}() {} }`],
  ]) {
    const got = look(text);
    if (got !== want) say(`${j(text)} reads ${j(got)}, want ${j(want)}`);
  }

  const N = 80000;
  for (const [what, line, want] of [
    ['80,000 lines of x={};', 'x={};\n', 'x={};'],
    ['80,000 lines of o = { a: 1 };', 'o = { a: 1 };\n', 'o = { a: <span class="c-num">1</span> };'],
    ['80,000 one-line classes', 'class A { m() {} }\n', `${kw('class')} ${cls('A')} { ${pdef('m')}() {} }`],
  ]) {
    const text = line.repeat(N);
    const t = performance.now();
    const got = look(text);
    const ms = performance.now() - t;
    const full = `${Array(N).fill(want).join('|')}|`;
    if (got !== full) say(`${what} reads ${j(short(got))}, want ${j(short(full))}`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
