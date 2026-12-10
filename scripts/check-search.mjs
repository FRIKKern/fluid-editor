// U5: Add Block's search against every query read on the oracle (CAP-U5WORDS.json, CAP-U5PHRASES.json, CAP-U5RULE.json):
// the tiles it shows, in menu order, or No Results.
import { readFileSync } from 'node:fs';
import { runCaseFiles } from './lib/case-files.mjs';
import { addBlockMenuHtml } from '../app/src/menus.js';
import { fontListHtml } from '../app/src/font-list.js';
import { SEARCH_WORDS } from '../app/src/search-words.js';
import { nearTypes } from '../app/src/add-block-fuzzy.js';
import { siteFindRows } from '../app/src/find-pages.js';
import { matchAt, loadCase } from '../app/src/find-case.js';
import { matchSpans, fillWith, patternProblem } from '../app/src/find-pattern.js';
import { lookText, replaceInPlaces, loadLookIn } from '../app/src/find-lookin.js';
import { keepSearch, stepRecent, readRecent } from '../app/src/find-recent.js';
import { words } from '../app/src/section-layouts.js';
import { styleRowHits } from '../app/src/ss-search.js';
import { PALETTES, VARS, BASE_VARS, resolveSiteStyles } from '../app/src/site-style-packs.js';
import { hexOf } from '../app/src/color-math.js';
import { pagerLinks, pagerHtml } from '../app/src/page-pager.js';
import { SYMBOLS, symbolSearch } from '../app/src/text-symbols.js';
import { emojiMatches, emojiAt } from '../app/src/md-emoji.js';
import { pageImages } from '../app/src/sitemap-images.js';
import { sitemapXml } from '../app/src/export-sitemap.js';
import { feedEntries, feedXml, feedLink } from '../app/src/site-feed.js';
import { isoDuration, videoSchema } from '../app/src/video-schema.js';
import { embedPlayer } from '../app/src/embed-players.js';
import { pageSchemaHtml } from '../app/src/page-schema.js';
import { hotListItems, hotListHtml, HOT_LIST_CSS } from '../app/src/hotspots-list.js';
import { PRINT_HIDE, printHideCss, printLinkCss, printHref, printHrefs } from '../app/src/print-clean.js';
import { noteState, notesShown, notesCount, notesText, setNoteDone } from '../app/src/notes-done.js';
import { sectionMatches, markHtml, nextByLetter } from '../app/src/outline-filter.js';
import { demoModel } from '../app/src/demo.js';
import { stepSections, placeWords } from '../app/src/step-where.js';
import { priceOf, menuFromText, looksLikeMenu } from '../app/src/menu-paste.js';
import { toggleMark } from '../app/src/menu-marks.js';
import { marksOf } from '../app/src/menu-filter.js';
import { altSuggestions, cutWords, isCameraName } from '../app/src/alt-context.js';
import { htmlProblems, problemsHtml } from '../app/src/inject-lint.js';
import { nearPages, editDistance, wordsOf, missingSearchHtml } from '../app/src/missing-search.js';
import { missingModel } from '../app/src/page-missing.js';
import { rowKeys, rowMatches, printSheetHtml } from '../app/src/shortcuts-os.js';
import { comboOf, rowsWithCombo, freeText } from '../app/src/shortcuts-catch.js';
import { filterSteps, agoText } from '../app/src/history-filter.js';
import { alertKind } from '../app/src/md-alerts.js';
import { headingSlug } from '../app/src/heading-links.js';
import { PAGE_A11Y_SCRIPT } from '../app/src/page-a11y.js';
import { findable, revealFor, FIND_REVEAL_SCRIPT } from '../app/src/find-reveal.js';
import { ACCORDION_MOTION_SCRIPT } from '../app/src/accordion-motion.js';
import { alertHead } from '../app/src/md-alert-fold.js';
import { markdownHtml } from '../app/src/markdown.js';
import { pairSample, pairSampleHtml } from '../app/src/font-pair-preview.js';
import { pairsFor } from '../app/src/font-pairs.js';
import { pageWords, readMinutes, readingLine } from '../app/src/page-link-time.js';
import { tableMarkdown, alertMarkdown, detailsMarkdown } from '../app/src/md-export-text.js';
import { htmlMarkdown } from '../app/src/export-markdown.js';
import { quotesFor, QUOTE_SETS } from '../app/src/smart-quotes.js';
import { smartEdit } from '../app/src/text-smartpunct.js';
import { findTimes, toLocal, relDay } from '../app/src/local-times.js';
import { templateHits } from '../app/src/addsec-search.js';
import { stemOf, formsMatch, quotedExact, hitsIn } from '../app/src/search-stem.js';
import { addSectionPanelHtml } from '../app/src/add-section.js';
import { pictureDescription, isCameraFiller } from '../app/src/picture-meta.js';

const types = Object.keys(SEARCH_WORDS).map((n) => [n]);
// Where the oracle shows No Results ours may add near matches under Showing results for (add-block-fuzzy.js, ours):
// against the oracle that block counts as its No Results, and is checked on its own below.
const shown = (q) => { const h = addBlockMenuHtml(types, q); return h.includes('am-none') || h.includes('am-near') ? ['No Results'] : [...h.matchAll(/data-add="([^"]+)"/g)].map((m) => m[1]); };
const errors = [];
let total = 0;
// New cases go in scripts/cases/search/<feature>.mjs, one file each (scripts/lib/case-files.mjs), not at the end of this file.
await runCaseFiles('search', { errors, query: (ok, what) => { total++; if (!ok) errors.push(what); } });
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
// Recent (ours): no history draws no Recent head; a history draws it right after Essentials, so Essentials stays the first
// head and keeps its place, newest first, without repeats or unknown types, and Search hides it.
const heads = (h) => [...h.matchAll(/class="am-head">([^<]+)</g)].map((m) => m[1]);
const recentTiles = (h) => [...((h.split('class="am-head">Recent')[1] || '').split('class="am-head">')[0].matchAll(/data-add="([^"]+)"/g))].map((m) => m[1]);
const withRecent = addBlockMenuHtml(types, '', ['Text', 'Button', 'Text', 'Nope']);
for (const [what, ok] of [
  ['no history, no Recent head', !heads(addBlockMenuHtml(types, '', [])).includes('Recent')],
  ['Text then Button: Essentials first, Recent second, its tiles Text, Button', heads(withRecent).slice(0, 2).join() === 'Essentials,Recent' && recentTiles(withRecent).join() === 'Text,Button'],
  ['a history leaves the menu the same up to the end of Essentials', withRecent.split('class="am-head">Recent')[0] === addBlockMenuHtml(types, '', []).split('class="am-head">Sell')[0]],
  ['searching hides Recent', !addBlockMenuHtml(types, 'but', ['Button']).includes('Recent')],
]) { total++; if (!ok) errors.push(`Add Block Recent: ${what}`); }
// Through a typo (ours): a near type shows under Showing results for, nearest first; a word under four letters is never
// fuzzed; an exact or part hit shows alone, as before.
const names = Object.keys(SEARCH_WORDS);
const tilesOf = (q) => [...addBlockMenuHtml(types, q).matchAll(/data-add="([^"]+)"/g)].map((m) => m[1]);
for (const [what, ok] of [
  ['imgae shows Image under Showing results for', addBlockMenuHtml(types, 'imgae').includes('data-add="Image"') && addBlockMenuHtml(types, 'imgae').includes('Showing results for') && tilesOf('imgae')[0] === 'Image'],
  ['te shows no Showing results for', !addBlockMenuHtml(types, 'te').includes('Showing results for')],
  ['buton: Button first', nearTypes('buton', names, SEARCH_WORDS)[0] === 'Button'],
  ['acordion shows Accordion first', tilesOf('acordion')[0] === 'Accordion' && addBlockMenuHtml(types, 'acordion').includes('Showing results for')],
  ['image, an exact hit, shows no Showing results for', !addBlockMenuHtml(types, 'image').includes('Showing results for')],
  ['zzzz still shows No Results', addBlockMenuHtml(types, 'zzzz').includes('am-none')],
]) { total++; if (!ok) errors.push(`Add Block typo: ${what}`); }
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
  ['Whole Word: hour finds no page (hours only), Match Case: Hours finds About once', rowsFor('hour').length === 1 && siteFindRows(sitePagesToFind, 'hour', words, { wordOn: true }).length === 0 && siteFindRows(sitePagesToFind, 'Hours', words, { caseOn: true })[0]?.count === 1],
]) { total++; if (!ok) errors.push(`Find All pages: ${what}`); }
// Find's Match Case and Whole Word (find-case.js, ours): matchAt gives each place the words start, as the switches say;
// a storage that throws keeps both off.
const at = (t, q, how) => JSON.stringify(matchAt(t, q, how));
for (const [what, ok] of [
  ["'art' in 'Start the art', both off: [2, 10]", at('Start the art', 'art', {}) === '[2,10]'],
  ["Whole Word: only the word, [10]", at('Start the art', 'art', { wordOn: true }) === '[10]'],
  ["Match Case: 'art' in 'Art and art', [8]", at('Art and art', 'art', { caseOn: true }) === '[8]'],
  ["Whole Word past an accented letter: 'café' in 'é café', [2]", at('é café', 'café', { wordOn: true }) === '[2]'],
  ['a storage that throws: all off', JSON.stringify(loadCase({ getItem() { throw new Error('no'); } })) === '{"caseOn":false,"wordOn":false,"regexOn":false}'],
]) { total++; if (!ok) errors.push(`Find Match Case and Whole Word: ${what}`); }
// Find's Pattern switch (find-pattern.js, ours): the box read as a regular expression, each match its own length and
// groups; Replace fills $1 and $&; an empty match finds nothing; a pattern that does not read finds nothing, never throws.
{
  const sp = (t, q, how) => matchSpans(t, q, { regexOn: true, ...how }), mail = sp('a@old.example', '(\\w+)@old')[0];
  for (const [what, ok] of [
    ["matchSpans('Mon Tue Wed', 'Mon|Tue') gives at 0 and 4, each len 3", JSON.stringify(sp('Mon Tue Wed', 'Mon|Tue').map((m) => [m.at, m.len])) === '[[0,3],[4,3]]'],
    ["matchSpans('a@old.example', '(\\w+)@old')[0].groups[0] is 'a'", mail?.groups[0] === 'a'],
    ["fillWith('$1@new', that span) is 'a@new'", fillWith('$1@new', mail) === 'a@new'],
    ["matchSpans('bbb', 'a*') is []", sp('bbb', 'a*').length === 0],
    ["patternProblem('(ab') is 'Pattern not valid' and matchSpans('(ab', '(ab') is []", patternProblem('(ab') === 'Pattern not valid' && sp('(ab', '(ab').length === 0],
    ["matchAt('Tea tea', 'TEA', { regexOn, caseOn }) is []", at('Tea tea', 'TEA', { regexOn: true, caseOn: true }) === '[]'],
  ]) { total++; if (!ok) errors.push(`Find pattern: ${what}`); }
}
// Find's Look in (find-lookin.js, ours): link addresses, alt text and button labels besides the words; Replace in an
// address leaves the link's words as they were.
{
  const btn = { type: 'button', label: 'Shop', href: 'http://old.example/shop' };
  const t = { type: 'text', html: '<p>Go <a href="http://old.example">x</a> old.example</p>' };
  const n = replaceInPlaces(t, 'http://old.example', 'https://new.example', ['links']);
  for (const [what, ok] of [
    ["a Button's link address with ['links'] holds 'old.example'", lookText(btn, words, ['links']).includes('old.example')],
    ["the same Button with ['words'] is 'Shop'", lookText(btn, words, ['words']) === 'Shop'],
    ["an Image's alt text with ['alt'] is 'Red door'", lookText({ type: 'image', alt: 'Red door' }, words, ['alt']) === 'Red door'],
    ["replaceInPlaces with ['links'] swaps a Text's address once and leaves its words", n === 1 && t.html === '<p>Go <a href="https://new.example">x</a> old.example</p>'],
    ['a storage that throws: Words alone', JSON.stringify(loadLookIn({ getItem() { throw new Error('no'); } })) === '["words"]'],
  ]) { total++; if (!ok) errors.push(`Find Look in: ${what}`); }
}
// Find's recent searches (find-recent.js, ours): newest first, ten at most, no repeats, never a blank one; ArrowUp (1) and
// ArrowDown (-1) step through them from the typed words (-1); a storage that throws keeps nothing.
{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), eleven = 'abcdefghijk'.split('');
  for (const [what, ok] of [
    ["keepSearch(['b', 'a'], 'a') is ['a', 'b']", same(keepSearch(['b', 'a'], 'a'), ['a', 'b'])],
    ["keepSearch(eleven names, 'x') has 10 with 'x' first", keepSearch(eleven, 'x').length === 10 && keepSearch(eleven, 'x')[0] === 'x'],
    ["keepSearch(['a'], '  ') is ['a']", same(keepSearch(['a'], '  '), ['a'])],
    ["stepRecent(['c', 'b', 'a'], -1, 1) is { at: 0, q: 'c' }", same(stepRecent(['c', 'b', 'a'], -1, 1), { at: 0, q: 'c' })],
    ["stepRecent(['c', 'b', 'a'], 2, 1) stays at 2", stepRecent(['c', 'b', 'a'], 2, 1).at === 2],
    ["stepRecent(['c', 'b'], 0, -1) is { at: -1, q: null }", same(stepRecent(['c', 'b'], 0, -1), { at: -1, q: null })],
    ["after 'bread' then 'cake', two steps back is 'bread'", stepRecent(keepSearch(keepSearch([], 'bread'), 'cake'), 0, 1).q === 'bread'],
    ['a storage that throws: none kept', same(readRecent({ getItem() { throw new Error('x'); } }), [])],
  ]) { total++; if (!ok) errors.push(`Find recent: ${what}`); }
}
// Site Styles' Search styles (ss-search.js, ours): a row by its name, with the views that lead to it; every word must be in
// the name; any case; nothing typed or nothing found gives no hits.
const hitPaths = (q) => styleRowHits(q).map((h) => h.path);
for (const [what, ok] of [
  ['letter spacing: Headings and Paragraphs, all under Fonts', hitPaths('letter spacing').includes('Fonts > Headings > Letter Spacing') && hitPaths('letter spacing').includes('Fonts > Paragraphs > Letter Spacing') && hitPaths('letter spacing').every((p) => p.startsWith('Fonts > '))],
  ['page width: Spacing, space.width first', styleRowHits('page width')[0]?.view === 'Spacing' && styleRowHits('page width')[0]?.key === 'space.width'],
  ['LETTER SPACING finds what letter spacing finds', JSON.stringify(hitPaths('LETTER SPACING')) === JSON.stringify(hitPaths('letter spacing'))],
  ['zzzz and an empty box: no hits', styleRowHits('zzzz').length === 0 && styleRowHits('').length === 0 && styleRowHits('  ').length === 0],
]) { total++; if (!ok) errors.push(`Search styles: ${what}`); }
// Search styles by a colour (ss-search.js, ours): the palette's colours, typed as #hex, list their Edit Palette rows, through
// the real rows and the site's styles as they stand.
{
  const hex = (vars, k) => hexOf(vars[VARS.indexOf(k)]), paths = (q, styles) => styleRowHits(q, styles).map((h) => h.path);
  const picked = { palette: PALETTES[1].id }, accent = hex(resolveSiteStyles(picked).vars, 'accent');
  for (const [what, ok] of [
    ['the default Dark as #hex: Colors > Edit Palette > Dark', paths(hex(BASE_VARS, 'black'), null).includes('Colors > Edit Palette > Dark')],
    ['the default Dark in lower case: the same row', paths(hex(BASE_VARS, 'black').toLowerCase(), null).includes('Colors > Edit Palette > Dark')],
    ['a picked palette\'s Accent as #hex: Colors > Edit Palette > Accent', paths(accent, picked).includes('Colors > Edit Palette > Accent')],
    ['#zzzzzz: no palette row', !paths('#zzzzzz', null).some((p) => p.startsWith('Colors > Edit Palette'))],
  ]) { total++; if (!ok) errors.push(`Search styles by colour: ${what}`); }
}
// Page Links (page-pager.js, ours): Previous and Next follow the header's own pages, outside links skipped; the first page
// has no Previous, a page not in the header neither; the row is a nav named Pages with each page's title and description.
{
  const nav = [{ label: 'Home', href: '/' }, { label: 'About', href: '/about' }, { label: 'Shop', href: 'https://x.co' }, { label: 'Contact', href: '/contact' }];
  const pages = [{ slug: 'home', title: 'Home' }, { slug: 'about', title: 'About' }, { slug: 'contact', title: 'Contact', description: 'Write to us' }];
  const about = pagerLinks(nav, 'about', pages), home = pagerLinks(nav, 'home', pages), gone = pagerLinks(nav, 'missing', pages), html = pagerHtml(about);
  for (const [what, ok] of [
    ['about: prev home, next contact (Shop skipped)', about.prev?.slug === 'home' && about.next?.slug === 'contact' && about.next.href === '/contact'],
    ['home: no prev, next about', home.prev === null && home.next?.slug === 'about'],
    ['a page not in the header: neither', gone.prev === null && gone.next === null && pagerHtml(gone) === ''],
    ['the row: nav aria-label="Pages", Previous: Home, Next: Contact and its description', html.includes('aria-label="Pages"') && html.includes('Previous: Home') && html.includes('Next: Contact') && html.includes('Write to us')],
    ['Export Site: hrefOf gives the file name', pagerLinks(nav, 'about', pages, (s) => `${s}.html`).next?.href === 'contact.html'],
  ]) { total++; if (!ok) errors.push(`Page Links: ${what}`); }
}
// Special Characters on the text bar (text-symbols.js, ours): a character by its name, any case, in group order; nothing typed
// gives every one, nothing found none.
for (const [what, ok] of [
  ['euro: € first', symbolSearch('euro')[0] === '€'],
  ['arrow: → and ←', symbolSearch('arrow').includes('→') && symbolSearch('arrow').includes('←')],
  ['half: ½', symbolSearch('half').includes('½')],
  ['nbsp: the no-break space first', symbolSearch('nbsp')[0] === '\u00a0'],
  ['EURO finds what euro finds', symbolSearch('EURO').join() === symbolSearch('euro').join()],
  ['zzz: none', symbolSearch('zzz').length === 0],
  ['nothing typed: every symbol in group order', symbolSearch('').join() === SYMBOLS.map((s) => s.ch).join() && SYMBOLS.length > 40 && SYMBOLS.every((s, k) => !k || s.group === SYMBOLS[k - 1].group || !SYMBOLS.slice(0, k).some((o) => o.group === s.group))],
]) { total++; if (!ok) errors.push(`Special Characters: ${what}`); }
// Emoji by name in a Markdown field (md-emoji.js, ours): names that start with the letters first, then names holding them;
// fewer than two letters or no name gives none. ':name' counts after a space or a line's start, never in a code span.
{
  const thu = emojiMatches('thu'), at = (t, c) => JSON.stringify(emojiAt(t, c));
  for (const [what, ok] of [
    ["thu: ['thumbsup', '👍'] first, ['thumbsdown', '👎'] in it", thu[0]?.join() === 'thumbsup,👍' && thu.some((r) => r.join() === 'thumbsdown,👎')],
    ['x: none (fewer than two letters)', emojiMatches('x').length === 0],
    ['zzqq: none', emojiMatches('zzqq').length === 0],
    ['at most eight', emojiMatches('ar').length === 8],
    ["'hi :roc' at 7: { start: 3, query: 'roc' }", at('hi :roc', 7) === '{"start":3,"query":"roc"}'],
    ["'a:b' at 3: null", emojiAt('a:b', 3) === null],
    ["'`:smi' at 5: null", emojiAt('`:smi', 5) === null],
    ["in a fence: null", emojiAt('```\n:smi', 8) === null],
  ]) { total++; if (!ok) errors.push(`Markdown emoji: ${what}`); }
}
// Export Site's image sitemap (sitemap-images.js, ours): a page's pictures at their full address, a web address as it is,
// data: pictures, decorative section backgrounds and hidden sections left out, one picture used twice listed once.
{
  const page = '<img src="pictures/cat.jpg" alt="Cat"><img src="https://cdn.test/a.png" alt="A"><img src="data:image/png;base64,AA" alt=""><img src="pictures/cat.jpg" alt="Cat">';
  const xml = sitemapXml('https://example.com', [{ name: 'about.html', text: page }, { name: 'index.html', text: '<p>none</p>' }]);
  const bg = '<section class="page-section"><img class="section-background-image" alt="" src="images/bg.jpg"></section><section class="page-section section-hide--mobile section-hide--desktop"><img src="images/gone.jpg" alt="Gone"></section><img src="images/kept.jpg" alt="Kept">';
  for (const [what, ok] of [
    ['pictures as files and web addresses, data: left out, a repeat once', JSON.stringify(pageImages('https://example.com', 'about.html', page)) === '["https://example.com/pictures/cat.jpg","https://cdn.test/a.png"]'],
    ['sitemap.xml declares xmlns:image', xml.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"')],
    ['sitemap.xml lists two <image:loc>', (xml.match(/<image:loc>/g) || []).length === 2],
    ['a page with no picture writes its <url> as before', xml.includes('<url><loc>https://example.com/</loc></url>')],
    ['decorative background and hidden section left out', JSON.stringify(pageImages('https://example.com', 'index.html', bg)) === '["https://example.com/images/kept.jpg"]'],
  ]) { total++; if (!ok) errors.push(`Image sitemap: ${what}`); }
}
// Export Site's feed (site-feed.js, ours): feed.xml is an Atom feed of the shown pages, a page marked noindex left out,
// newest Save first; every page's head names it.
{
  const xml = feedXml('Site', 'https://a.test', [{ title: 'About', summary: 'Who we are', href: 'https://a.test/about', updated: '2026-12-01T10:00:00Z' }]);
  const files = [
    { name: 'index.html', text: '<head></head><p>Home</p>', time: Date.parse('2026-11-01T00:00:00Z') },
    { name: 'about.html', text: '<head><meta name="robots" content="noindex"></head>' },
    { name: 'contact.html', text: '<head></head><img src="pictures/door.jpg" alt="Door">', time: Date.parse('2026-12-01T00:00:00Z') },
    { name: '404.html', text: '<head></head>' },
    { name: 'site.css', text: '' },
  ];
  const models = [{ title: 'Home', description: 'Fresh bread' }, { title: 'About' }, { title: 'Contact', seoTitle: 'Find us' }, { title: 'Page Not Found' }];
  const got = feedEntries(files, models, 'https://a.test');
  for (const [what, ok] of [
    ['feedXml holds the Atom feed element', xml.includes('<feed xmlns="http://www.w3.org/2005/Atom">')],
    ['feedXml holds one <entry>', (xml.match(/<entry>/g) || []).length === 1],
    ['the entry links its page', xml.includes('<link href="https://a.test/about"/>')],
    ['the entry holds its updated time and summary', xml.includes('<updated>2026-12-01T10:00:00Z</updated>') && xml.includes('<summary>Who we are</summary>')],
    ['feedEntries leaves out the noindex file and 404.html', JSON.stringify(got.map((e) => e.href)) === '["https://a.test/contact.html","https://a.test/"]'],
    ['feedEntries: SEO Title, description, picture', got[0].title === 'Find us' && got[1].summary === 'Fresh bread' && got[0].image === 'https://a.test/pictures/door.jpg'],
    ["feedLink('https://a.test') names the Atom feed", feedLink('https://a.test').includes('application/atom+xml') && feedLink('https://a.test').includes('https://a.test/feed.xml')],
  ]) { total++; if (!ok) errors.push(`Site feed: ${what}`); }
}
// The page's videos in its structured data (video-schema.js, ours): a YouTube embed gives a VideoObject with its player
// and still; a Video block whose file and thumbnail are data: has no address and gives none.
{
  const yt = { title: 'Studio', sections: [{ blocks: [{ type: 'embed', id: 'e1', embedUrl: 'https://youtu.be/abc123XYZ', description: 'Tour' }] }] };
  const data = { title: 'Studio', sections: [{ blocks: [{ type: 'video', id: 'v1', video: { src: 'data:video/mp4;base64,AA', thumb: true, thumbSrc: 'data:image/png;base64,AA', length: '1:05' } }] }] };
  const items = videoSchema(yt, undefined);
  for (const [what, ok] of [
    ['isoDuration(65) is PT1M5S', isoDuration(65) === 'PT1M5S'],
    ['isoDuration(3725) is PT1H2M5S', isoDuration(3725) === 'PT1H2M5S'],
    ['a YouTube embed gives one VideoObject', items.length === 1 && items[0]['@type'] === 'VideoObject'],
    ['its embedUrl holds the video', String(items[0]?.embedUrl).includes('abc')],
    ['its thumbnailUrl is the YouTube still', String(items[0]?.thumbnailUrl).includes('img.youtube.com/vi/abc')],
    ["its description is the block's", items[0]?.description === 'Tour'],
    ['a data: video and thumbnail give none', videoSchema(data, undefined).length === 0],
    ['a hidden section gives none', videoSchema({ ...yt, sections: [{ ...yt.sections[0], hidden: true }] }, undefined).length === 0],
    ['the page schema holds VideoObject', pageSchemaHtml(yt).includes('VideoObject')],
  ]) { total++; if (!ok) errors.push(`Video schema: ${what}`); }
}
// The Embed block's link table, six more services (embed-more.js, ours): Calendly, Typeform, Google Forms, Airtable,
// Figma and Miro links become their own frames, each titled for its service; an unknown address gives none.
{
  const cal = embedPlayer('https://calendly.com/anna/30min');
  for (const [what, ok] of [
    ["a Calendly link is kind 'calendly', 700 px high, titled for Calendly", cal?.kind === 'calendly' && cal.height === 700 && /Calendly/.test(cal.title)],
    ["a Typeform link's src holds 'typeform.com/to/AbC12'", String(embedPlayer('https://form.typeform.com/to/AbC12')?.src).includes('typeform.com/to/AbC12')],
    ["a Google Form link's src holds 'embedded=true'", String(embedPlayer('https://docs.google.com/forms/d/e/XYZ/viewform')?.src).includes('embedded=true')],
    ["an Airtable shared view plays at airtable.com/embed, 533 px", embedPlayer('https://airtable.com/appAbc/shrXyz')?.src === 'https://airtable.com/embed/appAbc/shrXyz' && embedPlayer('https://airtable.com/shrXyz')?.height === 533],
    ["a Figma design link's src holds 'figma.com/embed'", String(embedPlayer('https://www.figma.com/design/KEY/Name')?.src).includes('figma.com/embed')],
    ["a Miro board plays in its live embed, 16:9", embedPlayer('https://miro.com/app/board/uXjV1234=/')?.src === 'https://miro.com/app/live-embed/uXjV1234=/' && embedPlayer('https://miro.com/app/board/uXjV1234=/').height === null],
    ['https://example.com/x gives null', embedPlayer('https://example.com/x') === null],
  ]) { total++; if (!ok) errors.push(`Embed services: ${what}`); }
}
// An Image's hotspot notes as a numbered list under the picture (hotspots-list.js, ours): a point with no title or words
// is left out, the others keep their point's number, a javascript: link becomes none; no points, no list.
{
  const hs = [{ title: 'Door', text: 'Oak' }, { title: '', text: '' }, { title: 'Lamp', href: 'javascript:x' }];
  const safe = (u) => (u && !/^\s*javascript:/i.test(u) ? u : '');
  const html = hotListHtml({ type: 'image', id: 'i1', src: 'a.jpg', hotspots: hs }, safe);
  for (const [what, ok] of [
    ['hotListItems keeps points 1 and 3', JSON.stringify(hotListItems(hs)) === JSON.stringify([{ n: 1, title: 'Door', text: 'Oak' }, { n: 3, title: 'Lamp', href: '' }])],
    ['the list is an ol with two items', /^<ol [^>]*>/.test(html) && (html.match(/<li /g) || []).length === 2],
    ["it holds 'Door'", html.includes('Door')],
    ['the second item keeps its point number 3', html.includes('<li value="3"')],
    ['no points, no list', hotListHtml({ type: 'image', id: 'i2', src: 'a.jpg' }, safe) === ''],
    ['a linked picture writes none', hotListHtml({ type: 'image', id: 'i3', src: 'a.jpg', href: '/x', hotspots: hs }, safe) === ''],
    ["site.css's print block holds HOT_LIST_CSS", /@media print \{\n[^]*?\n\}/.exec(readFileSync(new URL('../app/src/site.css', import.meta.url), 'utf8'))?.[0].includes(HOT_LIST_CSS)],
  ]) { total++; if (!ok) errors.push(`Hotspot list: ${what}`); }
}
// A printed page leaves out screen controls and writes an outside link's address after its words (print-clean.js, ours):
// site.css's print block holds both rules as written; the address loses http(s):// and a trailing slash; a section, a
// page of this site, mailto:, tel:, event: and copy: print nothing; only text links and Buttons are marked.
{
  const print = /@media print \{\n[^]*?\n\}/.exec(readFileSync(new URL('../app/src/site.css', import.meta.url), 'utf8'))?.[0] || '';
  const marked = printHrefs('<p><a href="https://bakery.example/menu.pdf">Menu</a> <a class="sqs-block-button-element" href="http://bakery.example/">Go</a> <a class="image-link" href="https://x.example">P</a> <a href="/about">About</a></p>');
  for (const [what, ok] of [
    ["site.css's print block holds printHideCss() and printLinkCss()", print.includes(printHideCss()) && print.includes(printLinkCss())],
    ["PRINT_HIDE holds '.fe-audio-dock' and '.fe-cookie-ui', not '.accordion-all'", PRINT_HIDE.includes('.fe-audio-dock') && PRINT_HIDE.includes('.fe-cookie-ui') && !PRINT_HIDE.includes('.accordion-all')],
    ["printLinkCss() writes attr(data-print-href) after the link", printLinkCss().includes('a[data-print-href]::after') && printLinkCss().includes('attr(data-print-href)')],
    ["'https://bakery.example/menu.pdf' prints 'bakery.example/menu.pdf'", printHref('https://bakery.example/menu.pdf') === 'bakery.example/menu.pdf'],
    ["'http://bakery.example/' and '//bakery.example/' print 'bakery.example'", printHref('http://bakery.example/') === 'bakery.example' && printHref('//bakery.example/') === 'bakery.example'],
    ["a file on this site prints its path", printHref('/files/menu.pdf') === '/files/menu.pdf'],
    ['#, /about, mailto:, tel:, event: and copy: print nothing', ['#contact', '/about', 'mailto:a@bakery.example', 'tel:+4712345678', 'event:x', 'copy:x'].every((h) => printHref(h) === '')],
    ['a text link and a Button are marked, an image link and a page link are not', marked.includes('<a href="https://bakery.example/menu.pdf" data-print-href="bakery.example/menu.pdf">') && marked.includes('data-print-href="bakery.example">Go') && (marked.match(/data-print-href/g) || []).length === 2],
    ['marking twice adds nothing', printHrefs(marked) === marked],
  ]) { total++; if (!ok) errors.push(`Print clean: ${what}`); }
}
// Done notes (notes-done.js, ours): Show done off leaves the done note out of the Notes list, on keeps both; the heading
// counts them; Copy as text holds the open ones; a tick is one change, and a block with no note cannot be ticked.
{
  const rows = [{ bid: 'a', note: 'x' }, { bid: 'b', note: 'y', noteDone: true }], b = { note: 'z' };
  for (const [what, ok] of [
    ["notesShown(rows, false) keeps only 'a'", notesShown(rows, false).map((r) => r.bid).join() === 'a'],
    ['notesShown(rows, true) keeps both', notesShown(rows, true).map((r) => r.bid).join() === 'a,b'],
    ["notesCount(rows) is '1 open, 1 done'", notesCount(rows) === '1 open, 1 done'],
    ["notesText(rows, () => 'Image 2') is 'Image 2: x'", notesText(rows, () => 'Image 2') === 'Image 2: x'],
    ["noteState: 'open', then ticked 'done', then unticked 'open'", noteState(b) === 'open' && setNoteDone(b, true) === 'Note done' && noteState(b) === 'done'
      && setNoteDone(b, true) === null && setNoteDone(b, false) === 'Note reopened' && noteState(b) === 'open' && !('noteDone' in b)],
    ['a block with no note has no state and takes no tick', noteState({}) === '' && setNoteDone({}, true) === null],
  ]) { total++; if (!ok) errors.push(`Done notes: ${what}`); }
}
// The Sections list's Filter box and type-ahead (outline-filter.js, ours): a section matches when its words hold every typed
// word, case and accents ignored; the typed words show bold in a name; a typed letter goes to the next name starting with it.
{
  const s0 = demoModel().sections[0], word = words(s0.blocks.find((b) => b.type === 'text') || {}).split(' ').filter(Boolean).pop();
  const cafe = { id: 'x', blocks: [{ id: 'y', type: 'text', html: '<p>Our café</p>' }] };
  for (const [what, ok] of [
    [`the demo's first section holds '${word}', a word of its first Text block`, !!word && sectionMatches(s0, words, word)],
    ["the demo's first section does not hold 'zzqq'", !sectionMatches(s0, words, 'zzqq')],
    ["'CAFE' finds a section holding 'café'", sectionMatches(cafe, words, 'CAFE')],
    ['every typed word must be held', !sectionMatches(cafe, words, 'cafe zzqq') && sectionMatches(cafe, words, 'our cafe')],
    ['no words: every section matches', sectionMatches(s0, words, '  ')],
    ["a section with no words is found as 'blank'", sectionMatches({ id: 'e', blocks: [] }, words, 'blank')],
    ["markHtml bolds 'Café' for 'cafe'", markHtml('Café menu', 'cafe') === '<b>Café</b> menu'],
    ['markHtml escapes the name', markHtml('A & <b>', 'a') === '<b>A</b> &amp; &lt;b&gt;'],
    ["after Contact, 'c' goes to Credits", nextByLetter(['About', 'Contact', 'Credits'], 1, 'c') === 2],
    ["after Credits, 'c' goes round to Contact", nextByLetter(['About', 'Contact', 'Credits'], 2, 'C') === 1],
    ["no name starts with 'z': -1", nextByLetter(['About'], 0, 'z') === -1],
  ]) { total++; if (!ok) errors.push(`Sections filter: ${what}`); }
}
// Menu paste (menu-paste.js, ours): plain menu text pasted into a Menu's box is written in its pattern, a price at a
// line's end kept with its sign as written; text with no prices or already in the pattern pastes as it is.
{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [what, ok] of [
    ["priceOf('Margherita ..... $12') is Margherita, $12", same(priceOf('Margherita ..... $12'), { name: 'Margherita', price: '$12' })],
    ["priceOf('Margherita – 12,50 €') is Margherita, 12,50 €", same(priceOf('Margherita – 12,50 €'), { name: 'Margherita', price: '12,50 €' })],
    ["priceOf('Margherita 12.50') is Margherita, 12.50", same(priceOf('Margherita 12.50'), { name: 'Margherita', price: '12.50' })],
    ["priceOf('Pizzas') is null", priceOf('Pizzas') === null],
    ['menuFromText writes a section and two priced items', menuFromText('Pizzas\nMargherita 12\nTomato, basil\nMarinara 10') === 'Pizzas\n--------\n\nMargherita\nTomato, basil\n12\n\nMarinara\n10'],
    ["looksLikeMenu('just words\\nmore') is false", looksLikeMenu('just words\nmore') === false],
    ['looksLikeMenu of priced lines is true', looksLikeMenu('Pizzas\nMargherita 12') === true],
    ['looksLikeMenu of text in the pattern is false', looksLikeMenu('Pizzas\n------\n\nMargherita\n$12') === false],
  ]) { total++; if (!ok) errors.push(`Menu paste: ${what}`); }
}
// Menu marks (menu-marks.js, ours): a press puts the mark in brackets at the end of the caret's item's name line, or takes
// it off; a heading takes none; the filter chips read what it writes (menu-filter.js).
{
  const t = 'Pizzas\n--------\n\nMargherita\nTomato, basil\n$12';
  const v = toggleMark(t, 30, 'V'), gf = v && toggleMark(v.text, v.caret, 'GF'), off = gf && toggleMark(gf.text, gf.caret, 'V');
  for (const [what, ok] of [
    ["V with the caret on Margherita's description writes 'Margherita (V)'", v?.text === 'Pizzas\n--------\n\nMargherita (V)\nTomato, basil\n$12'],
    ["GF on that writes 'Margherita (V, GF)'", gf?.text.includes('\nMargherita (V, GF)\n')],
    ["V again writes 'Margherita (GF)'", off?.text.includes('\nMargherita (GF)\n')],
    ['the caret stays where it was in the item', off?.text.slice(off.caret).startsWith('mato, basil')],
    ['a caret on a section heading takes no mark', toggleMark(t, 2, 'V') === null],
    ["marksOf of 'Margherita (GF)' reads GF", JSON.stringify(marksOf(off?.text.split('\n')[3])) === '["GF"]'],
    ["marksOf of 'Margherita (V, GF)' reads V and GF", JSON.stringify(marksOf('Margherita (V, GF)')) === '["V","GF"]'],
  ]) { total++; if (!ok) errors.push(`Menu marks: ${what}`); }
}
// Alt text words (alt-context.js, ours): an Image's Title, its Caption's first sentence and its link's words, cut at a word;
// a camera's file name is never offered.
{
  const cut = cutWords('a '.repeat(100), 125);
  for (const [what, ok] of [
    ["a Title and Caption give the title and the caption's first sentence", JSON.stringify(altSuggestions({ title: 'Our bakery', caption: 'Fresh bread every morning. Open at 7.', filename: 'IMG_2041.jpg' })) === '["Our bakery","Fresh bread every morning."]'],
    ['IMG_2041 is a camera name', isCameraName('IMG_2041')],
    ['DSC0001 is a camera name', isCameraName('DSC0001')],
    ['Bakery front is not a camera name', !isCameraName('Bakery front')],
    ['cutWords stays within 125 letters and ends without a space', cut.length <= 125 && cut.length > 0 && !cut.endsWith(' ')],
    ['an empty block gets no suggestions', JSON.stringify(altSuggestions({})) === '[]'],
    ['a site page link gives its title, equal ones once', JSON.stringify(altSuggestions({ title: 'Menu', href: '/menu' }, () => 'Menu')) === '["Menu"]'],
    ["another site's link gives its address's last part", JSON.stringify(altSuggestions({ href: 'https://example.com/fresh-bread' })) === '["Fresh bread"]'],
  ]) { total++; if (!ok) errors.push(`Alt words: ${what}`); }
}
// Code Injection's checks (inject-lint.js, ours): what would break the published page, with its line; void tags are fine.
for (const [what, ok] of [
  ["an unclosed <div> on line 1 is named", JSON.stringify(htmlProblems('<div>\n<p>hi</p>', 'footer')) === '[{"line":1,"words":"<div> is never closed"}]'],
  ['a stray </span> closes nothing', htmlProblems('</span>', 'footer')[0]?.words.includes('closes nothing')],
  ['a script without its end wants </script>', htmlProblems('<script>\nx<1', 'footer')[0]?.words.includes('</script>')],
  ['meta and br in the head are fine', JSON.stringify(htmlProblems('<meta charset="utf-8"><br>', 'head')) === '[]'],
  ['a <div> in the head does not belong there', htmlProblems('<div></div>', 'head')[0]?.words.includes('does not belong in the head')],
  ['a quote never closed is named on its line', htmlProblems('<p>\n<a href="x>hi</a>', 'footer')[0]?.line === 2 && htmlProblems('<p>\n<a href="x>hi</a>', 'footer')[0].words.includes('quote')],
  ['comments and closed scripts are fine', JSON.stringify(htmlProblems('<!-- <div> -->\n<script>if (a<b) x("</div>")</script>', 'footer')) === '[]'],
  ['the list names the line', problemsHtml([{ line: 4, words: '<div> is never closed' }]).includes('Line 4: &lt;div&gt; is never closed')],
]) { total++; if (!ok) errors.push(`Code Injection checks: ${what}`); }
// Page Not Found's help (missing-search.js, ours): the closest pages by letters or a word in common, none when too far;
// the address's words prefill Search the site, whose rows hold each page's words.
{
  const two = [{ name: 'about', title: 'About' }, { name: 'services', title: 'Services' }];
  const box = missingSearchHtml('/opening-hours', two);
  for (const [what, ok] of [
    ["nearPages('abuot') is ['about']", JSON.stringify(nearPages('abuot', two)) === '["about"]'],
    ["nearPages('about-us') is ['about']", JSON.stringify(nearPages('about-us', two)) === '["about"]'],
    ["nearPages('servces') is ['services']", JSON.stringify(nearPages('servces', two)) === '["services"]'],
    ["nearPages('zzzzzz') is []", JSON.stringify(nearPages('zzzzzz', two)) === '[]'],
    ["editDistance('servces', 'services') is 1", editDistance('servces', 'services') === 1],
    ["editDistance('abuot', 'about') is 1 (two letters swapped)", editDistance('abuot', 'about') === 1],
    ["wordsOf('/opening-hours') is 'opening hours'", wordsOf('/opening-hours') === 'opening hours'],
    ["wordsOf('/123') is ''", wordsOf('/123') === ''],
    ['the box is prefilled with the words and has a row per page', box.includes('value="opening hours"') && (box.match(/class="fe-missing-hit"/g) || []).length === 2],
    ["missingModel('abuot') holds 'Did you mean' and a link to /about", /Did you mean <a class="fe-missing-near-link" href="\/about">About<\/a>\?/.test(missingModel('abuot').sections[0].blocks[0].html)],
    ["missingModel('zzzzzz') holds no 'Did you mean' but Search the site", !missingModel('zzzzzz').sections[0].blocks[0].html.includes('Did you mean') && missingModel('zzzzzz').sections[0].blocks[0].html.includes('Search the site')],
    ['the handlers hold no raw < or >', !/on(input|submit)="[^"]*[<>]/.test(box)],
  ]) { total++; if (!ok) errors.push(`Page Not Found help: ${what}`); }
}
// The Keyboard Shortcuts sheet for either system (shortcuts-os.js, ours): Mod+Shift+Z as Windows and as a Mac writes it,
// 'ctrl+d' on Windows finds Duplicate, and the printed page holds every group and no search box. The rows are read from
// shortcuts-sheet.js's SHORTCUTS (that module needs a page to load).
{
  const src = readFileSync(new URL('../app/src/shortcuts-sheet.js', import.meta.url), 'utf8');
  const str = String.raw`(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")`;
  const rows = [...src.matchAll(new RegExp(String.raw`^  \[${str}, ${str}, ${str}`, 'gm'))].map((m) => ({ group: m[1] ?? m[2], label: m[3] ?? m[4], keys: (m[5] ?? m[6]).replace(/\\(.)/g, '$1') }));
  const groups = [...new Set(rows.map((r) => r.group))], page = printSheetHtml(rows, 'win');
  for (const [what, ok] of [
    ['SHORTCUTS read: Blocks, Writing, Code, Page and Keyboard reach', ['Blocks', 'Writing', 'Code', 'Page', 'Keyboard reach'].every((g) => groups.includes(g)) && rows.length > 40],
    ["rowKeys({ keys: 'Mod+Shift+Z' }, 'win') is ['Ctrl', 'Shift', 'Z']", JSON.stringify(rowKeys({ keys: 'Mod+Shift+Z' }, 'win')) === '["Ctrl","Shift","Z"]'],
    ["rowKeys({ keys: 'Mod+Shift+Z' }, 'mac') is ['⌘', '⇧', 'Z']", JSON.stringify(rowKeys({ keys: 'Mod+Shift+Z' }, 'mac')) === '["⌘","⇧","Z"]'],
    ["a row's own keys: Ctrl+G on a Mac is Alt+G on Windows", rowKeys({ keys: 'Ctrl+G', own: { win: 'Alt+G' } }, 'win').join() === 'Alt,G' && rowKeys({ keys: 'Ctrl+G', own: { win: 'Alt+G' } }, 'mac').join() === '⌃,G'],
    ["'ctrl+d' on Windows finds Duplicate", JSON.stringify(rows.filter((r) => rowMatches(r, 'ctrl+d', 'win')).map((r) => r.label)) === '["Duplicate"]'],
    ["'⌘d' on a Mac finds Duplicate", rows.filter((r) => rowMatches(r, '⌘d', 'mac')).map((r) => r.label).join() === 'Duplicate'],
    ["printSheetHtml(rows, 'win') holds every group's name, Windows in its heading, and no 'ks-search' or button", groups.every((g) => page.includes(`<h2>${g}</h2>`)) && page.includes('<h1>Keyboard Shortcuts (Windows)</h1>') && !page.includes('ks-search') && !page.includes('<button') && !page.includes('<input')],
  ]) { total++; if (!ok) errors.push(`Shortcuts for either system: ${what}`); }
  // Shortcut catch (shortcuts-catch.js, ours): Press keys turns a keydown into the row's keys; a lone modifier is none;
  // the rows with exactly those keys, or the words that say no shortcut uses them.
  const names = (combo, on) => rowsWithCombo(rows, combo, on).map((r) => r.label).join();
  for (const [what, ok] of [
    ["comboOf({ metaKey, shiftKey, code: 'KeyD' }, 'mac') is 'Mod+Shift+D'", comboOf({ metaKey: true, shiftKey: true, code: 'KeyD', key: 'D' }, 'mac') === 'Mod+Shift+D'],
    ["comboOf({ ctrlKey, code: 'KeyC' }, 'win') is 'Mod+C'", comboOf({ ctrlKey: true, code: 'KeyC', key: 'c' }, 'win') === 'Mod+C'],
    ["comboOf({ ctrlKey, code: 'KeyG' }, 'mac') is 'Ctrl+G'", comboOf({ ctrlKey: true, code: 'KeyG', key: 'g' }, 'mac') === 'Ctrl+G'],
    ["comboOf({ shiftKey, key: 'Shift' }, 'mac') is null", comboOf({ shiftKey: true, key: 'Shift', code: 'ShiftLeft' }, 'mac') === null],
    ["rowsWithCombo(SHORTCUTS, 'Mod+D', 'mac') names Duplicate", names('Mod+D', 'mac') === 'Duplicate'],
    ["Ctrl+D on Windows finds Duplicate", names(comboOf({ ctrlKey: true, code: 'KeyD', key: 'd' }, 'win'), 'win') === 'Duplicate'],
    ["Cmd+Alt+5 finds Heading 1 to 4; Shift+/ finds This sheet", names('Mod+Alt+5', 'mac') === 'Heading 1 to 4' && names('Shift+/', 'mac') === 'This sheet'],
    ["rowsWithCombo(SHORTCUTS, 'Mod+Shift+J', 'mac') is []", rowsWithCombo(rows, 'Mod+Shift+J', 'mac').length === 0],
    ["freeText('Mod+Shift+J', 'mac') says 'No shortcut uses ⌘⇧J'", freeText('Mod+Shift+J', 'mac') === 'No shortcut uses ⌘⇧J' && freeText('Mod+Shift+J', 'win') === 'No shortcut uses Ctrl+Shift+J'],
  ]) { total++; if (!ok) errors.push(`Shortcut catch: ${what}`); }
}
// The Undo history's Filter box (history-filter.js, ours): every typed word in the step's name, any case, from the whole
// list with each step's place; an empty box keeps all; each row's time rounded down.
{
  const names = ['Moved Image 1', 'Heading changed', 'Moved Text 2'], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [what, ok] of [
    ["filterSteps(names, 'moved') gives steps 0 and 2", same(filterSteps(names, 'moved'), [{ i: 0, name: 'Moved Image 1' }, { i: 2, name: 'Moved Text 2' }])],
    ["filterSteps(names, 'moved text') gives only step 2", same(filterSteps(names, 'moved text'), [{ i: 2, name: 'Moved Text 2' }])],
    ["filterSteps(names, '') gives all three", same(filterSteps(names, ''), names.map((name, i) => ({ i, name })))],
    ["agoText(30000) is 'now'", agoText(30000) === 'now'],
    ["agoText(150000) is '2 min'", agoText(150000) === '2 min'],
    ["agoText(7200000) is '2 h'", agoText(7200000) === '2 h'],
  ]) { total++; if (!ok) errors.push(`Undo history filter: ${what}`); }
}
// A Markdown quote's GitHub alert marker (md-alerts.js, ours): [!TIP] and its kin, any case, draw as a Text callout;
// an unknown marker and a plain quote stay quotes.
{
  const tip = markdownHtml('> [!TIP]\n> Bring water');
  const fold = markdownHtml('> [!NOTE]- More\n> Hidden words'), titled = markdownHtml('> [!TIP] Packing list\n> Water');
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [what, ok] of [
    ["alertKind('[!Warning]') is 'warning'", alertKind('[!Warning]') === 'warning'],
    ["alertKind('[!FOO]') is null", alertKind('[!FOO]') === null],
    ["markdownHtml('> [!TIP]\\n> Bring water') is a tip callout titled Tip holding <p>Bring water</p>, no <blockquote>", tip.includes('fe-callout-tip') && tip.includes('<span>Tip</span>') && tip.includes('<p>Bring water</p>') && !tip.includes('<blockquote>') && !tip.includes('[!TIP]')],
    ["markdownHtml('> [!FOO]\\n> x') stays a quote with its words", /<blockquote>[^]*\[!FOO\]/.test(markdownHtml('> [!FOO]\n> x'))],
    ["markdownHtml('> plain words') holds <blockquote>", markdownHtml('> plain words').includes('<blockquote>') && !markdownHtml('> plain words').includes('fe-callout')],
    ["alertHead('[!TIP] Packing list') is { kind: 'tip', title: 'Packing list', fold: null }", same(alertHead('[!TIP] Packing list'), { kind: 'tip', title: 'Packing list', fold: null })],
    ["alertHead('[!NOTE]-') has fold 'shut'", alertHead('[!NOTE]-')?.fold === 'shut'],
    ["alertHead('[!warning]+ Mind the gap') is { kind: 'warning', title: 'Mind the gap', fold: 'open' }", same(alertHead('[!warning]+ Mind the gap'), { kind: 'warning', title: 'Mind the gap', fold: 'open' })],
    ["alertHead('[!FOO] x') is null", alertHead('[!FOO] x') === null],
    ["markdownHtml('> [!NOTE]- More\\n> Hidden words') is a shut <details> with a <summary> titled More", fold.includes('<details') && fold.includes('<summary') && fold.includes('More') && fold.includes('Hidden words') && !fold.includes(' open')],
    ["markdownHtml('> [!NOTE]+ More\\n> x') is an open <details>", markdownHtml('> [!NOTE]+ More\n> x').includes('<details class="fe-alert-fold" open>')],
    ["markdownHtml('> [!TIP] Packing list\\n> Water') is a tip titled Packing list, named 'Tip: Packing list', no <blockquote>", titled.includes('<span>Packing list</span>') && titled.includes('aria-label="Tip: Packing list"') && !titled.includes('<blockquote>')],
  ]) { total++; if (!ok) errors.push(`Markdown alerts: ${what}`); }
}
// Site Styles' Pairs with samples (font-pair-preview.js, ours): the heading in the Headings font over a paragraph line in the
// Paragraphs font, whichever list the row is in; drawing only, so a search finds the same rows as before.
{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), html = pairSampleHtml(pairSample('h', 'Lora', 'Inter'));
  const styles = demoModel().siteStyles || {}, rowsOf = (h) => [...h.matchAll(/data-ss-font="([^"]+)"/g)].map((m) => m[1]);
  const found = rowsOf(fontListHtml(styles, 'p', 'lor')), paired = pairsFor(styles, 'p').fonts, all = fontListHtml(styles, 'p');
  for (const [what, ok] of [
    ["pairSample('h', 'Lora', 'Inter') gives { heading: 'Lora', paragraph: 'Inter' }", same(pairSample('h', 'Lora', 'Inter'), { heading: 'Lora', paragraph: 'Inter' })],
    ["pairSample('p', 'Inter', 'Lora') gives { heading: 'Lora', paragraph: 'Inter' }", same(pairSample('p', 'Inter', 'Lora'), { heading: 'Lora', paragraph: 'Inter' })],
    ['pairSampleHtml holds both fonts in font-family and the two sample lines', /class="ss-fl-pair-h" style="font-family:&quot;Lora&quot;[^>]*>Fresh bread daily</.test(html) && /class="ss-fl-pair-p" style="font-family:&quot;Inter&quot;[^>]*>Baked each morning with flour from the mill down the road\.</.test(html)],
    ["fontListHtml(demo styles, 'p', 'lor') finds only fonts holding 'lor', Lora among them, with no samples", found.length > 0 && found.includes('Lora') && found.every((f) => f.toLowerCase().includes('lor')) && !fontListHtml(styles, 'p', 'lor').includes('ss-fl-pair')],
    ["fontListHtml(demo styles, 'p') draws one sample per Pairs with font, and the samples add no rows", (all.match(/class="ss-fl-pair /g) || []).length === paired.length && rowsOf(all).length === rowsOf(all.replace(/<span class="ss-fl-pair [^]*?<\/span><\/span>/g, '')).length],
  ]) { total++; if (!ok) errors.push(`Pairs with samples: ${what}`); }
}
// A Content Link card's reading line (page-link-time.js, ours): Text, Markdown, Quote and Accordion words at 230 a minute,
// rounded up; none under 50 words; the picture count past three; the words in the page's language.
{
  const page = (n, pics = 0) => ({ sections: [{ blocks: [{ type: 'text', html: `<p>${Array(n).fill('word').join(' ')}</p>` }, ...Array(pics).fill({ type: 'image', src: '/a.jpg' })] }] });
  for (const [what, ok] of [
    ["pageWords of a Text '<p>one two three</p>' and a Markdown '# Four five' is 5", pageWords({ sections: [{ blocks: [{ type: 'text', html: '<p>one two three</p>' }, { type: 'markdown', text: '# Four five' }] }] }) === 5],
    ['readMinutes(460) is 2 and readMinutes(461) is 3', readMinutes(460) === 2 && readMinutes(461) === 3],
    ["readingLine of a 40-word page is ''", readingLine(page(40), 'en') === ''],
    ["readingLine of a 700-word page is '4 min read'", readingLine(page(700), 'en') === '4 min read'],
    ["readingLine of a 700-word page in 'no' is '4 min lesing'", readingLine(page(700), 'no') === '4 min lesing'],
    ["readingLine of a 700-word page with 12 pictures is '4 min read · 12 pictures', with 3 no count", readingLine(page(700, 12)) === '4 min read · 12 pictures' && readingLine(page(700, 3)) === '4 min read'],
  ]) { total++; if (!ok) errors.push(`Content Link reading line: ${what}`); }
}
// Export Markdown's Text and Accordion forms (md-export-text.js, ours): a Text table as a pipe table, a merged one kept as
// HTML and named, a callout as a GitHub alert with its title first, an Accordion item as a <details> section.
{
  const left = [], merged = '<table><tr><td colspan="2">x</td></tr></table>';
  for (const [what, ok] of [
    ["tableMarkdown of Item/Price with 'Tea | hot' and a bold 3 is a pipe table, the pipe escaped", tableMarkdown('<table><tr><th>Item</th><th>Price</th></tr><tr><td>Tea | hot</td><td><b>3</b></td></tr></table>') === '| Item | Price |\n| --- | --- |\n| Tea \\| hot | **3** |'],
    ['tableMarkdown of a table with a colspan is null', tableMarkdown(merged) === null],
    ["htmlMarkdown keeps a merged table as HTML and names it in left", htmlMarkdown(`<p>a</p>${merged}`, left) === `a\n\n${merged}` && left.length === 1],
    ["alertMarkdown('tip', 'Note well', 'Be on time') is a TIP alert with its title first", alertMarkdown('tip', 'Note well', 'Be on time') === '> [!TIP]\n> **Note well**\n> Be on time'],
    ["detailsMarkdown('Hours', 'Mon-Fri') holds '<summary>Hours</summary>' and the words", detailsMarkdown('Hours', 'Mon-Fri').includes('<summary>Hours</summary>') && detailsMarkdown('Hours', 'Mon-Fri').includes('\nMon-Fri\n')],
  ]) { total++; if (!ok) errors.push(`Export Markdown Text forms: ${what}`); }
}
// Typed quotes curl the page language's way (smart-quotes.js, text-smartpunct.js; ours): « » with no-break spaces in
// French, „ “ in German, 「」 in Japanese, English for a language without its own; ' after a letter stays the apostrophe.
{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [what, ok] of [
    ["quotesFor('fr').double is ['«\\u00a0', '\\u00a0»']", same(quotesFor('fr').double, ['«\u00a0', '\u00a0»'])],
    ["quotesFor('de').double is ['„', '“']", same(quotesFor('de').double, ['„', '“'])],
    ["quotesFor('ja').double is ['「', '」']", same(quotesFor('ja').double, ['「', '」'])],
    ["quotesFor('xx') and quotesFor() are the English set", quotesFor('xx') === QUOTE_SETS.en && quotesFor() === QUOTE_SETS.en],
    ["smartEdit(' ', '\"', 'de').text is '„'", smartEdit(' ', '"', 'de')?.text === '„'],
    ["smartEdit('Haus', '\"', 'de').text is '“'", smartEdit('Haus', '"', 'de')?.text === '“'],
    ["smartEdit('don', \"'\", 'fr').text is '’'", smartEdit('don', "'", 'fr')?.text === '’'],
    ["smartEdit('', '\"') is still the English '“'", smartEdit('', '"')?.text === '“'],
  ]) { total++; if (!ok) errors.push(`Smart quotes by language: ${what}`); }
}
// Times with a zone and full dates in the visitor's terms on the published page (local-times.js, ours): a time needs a
// zone, prices and years are left alone, and a date says its weekday and how far it is.
{
  const pick = (f) => ({ h: f.h, m: f.m, zone: f.zone }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const now = new Date('2026-12-03T12:00:00Z'), both = findTimes('Doors open 18:00 CET, show at 6pm EST');
  for (const [what, ok] of [
    ["findTimes('Doors open 18:00 CET, show at 6pm EST') gives 18:00 CET and 18:00 EST", same(both.map(pick), [{ h: 18, m: 0, zone: 'CET' }, { h: 18, m: 0, zone: 'EST' }])],
    ["findTimes('Costs 18.00 kr in 2026') gives none", findTimes('Costs 18.00 kr in 2026').length === 0],
    ["findTimes('Opens at 18:00 today') gives none", findTimes('Opens at 18:00 today').length === 0],
    ["findTimes('2026-12-24 18:00 UTC') gives one time on 2026-12-24", same(findTimes('2026-12-24 18:00 UTC').map((f) => [f.date, f.h, f.zone]), [['2026-12-24', 18, 'UTC']])],
    ["findTimes('10:00 Europe/Oslo') gives 10:00 Europe/Oslo", same(findTimes('10:00 Europe/Oslo').map(pick), [{ h: 10, m: 0, zone: 'Europe/Oslo' }])],
    ["findTimes('Dec 24, 2026 and 24 December 2026') gives two dates", same(findTimes('Dec 24, 2026 and 24 December 2026').map((f) => f.date), ['2026-12-24', '2026-12-24'])],
    ["toLocal({ date: '2026-12-24', h: 18, m: 0, zone: 'UTC' }, 'America/New_York') is '13:00'", toLocal({ date: '2026-12-24', h: 18, m: 0, zone: 'UTC' }, 'America/New_York') === '13:00'],
    ["relDay('2026-12-24', 2026-12-03 noon, 'en') is 'Thursday, in 3 weeks'", relDay('2026-12-24', now, 'en') === 'Thursday, in 3 weeks'],
    ["relDay('2026-12-02', 2026-12-03 noon, 'en') is 'yesterday'", relDay('2026-12-02', now, 'en') === 'yesterday'],
    ["relDay('2026-12-03', 2026-12-03 noon, 'en') is 'today'", relDay('2026-12-03', now, 'en') === 'today'],
  ]) { total++; if (!ok) errors.push(`Local times: ${what}`); }
}
// Add a Section's search (addsec-search.js, ours): typed words find templates by name, category or words across every
// category, case and accents ignored, and saved sections by name under Saved; the panel draws the hits in place of the tiles.
{
  const keys = (q, saved = []) => templateHits(q, saved).map((h) => h.key ?? `saved:${h.entry.name}`);
  const panel = addSectionPanelHtml('Intro', [], 'medium', null, 'faq'), none = addSectionPanelHtml('Intro', [], 'medium', null, 'zzz');
  for (const [what, ok] of [
    ["templateHits('faq', []) is the three FAQs keys in their order", keys('faq').join() === 'faqs-accordion,faqs-side,faqs-button'],
    ["templateHits('MAP', []) holds 'contact-map'", keys('MAP').includes('contact-map')],
    ["templateHits('Máp', []) holds 'contact-map' (accents ignored)", keys('Máp').includes('contact-map')],
    ["templateHits('team three', []) is ['team-three']", keys('team three').join() === 'team-three'],
    ["templateHits('zzz', []) is []", templateHits('zzz', []).length === 0],
    ["templateHits('', []) is []", templateHits('', []).length === 0 && templateHits('   ', []).length === 0],
    ["templateHits('menu', [Menu card]) lists that saved entry under Saved, after the templates", (() => { const h = templateHits('menu', [{ name: 'Menu card', section: { blocks: [] } }]); return h.at(-1)?.cat === 'Saved' && h.at(-1).entry.name === 'Menu card' && h.filter((x) => x.cat === 'Saved').length === 1 && h.some((x) => x.cat === 'Menus'); })()],
    ["the panel with 'faq' draws the box holding faq and the three FAQs tiles under FAQs, no Intro tile", panel.includes('class="as-find" data-as-search') && panel.includes('value="faq"') && (panel.match(/data-as-template="faqs-/g) || []).length === 3 && !panel.includes('data-as-template="intro-') && panel.includes('as-hits-cat">FAQs<')],
    ["the panel with 'zzz' says No sections match with a Clear button", none.includes('No sections match') && none.includes('data-as-clear')],
    ['the panel with no words draws the box and the category tiles', /data-as-search[^>]*value=""/.test(addSectionPanelHtml('Intro')) && addSectionPanelHtml('Intro').includes('data-as-template="intro-') && !addSectionPanelHtml('Intro').includes('as-hits')],
  ]) { total++; if (!ok) errors.push(`Add a Section search: ${what}`); }
}
// A published Search Field finds a word's other forms (search-stem.js, ours): plurals and common endings fold together in the
// page's language, words under three letters are never stemmed, quoted words match letter by letter only.
{
  const forms = (text, q, lang = 'en') => hitsIn(text, q, lang).map((h) => `${text.slice(h.at, h.at + h.length)}${h.exact ? '' : '~'}`).join();
  for (const [what, ok] of [
    ["stemOf('shoes', 'en') equals stemOf('shoe', 'en')", stemOf('shoes', 'en') === stemOf('shoe', 'en')],
    ["stemOf('booking', 'en') equals stemOf('booked', 'en')", stemOf('booking', 'en') === stemOf('booked', 'en')],
    ["stemOf('cities', 'en') equals stemOf('city', 'en')", stemOf('cities', 'en') === stemOf('city', 'en')],
    ["stemOf('bilene', 'nb-NO') equals stemOf('bil', 'nb-NO')", stemOf('bilene', 'nb-NO') === stemOf('bil', 'nb-NO')],
    ["formsMatch('book', 'bookings', 'en') is true", formsMatch('book', 'bookings', 'en') === true],
    ["formsMatch('at', 'atlas', 'en') is false (under three letters)", formsMatch('at', 'atlas', 'en') === false],
    ["formsMatch('shoe', 'shoes', 'fr') is false (no stems in French)", formsMatch('shoe', 'shoes', 'fr') === false],
    ["quotedExact('\"book\" hours') gives { exact: ['book'], loose: ['hours'] }", JSON.stringify(quotedExact('"book" hours')) === JSON.stringify({ exact: ['book'], loose: ['hours'] })],
    ["hitsIn('Booked, booking or book', 'booking') finds booking exactly, then Booked and book whole", forms('Booked, booking or book', 'booking') === 'booking,Booked~,book~'],
    ["hitsIn('New shoes', 'shoe') marks shoe inside shoes once, exact", forms('New shoes', 'shoe') === 'shoe'],
    ["hitsIn('Two cities', 'city') marks cities whole", forms('Two cities', 'city') === 'cities~'],
    ["hitsIn('booked', '\"booking\"') finds nothing (quoted)", forms('booked', '"booking"') === ''],
  ]) { total++; if (!ok) errors.push(`Search Field forms: ${what}`); }
}
// Undo and Redo say which section a step happened in (step-where.js): a block's section found from its id in the stored
// label; the section in view left out; several sections counted; none, nothing more.
{
  const model = demoModel(), [sA, sB] = model.sections, t = sB.blocks[0].id;
  for (const [what, ok] of [
    [`stepSections('Moved ${t} to 2/3/5/9') gives the section holding the block`, JSON.stringify(stepSections(`Moved ${t} to 2/3/5/9`, model)) === JSON.stringify([sB.id])],
    ["stepSections of a site-wide step is []", stepSections('Site Styles fonts changed', model).length === 0],
    ['placeWords([sidB], model, sidA) is \' in \' and its name', placeWords([sB.id], model, sA.id).startsWith(' in ') && placeWords([sB.id], model, sA.id).length > 4 && placeWords([sB.id], model, sA.id).length <= 4 + 25],
    ['placeWords([sidA], model, sidA) is empty', placeWords([sA.id], model, sA.id) === ''],
    ["placeWords([sidA, sidB], model, null) is ' in 2 sections'", placeWords([sA.id, sB.id], model, null) === ' in 2 sections'],
    ["placeWords([], model, null) is empty", placeWords([], model, null) === ''],
    ["a named section goes by its name", placeWords([sB.id], { sections: [sA, { ...sB, name: 'About' }] }, sA.id) === ' in About'],
  ]) { total++; if (!ok) errors.push(`step place: ${what}`); }
}
// A dropped picture's alt text from the description inside the file (picture-meta.js): EXIF ImageDescription, an XMP
// dc:description, camera filler ignored, nothing found gives ''. The JPEGs are made here, SOI + one APP segment + EOI.
{
  const seg = (mark, body) => [0xff, mark, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
  const jpeg = (...segs) => new Uint8Array([0xff, 0xd8, ...segs.flat(), 0xff, 0xd9]);
  const bytesOf = (s) => [...new TextEncoder().encode(s)];
  const desc = bytesOf('Harbour at dawn\0');
  // Little-endian TIFF: header, IFD0 at 8 with one entry, ImageDescription (0x010E, ASCII) at 26.
  const tiff = [0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x0e, 0x01, 2, 0, desc.length, 0, 0, 0, 26, 0, 0, 0, 0, 0, 0, 0, ...desc];
  const exif = jpeg(seg(0xe1, [...bytesOf('Exif\0\0'), ...tiff]));
  const xmp = jpeg(seg(0xe1, bytesOf('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description><dc:description><rdf:Alt><rdf:li>Red door</rdf:li></rdf:Alt></dc:description></rdf:Description></rdf:RDF></x:xmpmeta>')));
  const none = jpeg(seg(0xe0, bytesOf('JFIF\0\x01\x01\0\0\x01\0\x01\0\0')));
  for (const [what, ok] of [
    ["a JPEG's Exif ImageDescription 'Harbour at dawn' gives 'Harbour at dawn'", pictureDescription(exif) === 'Harbour at dawn'],
    ["an XMP dc:description 'Red door' gives 'Red door'", pictureDescription(xmp) === 'Red door'],
    ["isCameraFiller('OLYMPUS DIGITAL CAMERA') is true", isCameraFiller('OLYMPUS DIGITAL CAMERA') === true],
    ["isCameraFiller('SONY DSC') is true", isCameraFiller('SONY DSC') === true],
    ["isCameraFiller('Harbour at dawn') is false", isCameraFiller('Harbour at dawn') === false],
    ['a JPEG with neither gives an empty description', pictureDescription(none) === ''],
  ]) { total++; if (!ok) errors.push(`Picture description: ${what}`); }
}
// A published heading's '#' link (heading-links.js): ids as md-anchor-check.js makes them, a taken one numbered on, and
// the page script that draws the buttons parses and carries them.
{
  let parses = true;
  try { new Function(PAGE_A11Y_SCRIPT); } catch { parses = false; }
  for (const [what, ok] of [
    ["headingSlug('Our Team!') is 'our-team'", headingSlug('Our Team!', new Set()) === 'our-team'],
    ["headingSlug('Our Team') with our-team taken is 'our-team-2'", headingSlug('Our Team', new Set(['our-team'])) === 'our-team-2'],
    ["headingSlug('Über uns') is 'über-uns'", headingSlug('Über uns', new Set()) === 'über-uns'],
    ["headingSlug('') is 'section'", headingSlug('', new Set()) === 'section'],
    ['PAGE_A11Y_SCRIPT parses', parses],
    ['PAGE_A11Y_SCRIPT holds bindHeadingLinks', PAGE_A11Y_SCRIPT.includes('bindHeadingLinks')],
  ]) { total++; if (!ok) errors.push(`Heading links: ${what}`); }
}
// The browser's own Find on a published page (find-reveal.js): a match in a closed accordion item presses its title, in a
// folded Read more unfolds it, in a Menu not shown picks its tab; a closed part waits as hidden="until-found".
{
  let parses = true;
  try { new Function(FIND_REVEAL_SCRIPT); } catch { parses = false; }
  for (const [what, ok] of [
    ["revealFor a closed accordion item is 'press'", revealFor({ kind: 'accordion', open: false }) === 'press'],
    ['revealFor an open accordion item is null', revealFor({ kind: 'accordion', open: true }) === null],
    ["revealFor a folded Read more is 'unfold'", revealFor({ kind: 'readmore', open: false }) === 'unfold'],
    ["revealFor a Menu not shown is 'tab'", revealFor({ kind: 'menu', shown: false }) === 'tab'],
    ["findable({ hidden: true, kind: 'accordion' }) is 'until-found'", findable({ hidden: true, kind: 'accordion' }) === 'until-found'],
    ['findable of a shown part is null', findable({ hidden: false, kind: 'menu' }) === null],
    ['FIND_REVEAL_SCRIPT parses', parses],
    ['ACCORDION_MOTION_SCRIPT carries it', ACCORDION_MOTION_SCRIPT.includes(FIND_REVEAL_SCRIPT)],
  ]) { total++; if (!ok) errors.push(`Find reveal: ${what}`); }
}
if (errors.length) { console.error(errors.slice(0, 20).join('\n')); console.error(`search: ${errors.length} problems in ${total} queries`); process.exit(1); }
console.log(`search ok: ${total} queries`);
