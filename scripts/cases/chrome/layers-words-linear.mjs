// scripts/cases/chrome/layers-words-linear.mjs: Layers' Filter blocks box (layers-words.js) reads a Text with many '<'
// and no '>' in linear time. Its /<[^>]+>/g walked from every '<' to the end of the text, so 60,000 '<' took seconds
// and time grew with the square of the length. Tags now go in one walk; each block's words read as before.
import { blockHay, hitLine } from '../../../app/src/layers-words.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`layers words linear: ${what}`);
  const fast = (what, b, want) => {
    const t = performance.now();
    const got = blockHay(b);
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(got.slice(0, 80))}… (${got.length}), want ${JSON.stringify(want.slice(0, 80))}… (${want.length})`);
  };
  const n = 60000;

  // Long runs of '<' that never reach a '>': one walk, the text kept.
  fast('60,000 open <', { type: 'text', html: '<'.repeat(n) }, '<'.repeat(n));
  fast('60,000 open <a then words', { type: 'text', html: `${'<a '.repeat(n)}end` }, `${'<a '.repeat(n)}end`);
  fast('60,000 <> pairs then an open <', { type: 'text', html: `${'<>'.repeat(n)}<b` }, `${'<>'.repeat(n)}<b`);
  fast('60,000 open < then one tag', { type: 'text', html: `${'x<'.repeat(n)}b>y` }, 'x y');
  fast('60,000 tags', { type: 'text', html: '<b>w</b>'.repeat(n) }, 'w '.repeat(n).trim());

  // Short texts read as the old pattern did: '<>' and a '<' with no '>' stay, a tag holds any '<' before its '>'.
  for (const [html, want] of [
    ['<p>Hello <b>world</b></p>', 'Hello world'],
    ['a <> b', 'a <> b'],
    ['a<<b>c', 'a c'],
    ['a < b', 'a < b'],
    ['a > b', 'a > b'],
    ['<>x<', '<>x<'],
    ['x<\n>y', 'x y'],
    ['<b>é😀</b>', 'é😀'],
    ['', ''],
  ]) {
    const got = blockHay({ type: 'text', html });
    if (got !== want) say(`${JSON.stringify(html)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
  for (const [b, want] of [
    [{ type: 'text', html: new String('<i>a</i>') }, 'a'],
    [{ type: 'text' }, ''],
    [{ type: 'text', html: 12 }, '12'],
    [{ type: 'button', label: '<b>Go', href: '/x' }, '<b>Go /x'],
    [{ type: 'image', alt: 'A', caption: 'C' }, 'A C'],
  ]) {
    const got = blockHay(b);
    if (got !== want) say(`${JSON.stringify(b)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
  const line = hitLine(blockHay({ type: 'text', html: '<p>Café &lt; menu</p>' }), ['cafe']);
  if (line !== '<mark>Café</mark> &amp;lt; menu') say(`hitLine: got ${JSON.stringify(line)}`);
};
