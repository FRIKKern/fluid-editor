// scripts/cases/chrome/code-format-linear.mjs: Format code (code-format.js formatCode) reads a text of many blank lines in
// linear time. It asked /\n\s*$/.test(text), which from every line break read the spaces after it to the end, and dropped
// the leading blank lines with shift(), which moved every line once per blank line: 60,000 blank lines and a letter took
// about 1.7 s, 60,000 ' \n' about 3 s. It now walks back from the end over the spaces /\s/ knows, a line break among them
// keeping one, and counts the blank lines at each end; a text that throws or lays out empty is as before. A <script> in
// HTML had the same two, /\s+$/ on its body and shift() of its empty first lines (1.6-6.5 s at 60,000); now trimEnd(),
// which drops the same spaces, and a count.
import { formatCode } from '../../../app/src/code-format.js';

const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`code format linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(typeof s === 'string' && s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const LANGS = ['javascript', 'css', 'html'];
  const run = (v, lang) => { try { return { out: formatCode(v, lang) }; } catch (e) { return { err: `${e.constructor.name}` }; } };

  // Endings, as the regex read them: \s is spaces, tabs, \r, \v, \f, NBSP, U+2028, BOM and the like; U+200B is not.
  for (const lang of LANGS) {
    for (const [text, want] of [
      ['', ''],
      ['x', 'x'],
      ['x\n', 'x\n'],
      ['x \n \t', 'x\n'],
      ['x\n ', 'x\n'],
      ['x\n ', 'x\n'],
      ['x ', 'x'],
      ['x\n﻿', 'x\n'],
      ['x\n\v\f', 'x\n'],
      ['x\r', 'x'],
      ['x\r\n ', 'x\n'],
      ['\n\n\n', ''],
      ['\n \nx', 'x'],
    ]) {
      const got = run(text, lang);
      if (got.out !== want) say(`${lang} formatCode(${short(text)}) is ${j(got)}, want ${j(want)}`);
    }
    // U+200B is no space: the break before it is kept as a letter's line in javascript and html, joined in css.
    const zw = run('x\n​', lang).out;
    if (zw.endsWith('\n')) say(`${lang} formatCode("x\\n\\u200b") gained a line break: ${j(zw)}`);
  }

  // Not a string: each mode throws as before or lays out nothing (css), never reaching the ending.
  for (const [lang, v, want] of [
    ['javascript', Symbol('s'), { err: 'TypeError' }],
    ['javascript', null, { err: 'TypeError' }],
    ['html', 5, { err: 'TypeError' }],
    ['css', Symbol('s'), { out: '' }],
    ['css', 5, { out: '' }],
    ['css', undefined, { err: 'TypeError' }],
  ]) {
    const got = run(v, lang);
    if (j(got) !== j(want)) say(`${lang} formatCode(${typeof v === 'symbol' ? 'Symbol' : j(v)}) is ${j(got)}, want ${j(want)}`);
  }

  // A body ending in a letter, then random spaces and breaks: the body's layout, and one break when the regex saw one.
  const rnd = mulberry32(94);
  const bodies = ['x', 'a { color: red }', 'let a = 1;\nif (a) { b(); }', '<p>hi</p>\n<div><b>x</b></div>'];
  const spaces = ['\n', '\r', ' ', '\t', '\v', '\f', ' ', ' ', ' ', '﻿', '　', '\r\n'];
  let differ = 0;
  for (let i = 0; i < 3000; i++) {
    const lang = LANGS[i % 3], body = bodies[Math.floor(rnd() * bodies.length)];
    let tail = '';
    for (let n = Math.floor(rnd() * 8); n > 0; n--) tail += spaces[Math.floor(rnd() * spaces.length)];
    const base = formatCode(body, lang), text = body + tail;
    const want = base && /\n\s*$/.test(text) ? `${base}\n` : base, got = formatCode(text, lang);
    if (got !== want && differ++ < 5) say(`${lang} formatCode(${short(text)}) is ${j(got)}, want ${j(want)}`);
  }

  // Random blank lines before a body: the body's layout, the leading blank lines dropped as shift() dropped them.
  const leads = ['\n', ' \n', '\t\n', '\r\n', '\u00a0\n', '\n\n'];
  for (let i = 0; i < 1500; i++) {
    const lang = LANGS[i % 3], body = bodies[Math.floor(rnd() * bodies.length)];
    let lead = '';
    for (let n = Math.floor(rnd() * 6); n > 0; n--) lead += leads[Math.floor(rnd() * leads.length)];
    const want = formatCode(body, lang), got = formatCode(lead + body, lang);
    if (got !== want && differ++ < 5) say(`${lang} formatCode(${short(lead + body)}) is ${j(got)}, want ${j(want)}`);
  }

  // A <script> or <style> inside HTML: its body's trailing spaces (\s as the regex read it, U+200B kept) and its leading
  // empty lines dropped as /\s+$/ and shift() dropped them.
  for (const [html, want] of [
    ['<div><script>\n\n\nlet a = 1;\n\u00a0\u2028\t \n</script></div>', '<div>\n  <script>\n    let a = 1;\n  </script>\n</div>'],
    ['<div><script>\r\n \n\nif (a) { b(); }\ufeff\u3000\v</script></div>', '<div>\n  <script>\n    if (a) { b(); }\n  </script>\n</div>'],
    ['<section><style>\n\n a { color: red }\n\n\u2029 </style></section>', '<section>\n  <style>\n    a {\n      color: red;\n    }\n  </style>\n</section>'],
    ['<div><script type="module">  \n\n\nx  \n\n y\u00a0</script></div>', '<div>\n  <script type="module">\n    x\n\n    y\n  </script>\n</div>'],
    ['<div><script>\u200b\n\nx\n\u200b</script></div>', '<div>\n  <script>\n    \u200b\n\n    x\n    \u200b\n  </script>\n</div>'],
  ]) {
    const got = run(html, 'html');
    if (got.out !== want) say(`html formatCode(${short(html)}) is ${j(got)}, want ${j(want)}`);
  }

  const N = 60000;
  for (const lang of LANGS) {
    for (const [what, text, want] of [
      ['60,000 blank lines and a letter', `${'\n'.repeat(N)}x`, 'x'],
      ['60,000 spaced blank lines and a letter', `${' \n'.repeat(N)}x`, 'x'],
      ['a letter and 60,000 blank lines', `x${'\n'.repeat(N)}`, 'x\n'],
    ]) {
      const t = performance.now();
      const got = formatCode(text, lang);
      const ms = performance.now() - t;
      if (got !== want) say(`${lang} formatCode of ${what} is ${short(got)}, want ${j(want)}`);
      if (ms > 800) say(`${lang} formatCode of ${what} took ${Math.round(ms)} ms`);
    }
  }

  const script = (body) => `<div><script>${body}</script></div>`, laid = (body) => `<div>\n  <script>\n    ${body}\n  </script>\n</div>`;
  for (const [what, html, want] of [
    ['a <script> of 60,000 blank lines and a letter', script(`${'\n'.repeat(N)}x`), laid('x')],
    ['a <script> of 60,000 \' \\n\' and a letter', script(`${' \n'.repeat(N)}x`), laid('x')],
    ['a <script> of a letter, 60,000 spaces and a letter', script(`x${' '.repeat(N)}y`), laid(`x${' '.repeat(N)}y`)],
  ]) {
    const t = performance.now();
    const got = formatCode(html, 'html');
    const ms = performance.now() - t;
    if (got !== want) say(`html formatCode of ${what} is ${short(got)}, want ${short(want)}`);
    if (ms > 800) say(`html formatCode of ${what} took ${Math.round(ms)} ms`);
  }
};
