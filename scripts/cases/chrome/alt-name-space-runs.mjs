// scripts/cases/chrome/alt-name-space-runs.mjs: an Image block's file-name alt words (altFromName, alt-context.js) read a
// name holding a long run of spaces in one pass. Its copy counter " (3)" was cut with /\s*\(\d{1,2}\)$/, which V8 retries
// at every space of a run, so a name of 80,000 spaces between two letters took about 8 s and froze the 'No alt text'
// note. The counter and the spaces before it are now cut by trimEnd; every name reads as before.
import { altFromName, altSuggestions } from '../../../app/src/alt-context.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`alt name space runs: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = (what, read, want) => {
    const t = performance.now();
    const got = read();
    const ms = performance.now() - t;
    if (ms > 250) errors.push(`alt name space runs: ${what} took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const run = ' '.repeat(100000);
  fast('100,000 spaces between two words', () => altFromName(`a${run}b`), 'A b');
  fast('100,000 tabs before a file type', () => altFromName(`photo${'\t'.repeat(100000)}x.jpg`), 'Photo x');
  fast('100,000 spaces before an open (', () => altFromName(`fjord${run}(x`), 'Fjord x');
  fast('100,000 spaces before a counter', () => altFromName(`fjord${run}(2).jpg`), 'Fjord');
  fast('two runs of 100,000 spaces', () => altFromName(`a${run}b${run}c (3).png`), 'A b c');
  fast('a linked page named with 100,000 encoded spaces', () => altSuggestions({ href: `https://x.no/hav${'%20'.repeat(100000)}fjell.jpg` }), ['Hav fjell']);

  same('a copy counter and the spaces before it go', [
    'sunset-over-oslo_2.jpg', 'IMG_2041.JPG', 'beach (3).png', 'beach \t\u00a0\u3000(12).png', 'beach(1)', 'folder/hav \u2028 (2).webp',
    'C:\\bilder\\fjord_07.jpg', 'Étude  (4).jpg',
  ].map(altFromName), ['Sunset over oslo', 'Img 2041', 'Beach', 'Beach', 'Beach', 'Hav', 'Fjord', 'Étude']);
  same('a counter of three digits, a bare number or nothing before it stays', [
    'beach (123).png', 'Fjell_123', '2041 (2).jpg', '(1)', '   (1)', 'a  (1) ', 'x(1(2)',
  ].map(altFromName), ['Beach 123', 'Fjell 123', '2041 2', '1', '1', 'A 1', 'X 1']);
  same('a dash or space counter of one or two digits goes', ['Fjell-1', 'Fjell 12'].map(altFromName), ['Fjell', 'Fjell']);
  same('empty names', [altFromName(''), altFromName(undefined), altFromName(null)], ['', '', '']);
  same('suggestions read as before', altSuggestions({ filename: 'IMG_1.jpg', caption: 'Hav     og fjell. Mer', href: 'https://x.no/a/fjord%20%20%20(2).jpg' }),
    ['Hav og fjell.', 'Fjord']);
};
