// scripts/cases/chrome/menu-patterns-linear.mjs: the Menu's Add buttons (menuInsert, menu-patterns.js) write their
// pattern after a long run of spaces in linear time. The text before the pattern lost its last spaces with /\s+$/, which
// V8 retries at every space of a run that does not end that text: 60,000 spaces between two words took about 5 s, and
// time grew with the square of the run. trimEnd now cuts the same white space in one pass; the text reads as before.
import { menuInsert } from '../../../app/src/menu-patterns.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`menu patterns linear: ${what}`);
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) say(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = (what, args, want) => {
    const t = performance.now();
    const got = menuInsert(...args);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const item = (head) => ({ text: `${head}\n\nNEW ITEM\nDescription\n$0`, start: head.length + 2, end: head.length + 10 });
  const spaces = ' '.repeat(60000), breaks = '\n'.repeat(60000), mixed = ' \t 　'.repeat(15000);

  // Long white space inside the text before the caret: one pass each.
  fast('a word, 60,000 spaces, a word', [`a${spaces}b`, 60002, 'item'], item(`a${spaces}b`));
  fast('a word, 60,000 line breaks, a word', [`a${breaks}b`, 60002, 'item'], item(`a${breaks}b`));
  fast('a word, 60,000 mixed spaces, a word', [`a${mixed}b`, 60002, 'item'], item(`a${mixed}b`));
  fast('a word then 60,000 spaces', [`a${spaces}`, 60001, 'item'], item('a'));
  fast('60,000 spaces only', [spaces, 60000, 'page'], { text: 'New Menu\n========', start: 0, end: 8 });
  const head = `x${spaces}y`;
  fast('a page after 60,000 spaces, text after', [`${head}\n\nz`, 3, 'page'], { text: `${head}\n\n\nNew Menu\n========\n\nz`, start: head.length + 3, end: head.length + 11 });

  // Short texts: only the last white space before the pattern goes, every kind of it.
  same('trailing spaces and tabs', menuInsert('one \t\n ', 0, 'section'), { text: 'one\n\n\nNew Section\n--------', start: 6, end: 17 });
  same('a line separator and a BOM', menuInsert('one ﻿', 5, 'item'), item('one'));
  same('a zero-width space stays', menuInsert('one​', 4, 'item'), item('one​'));
  same('empty text', menuInsert('', 0, 'item'), { text: 'NEW ITEM\nDescription\n$0', start: 0, end: 8 });
  same('a number as text', menuInsert(12, 0, 'item'), item('12'));
  same('an array as text', menuInsert([], 0, 'item'), { text: 'NEW ITEM\nDescription\n$0', start: 0, end: 8 });
  let threw = '';
  try { menuInsert('a', 0, 'nope'); } catch (e) { threw = e.constructor.name; }
  if (threw !== 'TypeError') say(`an unknown kind threw ${JSON.stringify(threw)}, want "TypeError"`);
};
