// scripts/cases/chrome/md-anchor-repeated-headings.mjs: the Markdown Preview's broken-link check (md-anchor-check.js) knows
// a heading by the id the published page gives it (heading-links.js): a repeated heading is numbered on (#intro, #intro-2),
// H1 to H4 keep their older id too, the words are read in NFC, and an id="" in the text's raw HTML is taken first, so a link
// to any of those is not listed as broken.
import { mdBrokenAnchors } from '../../../app/src/md-anchor-check.js';

export default function mdAnchorRepeatedHeadings({ errors }) {
  const targets = (text, ids) => mdBrokenAnchors(text, ids).map((b) => b.target);
  const say = (what, got) => errors.push(`md anchor repeated headings: ${what}, got ${JSON.stringify(got)}`);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  const twice = targets('## Intro\n\ntext\n\n## Intro\n\n[a](#intro) [b](#intro-2) [c](#intro-3)');
  if (!same(twice, ['intro-3'])) say('a second ## Intro is #intro-2, and only #intro-3 is broken', twice);

  const three = targets('# FAQ\n\n## FAQ\n\n##### FAQ\n\n[a](#faq-2) [b](#faq-3)');
  if (three.length) say('three headings of the same words are #faq, #faq-2 and #faq-3, whatever their level', three);

  const literal = targets('## Intro 2\n\n## Intro\n\n## Intro\n\n[a](#intro-2) [b](#intro-3)');
  if (literal.length) say("a heading 'Intro 2' takes #intro-2, so the second Intro is #intro-3", literal);

  const edges = targets('## — Our Team —\n\n##### — Fine print —\n\n[a](#our-team) [b](#-our-team-) [c](#fine-print) [d](#-fine-print-)');
  if (!same(edges, ['-fine-print-'])) say('a heading with dashes at its edges is #our-team; an H2 keeps its older #-our-team-, an H5 has only #fine-print', edges);

  const marks = targets('## Café\n\n[a](#caf%C3%A9)');
  if (marks.length) say('a heading with a combining accent is read in NFC, as the page reads it: #café', marks);

  const setext = targets('Prices\n---\n\n# Prices\n\n[a](#prices-2) [b](#team)', ['team-2']);
  if (!same(setext, ['team'])) say('a Setext heading counts in order; a missing #team is still broken', setext);

  // An H5 has no older id, so it is numbered past the H2s' older ids; each H2 then takes its own older id back.
  const order = targets('##### Intro\n\n## Intro\n\n## Intro\n\n[a](#intro) [b](#intro-2) [c](#intro-3) [d](#intro-4)');
  if (!same(order, ['intro-4'])) say('an H5 Intro before two H2s is #intro-3, the H2s #intro and #intro-2', order);

  // An id in the text's own HTML is taken before any heading, as the page takes it: two ## a after <div id="a"> are #a-2
  // and #a-3, and their older ids are numbered past it the same way.
  const raw = targets('<div id="a"></div>\n\n## a\n\n## a\n\n[w](#a) [x](#a-2) [y](#a-3) [z](#a-4)');
  if (!same(raw, ['a-4'])) say('after <div id="a"> two ## a are #a-2 and #a-3, and only #a-4 is broken', raw);

  // Many repeats stay linear: the check runs on every Preview draw (counting on one by one took 17 s for these).
  const t0 = performance.now();
  const many = targets(`${'## Our team news this week and next\n\n'.repeat(8000)}[a](#our-team-news-this-week-and-next-8000) [b](#our-team-news-this-week-and-next-8001)`);
  const ms = performance.now() - t0;
  if (!same(many, ['our-team-news-this-week-and-next-8001'])) say('the 8000th repeated heading is numbered 8000', many);
  if (ms > 2000) say('8000 repeated headings take over 2 s to check', Math.round(ms));
}
