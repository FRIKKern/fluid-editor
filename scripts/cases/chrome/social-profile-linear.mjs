// scripts/cases/chrome/social-profile-linear.mjs: a list pasted into Social Links' one-line Add box turns its line breaks
// into commas in linear time (social-profile.js pastedLinks, the editor's [data-soc-add] paste). The editor split the paste
// with /\s*[\r\n]+\s*/, which V8 tried again at every space of a long run with no line break in it, each time reading to
// the run's end: a paste of 80,000 spaces between two words and a line break took about 4 s, the editor frozen. Every
// paste reads as before: the ends trimmed, each run of spaces that holds a CR or LF one ", ", every other run kept.
import { readFileSync } from 'node:fs';
import * as social from '../../../app/src/social-profile.js';

// What the editor did before, as the oracle.
const before = (text) => text.trim().split(/\s*[\r\n]+\s*/).join(', ');
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`social paste linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const { pastedLinks } = social;
  if (typeof pastedLinks !== 'function') say('social-profile.js exports no pastedLinks; the editor still splits the paste with /\\s*[\\r\\n]+\\s*/');
  const read = typeof pastedLinks === 'function' ? pastedLinks : before;

  // The editor's paste uses it.
  const editor = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
  if (!editor.includes('f.setRangeText(pastedLinks(text), f.selectionStart, f.selectionEnd, \'end\');')) say('the [data-soc-add] paste does not read its text with pastedLinks');
  if (editor.includes('split(/\\s*[\\r\\n]+\\s*/)')) say('editor.js still splits a paste with /\\s*[\\r\\n]+\\s*/');

  for (const [text, want] of [
    ['x.com/a\ninstagram.com/b', 'x.com/a, instagram.com/b'],
    ['  x.com/a \r\n\r\n  instagram.com/b\n\n', 'x.com/a, instagram.com/b'],
    ['a\rb\r\nc\n\rd', 'a, b, c, d'],
    ['a  b\nc\td', 'a  b, c\td'],
    ['a \t \n \t b', 'a, b'],
    ['a \nb', 'a, b'],
    ['a b c', 'a b c'],
    ['a \nb', 'a, b'],
    ['﻿ a\nb ﻿', 'a, b'],
    ['a,\nb', 'a,, b'],
    ['\n\n', ''],
    ['', ''],
    ['one', 'one'],
  ]) {
    const got = read(text);
    if (got !== want || got !== before(text)) say(`pastedLinks(${short(text)}) is ${j(got)}, want ${j(want)}`);
  }

  // Short random pastes of words and every kind of space read as the split read them.
  const PIECES = ['a', 'x.com/b', ',', ' ', ' ', '\t', '\n', '\r', '\r\n', ' ', ' ', ' ', '﻿', '　', '\v', '\f'];
  const rnd = mulberry32(0x50c1a1);
  for (let k = 0; k < 20000; k++) {
    let s = '';
    for (let n = Math.floor(rnd() * 12); n > 0; n--) s += PIECES[Math.floor(rnd() * PIECES.length)];
    const got = read(s), want = before(s);
    if (got !== want) { say(`pastedLinks(${short(s)}) is ${j(got)}, the split read ${j(want)}`); break; }
  }

  const N = 80000;
  for (const [what, text, want] of [
    ['80,000 spaces between two words, then a line break', `a${' '.repeat(N)}b\nc`, `a${' '.repeat(N)}b, c`],
    ['80,000 tabs and no-break spaces, then a line break', `a${'\t '.repeat(N / 2)}b\r\nc`, `a${'\t '.repeat(N / 2)}b, c`],
    ['a run of 80,000 spaces with a line break at its end', `a${' '.repeat(N)}\nb`, 'a, b'],
    ['40,000 short lines', 'x.com/a \n'.repeat(N / 2), Array(N / 2).fill('x.com/a').join(', ')],
  ]) {
    const t = performance.now();
    const got = read(text);
    const ms = performance.now() - t;
    if (got !== want) say(`pastedLinks of ${what} is ${short(got)}, want ${short(want)}`);
    if (ms > 300) say(`pastedLinks of ${what} took ${Math.round(ms)} ms`);
  }
};
