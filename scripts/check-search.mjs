// U5: Add Block's search against every query read on the oracle (CAP-U5WORDS.json, CAP-U5PHRASES.json, CAP-U5RULE.json):
// the tiles it shows, in menu order, or No Results.
import { readFileSync } from 'node:fs';
import { addBlockMenuHtml } from '../app/src/menus.js';
import { fontListHtml } from '../app/src/font-list.js';
import { SEARCH_WORDS } from '../app/src/search-words.js';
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
// Site Styles' Search styles (ours): every typed word in a row's name, case and accents ignored, each hit with its path.
const ls = styleRowHits('letter spacing').map((h) => h.path), width = styleRowHits('page width')[0];
for (const [what, ok] of [
  ['letter spacing lists Fonts > Headings > Letter Spacing', ls.includes('Fonts > Headings > Letter Spacing')],
  ['letter spacing lists Fonts > Paragraphs > Letter Spacing', ls.includes('Fonts > Paragraphs > Letter Spacing')],
  ['letter spacing lists nothing outside Fonts', ls.length > 0 && ls.every((p) => p.startsWith('Fonts > '))],
  ['LETTER SPÀCING matches as letter spacing', styleRowHits('LETTER SPÀCING').length === ls.length],
  ["page width's first hit is Spacing's space.width", width?.view === 'Spacing' && width?.key === 'space.width'],
  ['hover lists each button type and Links', styleRowHits('hover').map((h) => h.path).join() === 'Buttons > Primary > Hover effect,Buttons > Secondary > Hover effect,Buttons > Tertiary > Hover effect,Links > Hover Color'],
  ['zzzz finds nothing', styleRowHits('zzzz').length === 0],
  ['an empty box finds nothing', styleRowHits('  ').length === 0],
]) { total++; if (!ok) errors.push(`Search styles: ${what}`); }
if (errors.length) { console.error(errors.slice(0, 20).join('\n')); console.error(`search: ${errors.length} problems in ${total} queries`); process.exit(1); }
console.log(`search ok: ${total} queries`);
