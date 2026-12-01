// U5: Add Block's search against every query read on the oracle (CAP-U5WORDS.json, CAP-U5PHRASES.json, CAP-U5RULE.json):
// the tiles it shows, in menu order, or No Results.
import { readFileSync } from 'node:fs';
import { addBlockMenuHtml } from '../app/src/menus.js';
import { fontListHtml } from '../app/src/font-list.js';
import { SEARCH_WORDS } from '../app/src/search-words.js';
import { siteFindRows } from '../app/src/find-pages.js';
import { words } from '../app/src/section-layouts.js';
import { styleRowHits } from '../app/src/ss-search.js';

const types = Object.keys(SEARCH_WORDS).map((n) => [n]);
const shown = (q) => { const h = addBlockMenuHtml(types, q); return h.includes('am-none') ? ['No Results'] : [...h.matchAll(/data-add="([^"]+)"/g)].map((m) => m[1]); };
const errors = [];
let total = 0;
for (const f of ['CAP-U5WORDS', 'CAP-U5PHRASES', 'CAP-U5RULE']) {
  const reads = JSON.parse(readFileSync(new URL(`../parity/findings/${f}.json`, import.meta.url))).reads?.words || {};
  if (!Object.keys(reads).length) errors.push(`${f}: holds no reads, nothing to check`);
  for (const [q, want] of Object.entries(reads)) {
    total++;
    const got = shown(q);
    if (got.join() !== want.join()) errors.push(`${f} "${q}": oracle ${want.join(', ')}; ours ${got.join(', ')}`);
  }
}
// A typed & or " is written back into the search box's value as typed, escaped once: never bare, never twice.
for (const [q, want] of [['&', 'value="&amp;"'], ['&amp;', 'value="&amp;amp;"'], ['"', 'value="&quot;"']]) {
  for (const [box, html] of [['Add Block', addBlockMenuHtml([['Text']], q)], ['font list', fontListHtml({}, 'h', q)]]) {
    total++;
    if (!html.includes(want)) errors.push(`${box} search "${q}": wants ${want}; ours ${html.match(/value="[^"]*"?/)?.[0]}`);
  }
}
// Recent (ours): no history draws no Recent head; a history draws it first, newest first, without repeats or unknown types,
// and Search hides it.
const heads = (h) => [...h.matchAll(/class="am-head">([^<]+)</g)].map((m) => m[1]);
const recentTiles = (h) => [...(h.split('class="am-head">Essentials')[0].matchAll(/data-add="([^"]+)"/g))].map((m) => m[1]);
for (const [what, ok] of [
  ['no history, no Recent head', !heads(addBlockMenuHtml(types, '', [])).includes('Recent')],
  ['Text then Button: Recent first, its tiles Text, Button', heads(addBlockMenuHtml(types, '', ['Text', 'Button', 'Text', 'Nope']))[0] === 'Recent' && recentTiles(addBlockMenuHtml(types, '', ['Text', 'Button', 'Text', 'Nope'])).join() === 'Text,Button'],
  ['searching hides Recent', !addBlockMenuHtml(types, 'but', ['Button']).includes('Recent')],
]) { total++; if (!ok) errors.push(`Add Block Recent: ${what}`); }
// Find's All pages (find-pages.js, ours): one row per other page holding the words, its count of matching blocks and the
// first one's words round the match; an empty query gives none; any case matches, as findBlocks does.
const text = (id, html) => ({ id, type: 'text', html });
const sitePagesToFind = [
  { name: 'about', title: 'About', sections: [{ id: 's1', blocks: [text('t1', '<p>Our opening hours</p>'), text('t2', '<p>Hours change in summer</p>')] }] },
  { name: 'shop', title: 'Shop', sections: [{ id: 's2', blocks: [text('t3', '<p>Buy a mug</p>')] }] },
];
const rowsFor = (q) => siteFindRows(sitePagesToFind, q, words);
for (const [what, ok] of [
  ['hours: one row, About, count 2, its snippet holds the words', JSON.stringify(rowsFor('hours').map((r) => [r.name, r.title, r.count])) === '[["about","About",2]]' && /hours/i.test(rowsFor('hours')[0]?.snippet || '')],
  ['an empty query gives no rows', rowsFor('').length === 0 && rowsFor('   ').length === 0],
  ['HOURS finds what hours finds', JSON.stringify(rowsFor('HOURS')) === JSON.stringify(rowsFor('hours'))],
]) { total++; if (!ok) errors.push(`Find All pages: ${what}`); }
// Site Styles' Search styles (ss-search.js, ours): a row by its name, with the views that lead to it; every word must be in
// the name; any case; nothing typed or nothing found gives no hits.
const hitPaths = (q) => styleRowHits(q).map((h) => h.path);
for (const [what, ok] of [
  ['letter spacing: Headings and Paragraphs, all under Fonts', hitPaths('letter spacing').includes('Fonts > Headings > Letter Spacing') && hitPaths('letter spacing').includes('Fonts > Paragraphs > Letter Spacing') && hitPaths('letter spacing').every((p) => p.startsWith('Fonts > '))],
  ['page width: Spacing, space.width first', styleRowHits('page width')[0]?.view === 'Spacing' && styleRowHits('page width')[0]?.key === 'space.width'],
  ['LETTER SPACING finds what letter spacing finds', JSON.stringify(hitPaths('LETTER SPACING')) === JSON.stringify(hitPaths('letter spacing'))],
  ['zzzz and an empty box: no hits', styleRowHits('zzzz').length === 0 && styleRowHits('').length === 0 && styleRowHits('  ').length === 0],
]) { total++; if (!ok) errors.push(`Search styles: ${what}`); }
if (errors.length) { console.error(errors.slice(0, 20).join('\n')); console.error(`search: ${errors.length} problems in ${total} queries`); process.exit(1); }
console.log(`search ok: ${total} queries`);
