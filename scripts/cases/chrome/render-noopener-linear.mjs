// scripts/cases/chrome/render-noopener-linear.mjs: a published text block's new-window links get rel="noopener noreferrer"
// (render.js noopener) in one pass. /<a\b[^>]*>/gi read on to the text's end from every '<a' with no '>' after it, so time
// grew with the square of the run: 80,000 unclosed '<a' took about 4.7 s on every publish and export. Tags it rewrites, and
// the text around them, read as before.
import { noopener } from '../../../app/src/render.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`render noopener linear: ${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const timed = (what, text, want) => {
    const t = performance.now(), got = noopener(text), ms = performance.now() - t;
    if (ms > 1500) errors.push(`render noopener linear: ${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const run = '<a'.repeat(80000), blank = '<a href="h" target="_blank">x</a>', fixed = '<a rel="noopener noreferrer" href="h" target="_blank">x</a>';
  timed('80,000 unclosed <a', run, run);
  timed('80,000 unclosed <A after a new-window link', blank + '<A'.repeat(80000), fixed + '<A'.repeat(80000));
  timed('a new-window link after 80,000 unclosed <a and a >', `${run}>${blank}`, `${run}>${fixed}`);
  timed('20,000 unclosed <a target=_blank', '<a target=_blank '.repeat(20000), '<a target=_blank '.repeat(20000));

  // Normal text reads as before.
  for (const [what, text, want] of [
    ['a new-window link', blank, fixed],
    ['upper case, spaced, unquoted', '<A HREF=h TARGET = _blank>x</A>', '<a rel="noopener noreferrer" HREF=h TARGET = _blank>x</A>'],
    ['a link with its own rel', '<a target="_blank" rel="me">x</a>', '<a target="_blank" rel="me">x</a>'],
    ['a same-window link', '<a href="h">x</a>', '<a href="h">x</a>'],
    ['<abbr> is not a link', '<abbr target="_blank">x</abbr>', '<abbr target="_blank">x</abbr>'],
    ['an unclosed new-window tag at the end', 'p <a target="_blank"', 'p <a target="_blank"'],
    ['text after the last tag', `${blank} <a target="_blank" tail`, `${fixed} <a target="_blank" tail`],
    ['nothing', null, ''],
    ['a number', 12, '12'],
  ]) same(what, noopener(text), want);
};
