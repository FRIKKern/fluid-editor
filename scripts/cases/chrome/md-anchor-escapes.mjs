// scripts/cases/chrome/md-anchor-escapes.mjs: the Markdown Preview's broken-link count (md-anchor-check.js) reads a
// line's links as the Markdown reader draws them. An escaped \[a](#x) is text, not a broken link; a label keeps its own
// [ ] pairs, and a link after an escaped ! counts. One pattern tried from every [ scanned on to the line's end from each
// unclosed one, so a line of 64,000 [ took seconds each time the Preview was drawn.
import { mdBrokenAnchors } from '../../../app/src/md-anchor-check.js';

export default ({ errors }) => {
  const targets = (what, text, want) => {
    const got = mdBrokenAnchors(text).map((b) => b.target).join(',');
    if (got !== want) errors.push(`md anchor escapes: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  };
  const fast = (what, text) => {
    const t = performance.now();
    mdBrokenAnchors(text);
    const ms = performance.now() - t;
    if (ms > 1000) errors.push(`md anchor escapes: ${what} (${text.length} characters) took ${Math.round(ms)} ms`);
  };
  targets('an escaped [ is text', 'See \\[a](#gone).', '');
  targets('an escaped ] is text', 'See [a\\](#gone).', '');
  targets('an escaped backslash before [', 'See \\\\[a](#gone).', 'gone');
  targets('a label with its own [ ]', 'See [a [b] c](#gone).', 'gone');
  targets('an unclosed [ before a link', 'See [a [b](#gone).', 'gone');
  targets('a link after an escaped !', 'See \\![a](#gone).', 'gone');
  targets('a link after a stray ![', 'See ![a [b](#gone).', 'gone');
  targets('an image is no link', 'See ![a](#gone).', '');
  targets('a link in a link label', 'See [[a](#one)](#two).', 'two,one');
  targets('a title and <#target>', 'See [a](#one "t") and [b](<#two>).', 'one,two');
  targets('a heading is found', '# Our Team\n\n[a](#our-team) [b](#gone)', 'gone');
  targets('a wide character', '# Café 😀\n\n[a](#café-) [😀](#gone)', 'gone');
  targets('an empty text', '', '');

  fast('[ repeated', '['.repeat(64000));
  fast('![ repeated', '!['.repeat(32000));
  fast('[\\[ repeated', '[\\['.repeat(21000));
  fast('[a](#b repeated', '[a](#b'.repeat(16000));
  fast('[a](#b repeated, an open title at the end', `${'[a](#b'.repeat(16000)} "${'x'.repeat(64000)}`);
};
