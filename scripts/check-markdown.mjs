// T10: our Markdown reader against the oracle's HTML for 19 samples (parity/findings/CAP-T10MD.json),
// 25 more (CAP-T10MD9.json) and 4 on an empty block and rules (CAP-93MDEMBED.json); 38 unsafe inputs
// (raw HTML treated as untrusted); and a four-tick fence holding a three-tick line and a
// definition-shaped line, both kept as code. Also the Link button on fences and definitions, and the
// unsafe inputs' script and data hrefs through the link editor, social links, published buttons and stored text links.
// Runs in npm run check.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { medianRunTimes, unitBaseline } from './lib/case-timing.mjs';
import { mapMarkdownDestinations, markdownHtml, unwrapUnsafeLinks } from '../app/src/markdown.js';
import { mdLinkIn, mdSetLink, mdChangeLink, mdPasteLink, mdPasteTable, mdCode, mdFence, mdTaskToggle, mdEnter, mdBackspace, mdLines } from '../app/src/markdown-edit.js';
import { linkKind, linkValue } from '../app/src/link-kinds.js';
import { eventHref, parseEvent, icsText, googleCalendarUrl } from '../app/src/calendar-link.js';
import { tidyTable, addTableRow } from '../app/src/md-table.js';
import { mdShiftHeadings } from '../app/src/md-heading-shift.js';
import { headingsOf } from '../app/src/md-outline-move.js';
import { mdRenumber } from '../app/src/md-renumber.js';
import { htmlToMarkdown, mdPasteRich } from '../app/src/md-html-paste.js';
import { expandAbbr, abbrEdit } from '../app/src/code-abbr.js';
import { wordAt, sameWordSpans, replaceAllSpans } from '../app/src/code-same.js';
import { safeHref, socialKind, socialHtml, renderSection, standinHtml } from '../app/src/render.js';
import { demoModel } from '../app/src/demo.js';
import { xIntent } from '../app/src/quote-share.js';
import { printAddress } from '../app/src/print-qr.js';
import { chartMarkdown, menuMarkdown, frontMatter } from '../app/src/md-export-blocks.js';
import { pageMarkdown } from '../app/src/export-markdown.js';
import { copyAsMarkdown, copyAsHtml, copyAsRows, bindCopyAs } from '../app/src/block-copy-as.js';
import { formMarkdown } from '../app/src/md-export-form.js';
import { linkMarkdown } from '../app/src/md-export-links.js';
import { markdownCopies, llmsTxt, withMarkdownCopies } from '../app/src/export-llms.js';
import { codeFileName, extOfMode } from '../app/src/code-download.js';
import { lineRange, CODE_LINES_SCRIPT } from '../app/src/code-lines.js';
import { QUOTE_LINK_SCRIPT } from '../app/src/quote-link.js';
import { mdBrokenAnchors, mdAnchorCount, mdAnchorRowsHtml } from '../app/src/md-anchor-check.js';
import { labelCells, TABLE_CARDS_CSS } from '../app/src/table-cards.js';
import { headingFixOf, fixHeadingHtml, fixAllPlan, applyHeadingFixes } from '../app/src/page-check-fix.js';
import { countWords, countLine, charsLine, blockCountHtml } from '../app/src/text-count.js';

const F = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T10MD.json', import.meta.url)));
let bad = 0, n = 0;
const steps = F.steps;
// The read that belongs to the setCode at k: only up to the next setCode, so a lost read never borrows the next sample's.
const readOf = (steps, k) => {
  for (let j = k + 1; j < steps.length && steps[j][0] !== 'setCode'; j++) if (steps[j][0] === 'read') return steps[j];
};
for (let k = 0; k < steps.length; k++) {
  if (steps[k][0] !== 'setCode') continue;
  const read = readOf(steps, k);
  if (!read) { bad++; console.error(`CAP-T10MD step ${k}: setCode with no read`); continue; }
  if (!F.reads[read[1]]) { bad++; console.error(`CAP-T10MD step ${k}: read "${read[1]}" has no entry in reads`); continue; }
  const name = read[1], want = F.reads[name].htmlOf.replace(/©/g, '&copy;'), got = markdownHtml(steps[k][1]);
  n++;
  if (got !== want) { bad++; console.error(`Markdown ${name}:\n  ours   ${JSON.stringify(got)}\n  oracle ${JSON.stringify(want)}`); }
}
if (n !== 19) { bad++; console.error(`expected 19 samples, read ${n}`); }
// Further samples, mixed ones among them (CAP-T10MD9.json). Whitespace between tags aside, as the block's HTML is read.
const F9 = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T10MD9.json', import.meta.url)));
const squeeze = (t) => t.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
const differentHtml = (got, want) => squeeze(got) !== squeeze(want);
// Compare text even when the tags match. Do not borrow a later sample's read.
assert.equal(differentHtml('<p>Red</p>   <p>Blue</p>', '<p>Red</p><p>Blue</p>'), false);
assert.equal(differentHtml('<p>red</p>', '<p>Red</p>'), true);
assert.equal(readOf([['setCode', 'A'], ['setCode', 'B'], ['read', 'B']], 0), undefined);
let n9 = 0;
for (let k = 0; k < F9.steps.length; k++) {
  if (F9.steps[k][0] !== 'setCode') continue;
  const read = readOf(F9.steps, k);
  if (!read) { bad++; console.error(`CAP-T10MD9 step ${k}: setCode with no read`); continue; }
  if (!F9.reads[read[1]]) { bad++; console.error(`CAP-T10MD9 step ${k}: read "${read[1]}" has no entry in reads`); continue; }
  const name = read[1], want = F9.reads[name].htmlOf.replace(/©/g, '&copy;');
  const got = markdownHtml(F9.steps[k][1]) || F9.reads['empty on the page'].htmlOf; // nothing to show is the placeholder, and the block writes that
  n9++; n++;
  if (differentHtml(got, want)) {
    bad++;
    console.error(`Markdown ${name}:\n  ours   ${JSON.stringify(got)}\n  oracle ${JSON.stringify(want)}`);
  }
}
if (n9 !== 25) { bad++; console.error(`expected 25 further samples, read ${n9}`); }
// What Bold and Bulleted List write on an empty block, and two rules (CAP-93MDEMBED.json): "* " alone is text, not a list.
const R93 = JSON.parse(readFileSync(new URL('../parity/findings/CAP-93MDEMBED.json', import.meta.url))).reads;
for (const name of ['bold empty', 'bullet empty', 'rule alone', 'rule between']) {
  const r = R93[name], got = markdownHtml(r.codeText);
  n++;
  if (got !== r.htmlOf) { bad++; console.error(`Markdown ${name}:\n  ours   ${JSON.stringify(got)}\n  oracle ${JSON.stringify(r.htmlOf)}`); }
}
// A ```` fence holds a ``` line and a definition-shaped line: both stay code.
{
  const got = markdownHtml('````\n```\n\n[x]: y\n````'), want = '<pre><code>```\n\n[x]: y\n</code></pre>';
  n++;
  if (got !== want) { bad++; console.error(`Markdown long fence:\n  ours   ${JSON.stringify(got)}\n  want   ${JSON.stringify(want)}`); }
}
// The Link button reads fences and definitions as the page does: a fence holds no link, a definition under text is text,
// so a reference under it has no address, the first definition of a label wins, and a <url> definition's address drops the <>.
for (const [name, v, at, want] of [
  ['link in long fence', '````\n```\n[a](b)\n````', 12, 'no link'],
  ['link in indented fence', '  ```\n[a](b)\n  ```', 8, 'no link'],
  ['definition under text', 'p\n[a]: x\n\n[a]', 13, null],
  ['first definition wins', '[a]\n\n[a]: x\n[a]: y', 1, 'x'],
  ['definition in <>', '[a]\n\n[a]: <u>', 1, 'u'],
  ['inline title', '[a](https://x.org "T")', 1, 'https://x.org'],
  ['inline <> with a space', '[a](<https://x.org/a b>)', 1, 'https://x.org/a b'],
  ['balanced parens', '[a](https://en.wikipedia.org/wiki/F_(b))', 1, 'https://en.wikipedia.org/wiki/F_(b)'],
  ['escaped paren', '[a](x\\)y)', 1, 'x)y'],
]) {
  const l = mdLinkIn(v, at, at), got = l ? l.href : 'no link';
  n++;
  if (got !== want) { bad++; console.error(`Link button ${name}:\n  ours   ${JSON.stringify(got)}\n  want   ${JSON.stringify(want)}`); }
}
// Nothing here may reach a page as live markup: not one of these is read on the oracle.
const UNSAFE = [
  '<script>alert(1)</script>', '<SCRIPT SRC=x></SCRIPT>', 'a <script>alert(1)</script> b', '<script>alert(1)', '<style>x{}</style>',
  '<img src=x onerror=alert(1)>', '<b onclick="alert(1)">x</b>', "<div onmouseover='alert(1)'>x</div>", '<a href="javascript:alert(1)">x</a>',
  '<a href="JaVaScRiPt:alert(1)">x</a>', '<a href="java&#115;cript:alert(1)">x</a>', '<a href="&#106;avascript:alert(1)">x</a>', '<a href=" javascript:alert(1)">x</a>',
  '<a href="java\tscript:alert(1)">x</a>', '<a href="vbscript:x">x</a>', '<a href="data:text/html,<script>alert(1)</script>">x</a>',
  '[x](javascript:alert(1))', '[x](JAVASCRIPT:alert(1) "t")', '[x](java&#115;cript:alert(1))', '![x](javascript:alert(1))', '[x][r]\n\n[r]: javascript:alert(1)',
  '<iframe src="javascript:alert(1)"></iframe>', '<svg onload=alert(1)>', '<object data=x></object>', '<img src="x" onerror="alert(1)"', '<img src=x onerror=alert(1)//',
  '<svg><script>alert(1)</script></svg>', '<math><a href="javascript:alert(1)">x</a></math>', '<scr<script>ipt>alert(1)</script>', '<<script>alert(1)</script>',
  '<!-- x --><img src=x onerror=alert(1)>', '<!--><img src=x onerror=alert(1)>-->', '<p title="><script>alert(1)</script>">x</p>', '`<script>` <img src=x onerror=alert(1)>',
  '<input onfocus=alert(1) autofocus>', '<form action="javascript:alert(1)"><button>x</button></form>', '<base href="javascript:alert(1)//">', '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">',
];
// Tags as a browser would see them: none may be a dropped kind, carry a handler, or point at a script.
const tags = (html) => [...html.matchAll(/<([a-z][a-z\d-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)];
for (const s of UNSAFE) {
  const html = markdownHtml(s);
  n++;
  const why = tags(html).flatMap(([, name, rest]) => [
    /^(script|style|iframe|svg|math|object|embed|base|meta|link|form|input|button)$/i.test(name) && `tag ${name}`,
    /\son[a-z]+\s*=/i.test(rest) && 'handler',
    /(?:href|src|action)\s*=\s*["']?[^"'>]*(?:java|vb)script/i.test(rest) && 'script link',
    /(?:href|src)\s*=\s*["']?\s*data:/i.test(rest) && 'data link',
  ].filter(Boolean));
  if (why.length) { bad++; console.error(`Unsafe ${JSON.stringify(s)}: ${why.join(', ')}\n  ${html}`); }
}
// The same script and data hrefs typed in the link editor, a social link or a published button are no link at all.
const scriptHrefs = UNSAFE.flatMap((s) => [...s.matchAll(/href="([^"]*)"|\]\(([^\s()]+(?:\([^\s)]*\))?)|^\[r\]: (\S+)/gm)].map((m) => m[1] ?? m[2] ?? m[3]))
  .filter((h) => /(?:java|vb)script:|data:/i.test(h.replace(/\s/g, '')));
if (scriptHrefs.length < 8) { bad++; console.error(`expected at least 8 script or data hrefs in UNSAFE, read ${scriptHrefs.length}`); }
for (const h of scriptHrefs) {
  const got = [linkValue(h), socialKind(h), safeHref(h)];
  n++;
  if (got[0] !== '' || got[1] !== null || got[2] !== '') { bad++; console.error(`Unsafe href ${JSON.stringify(h)}: linkValue ${JSON.stringify(got[0])}, socialKind ${JSON.stringify(got[1])}, safeHref ${JSON.stringify(got[2])}`); }
}
// A stored Text block or form message link with such an href keeps its words and loses the link.
for (const h of scriptHrefs) {
  const out = unwrapUnsafeLinks(`<p>a <a href="${h.replace(/"/g, '&quot;')}" target="_blank"><strong>x</strong></a> b</p>`);
  n++;
  if (out !== '<p>a <strong>x</strong> b</p>') { bad++; console.error(`Stored link ${JSON.stringify(h)}: ${out}`); }
}
n++;
const kept = '<p><a href="https://example.com/x">x</a> <a href="#top">y</a></p>';
if (unwrapUnsafeLinks(kept) !== kept) { bad++; console.error(`Stored safe links: ${unwrapUnsafeLinks(kept)}`); }
n++;
if (linkValue('example.com/x') !== 'https://example.com/x') { bad++; console.error(`linkValue example.com/x: ${JSON.stringify(linkValue('example.com/x'))}`); }
// link hosts: a port or letters beyond English in a typed host still get https://; a lone word, a path and a kept scheme stay; an email gets mailto:.
for (const [typed, want] of [['example.com:8080/shop', 'https://example.com:8080/shop'], ['localhost:3000', 'https://localhost:3000'],
  ['bücher.de/kontakt', 'https://bücher.de/kontakt'], ['例え.jp', 'https://例え.jp'], ['about', 'about'], ['/contact', '/contact'], ['tel:12345', 'tel:12345'],
  // An email address gets mailto:; one already written, or an address with a user before the host, stays as it is.
  ['hello@bakery.no', 'mailto:hello@bakery.no'], [' a.b@bücher.de ', 'mailto:a.b@bücher.de'], ['mailto:x@y.no', 'mailto:x@y.no'], ['https://u@x.no', 'https://u@x.no']]) {
  n++;
  if (linkValue(typed) !== want) { bad++; console.error(`link hosts: linkValue(${JSON.stringify(typed)}) is ${JSON.stringify(linkValue(typed))}, want ${JSON.stringify(want)}`); }
}
// Add Link and a changed link write an address with a space or a parenthesis so the page still reads it as a link to that address.
const typedLink = (name, value, href) => { n++; const html = markdownHtml(value), want = `<a href="${href}">word</a>`; if (!html.includes(want)) { bad++; console.error(`${name}: ${JSON.stringify(value)} renders ${html}, want ${want}`); } };
typedLink('mdSetLink with a space', mdSetLink('word', 0, 4, 'https://x.org/a b').value, 'https://x.org/a b');
typedLink('mdChangeLink with a parenthesis', mdChangeLink('[word](https://x.org)', mdLinkIn('[word](https://x.org)', 1, 1), 'https://x.org/a)b').value, 'https://x.org/a)b');
// A social link, a button and a Newsletter's Description and Disclaimer with a refused or empty address link nowhere: no href,
// no new window, the words kept. A safe button link keeps its href and New Tab.
const base = demoModel().sections[0], layout = base.blocks[0].layout;
const icons = socialHtml({ id: 's' }, { socialLinks: [{ url: 'javascript:alert(1)' }, { url: '' }] }).match(/<a class="sqs-svg-icon--wrapper[^>]*>/g) || [];
n++;
if (icons.length !== 2 || icons.some((a) => /\shref=|target=/.test(a))) { bad++; console.error(`Social link with a refused or empty address: ${icons.join(' ')}`); }
// Show Names: each link holds its network's name, an unknown site its host, in a Column; off draws no name.
const namedLinks = [{ url: 'https://www.linkedin.com/in/x' }, { url: 'https://shop.example.com' }];
const named = socialHtml({ id: 's1', showNames: true, socialLayout: 'column' }, { socialLinks: namedLinks }), namedAs = named.match(/<a [^>]*>.*?<\/a>/g) || [];
n++;
if (namedAs.length !== 2 || !namedAs[0].includes('<span class="si-name">LinkedIn</span>') || !namedAs[1].includes('<span class="si-name">shop.example.com</span>') || !named.includes('social-names-column')) { bad++; console.error(`Social Links with Show Names in a Column: ${named}`); }
n++;
if (socialHtml({ id: 's1', socialLayout: 'column' }, { socialLinks: namedLinks }).includes('si-name')) { bad++; console.error('Social Links with Show Names off still draws a name'); }
const buttonTag = (b) => renderSection({ ...base, blocks: [{ id: 'b', layout, type: 'button', label: 'Go', ...b }] }, { sections: [] }).match(/<a class="sqs-block-button-element[^>]*>/)?.[0] || '';
for (const href of ['', 'javascript:alert(1)']) {
  const a = buttonTag({ href, newTab: true });
  n++;
  if (!a || /\shref=|target=/.test(a)) { bad++; console.error(`Button with href ${JSON.stringify(href)}: ${a || 'no link drawn'}`); }
}
n++;
if (!/ href="\/about" target="_blank"/.test(buttonTag({ href: '/about', newTab: true }))) { bad++; console.error(`Button /about with New Tab: ${buttonTag({ href: '/about', newTab: true })}`); }
const nl = standinHtml({ id: 'n', standin: 'newsletter', nlDesc: '<p>a <a href="javascript:alert(1)">x</a></p>', nlDisc: '<p><a href="data:text/html,y">y</a> b</p>' });
n++;
if (/javascript:|data:/i.test(nl) || !nl.includes('a x</p>') || !nl.includes('<p>y b</p>')) { bad++; console.error(`Newsletter Description and Disclaimer with unsafe links: ${nl.match(/newsletter-form-header-description.*?<\/div>|newsletter-form-footnote.*?<\/div>/g)}`); }
// A web address pasted over words in one line links them, the caret after the closing parenthesis; anything else pastes as text.
const pasted = mdPasteLink('see docs', 4, 8, 'https://x.io');
n++;
if (pasted?.value !== 'see [docs](https://x.io)' || pasted.start !== 24 || pasted.end !== 24) { bad++; console.error(`mdPasteLink over a word: ${JSON.stringify(pasted)}`); }
for (const [name, v, s, e, clip] of [['across a line', 'see\ndocs', 2, 6, 'https://x.io'], ['a caret', 'see docs', 4, 4, 'https://x.io'], ['a plain word', 'see docs', 4, 8, 'word'], ['two addresses', 'see docs', 4, 8, 'https://x.io https://y.io'], ['javascript:', 'see docs', 4, 8, 'javascript:alert(1)'], ['data:', 'see docs', 4, 8, 'data:text/html,x']]) {
  n++;
  if (mdPasteLink(v, s, e, clip) !== null) { bad++; console.error(`mdPasteLink with ${name}: ${JSON.stringify(mdPasteLink(v, s, e, clip))}`); }
}
// Spreadsheet cells pasted become a table: header, | --- |, a row per line, a | in a cell escaped, read back as a <table>.
const table = mdPasteTable('', 0, 0, 'Name\tAge\nAda\t36\nBo|b\t7\n');
n++;
if (table?.value !== '| Name | Age |\n| --- | --- |\n| Ada | 36 |\n| Bo\\|b | 7 |\n') { bad++; console.error(`mdPasteTable: ${JSON.stringify(table)}`); }
const tableHtml = markdownHtml(table?.value || '');
n++;
if (!tableHtml.includes('<table') || (tableHtml.split('<tbody>')[1] || '').split('<tr').length - 1 !== 2) { bad++; console.error(`mdPasteTable read back: ${tableHtml}`); }
n++;
if (!mdPasteTable('x', 1, 1, 'a\tb\nc\td')?.value.startsWith('x\n\n| a | b |')) { bad++; console.error(`mdPasteTable after text: ${JSON.stringify(mdPasteTable('x', 1, 1, 'a\tb\nc\td'))}`); }
const padded = mdPasteTable('', 0, 0, 'a\tb\tc\nd\te');
n++;
if (padded?.value !== '| a | b | c |\n| --- | --- | --- |\n| d | e |  |\n') { bad++; console.error(`mdPasteTable pads short rows: ${JSON.stringify(padded)}`); }
for (const [name, clip] of [['one line', 'one\ttwo'], ['no tab', 'one\ntwo'], ['tab-indented code', 'if (a) {\n\treturn 1;\n}'], ['a nested list', '- a\n\t- b']]) {
  n++;
  if (mdPasteTable('', 0, 0, clip) !== null) { bad++; console.error(`mdPasteTable with ${name}: ${JSON.stringify(mdPasteTable('', 0, 0, clip))}`); }
}
// Cmd+E: a selection in backticks, out again right inside a span, a longer run around a tick, a pair round a caret.
// Cmd+Alt+C: the touched lines between ``` lines, and back; the reader draws them as code. A task box press flips its line.
const fenced = mdFence('one\ntwo', 0, 7);
for (const [name, got, want] of [
  ['mdCode wraps', mdCode('a b c', 2, 3), { value: 'a `b` c', start: 3, end: 4 }],
  ['mdCode unwraps', mdCode('a `b` c', 3, 4), { value: 'a b c', start: 2, end: 3 }],
  ['mdCode around a tick', mdCode('x`y', 0, 3), { value: '``x`y``', start: 2, end: 5 }],
  ['mdCode on a caret', mdCode('ab', 1, 1), { value: 'a``b', start: 2, end: 2 }],
  ['mdFence', fenced, { value: '```\none\ntwo\n```', start: 4, end: 11 }],
  ['mdFence back', mdFence(fenced.value, 4, 11), { value: 'one\ntwo', start: 0, end: 7 }],
  ['mdFence on an empty line', mdFence('a\n\nb', 2, 2), { value: 'a\n```\n\n```\nb', start: 6, end: 6 }],
  // A task box pressed in the Preview: box k is the k-th task line outside fences, and a press flips it.
  ['task toggle', mdTaskToggle('- [ ] a\n```\n- [ ] b\n```\n- [x] c', 1), '- [ ] a\n```\n- [ ] b\n```\n- [ ] c'],
  ['task toggle back', mdTaskToggle('- [ ] a\n```\n- [ ] b\n```\n- [ ] c', 0), '- [x] a\n```\n- [ ] b\n```\n- [ ] c'],
  // Cmd+Alt+= and Cmd+Alt+- (md-heading-shift.js, ours): every heading on the selected lines a level up or down, # and
  // ###### staying put, a Setext heading turned into # form, a fence's lines untouched, the selection on the same lines.
  ['headings up', mdShiftHeadings('### a\n#### b\nc', 0, 13, -1), { value: '## a\n### b\nc', start: 0, end: 11 }],
  ['headings up stop at #', mdShiftHeadings('# a\n## b', 0, 9, -1).value, '# a\n# b'],
  ['headings down stop at ######', mdShiftHeadings('###### a\n## b\nc', 0, 14, 1).value, '###### a\n### b\nc'],
  ['headings in a fence stay', mdShiftHeadings('```\n## x\n```', 0, 12, 1).value, '```\n## x\n```'],
  ['Setext heading down', mdShiftHeadings('Title\n=====\n\nSub\n---', 0, 22, 1).value, '## Title\n\n### Sub'],
]) {
  n++;
  if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.error(`${name}: ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
}
n++;
if (markdownHtml(fenced.value) !== '<pre><code>one\ntwo\n</code></pre>') { bad++; console.error(`mdFence read back: ${markdownHtml(fenced.value)}`); }
// Shift+Alt+F in a table lines its pipes up, keeping the alignment colons, and the reader draws the same table; Alt+Enter
// adds an empty row under the caret's, the caret in its first cell. Outside a table both are null.
{
  const raw = '|a|bb|\n|:-|-:|\n|ccc|d|', tidy = '| a   | bb  |\n| :-- | --: |\n| ccc | d   |', got = tidyTable(raw, 1, 1);
  const at = tidy.indexOf('ccc') + 1, row = addTableRow(tidy, at, at), first = tidy.length + 3;
  for (const [name, ok, seen] of [
    ['table tidy', got?.value === tidy, got],
    ['table tidy keeps the drawing', markdownHtml(raw) === markdownHtml(tidy) && markdownHtml(tidy).includes('<table>'), markdownHtml(tidy)],
    ['table tidy caret in its cell', got?.start === 2 && tidyTable(raw, raw.indexOf('d'))?.start === tidy.indexOf('d'), got],
    ['table tidy fills cells and edge pipes', tidyTable('a | b\n--|--\nc', 0)?.value === '| a   | b   |\n| --- | --- |\n| c   |     |', tidyTable('a | b\n--|--\nc', 0)],
    ['table tidy outside a table', tidyTable('a\n\n|a|\n|-|', 0) === null && tidyTable('```\n|a|\n|-|\n```', 5) === null, null],
    ['table row', row?.value.split('\n')[3] === '|     |     |' && row.start === first && row.end === first, row],
    ['table row outside a table', addTableRow('a|b', 1) === null, null],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Rich text pasted into a Markdown field arrives as Markdown (md-html-paste.js): marks, links, lists, quotes, code, tables and
// pictures; script, style and comments go, an unsafe address gives way to its words, and HTML with no formatting is null.
{
  const cases = [
    ['<h2>Hi</h2><p><b>bold</b> and <a href="https://a.b">link</a></p><ul><li>one</li><li>two</li></ul>', '## Hi\n\n**bold** and [link](https://a.b)\n\n- one\n- two'],
    ['<a href="javascript:x">x</a><script>y</script>', 'x'],
    ['<ol><li>a<ul><li>b</li></ul></li><li>c</li></ol>', '1. a\n   - b\n2. c'],
    ['<blockquote><p>q</p></blockquote>', '> q'],
    ['<table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>', '| A | B |\n| --- | --- |\n| 1 | 2 |'],
    ['<meta charset="utf-8"><b style="font-weight:normal;" id="x"><p dir="ltr"><span style="font-weight:700;">Bold</span><span> words</span></p></b>', '**Bold** words'],
    ['<p>a<br>b <img src="https://x/y.png" alt="Y"></p><img src="javascript:z" alt="n">', 'a\\\nb ![Y](https://x/y.png)'],
    ['<p>use <code>x*y</code></p><pre><code>a\n```\nb</code></pre>', 'use `x*y`\n\n````\na\n```\nb\n````'],
    ['<!-- c --><style>p{}</style><p class="x">t</p>', 't'],
    ['<p>a_b *c*</p>', 'a\\_b \\*c\\*'],
  ];
  for (const [html, want] of cases) {
    const got = htmlToMarkdown(html);
    n++;
    if (got !== want) { bad++; console.error(`htmlToMarkdown ${JSON.stringify(html)}:\n  got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`); }
  }
  const inline = mdPasteRich('see ', 4, 4, '<b>this</b>'), block = mdPasteRich('x', 1, 1, '<ul><li>a</li></ul>');
  for (const [name, ok, seen] of [
    ['rich paste inline', inline?.value === 'see **this**' && inline.start === 12 && inline.end === 12, inline],
    ['rich paste on its own lines', block?.value === 'x\n\n- a', block],
    ['rich paste with no formatting', mdPasteRich('', 0, 0, '<span>just words</span>') === null && mdPasteRich('', 0, 0, '') === null, null],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
{
  const ab = abbrEdit('<div>\n  ul>li*2', 15);
  for (const [name, ok, seen] of [
    ['expandAbbr list', expandAbbr('ul>li*2') === '<ul>\n  <li></li>\n  <li></li>\n</ul>', expandAbbr('ul>li*2')],
    ['expandAbbr class, text, sibling', expandAbbr('div.card>h2{Hi}+p') === '<div class="card">\n  <h2>Hi</h2>\n  <p></p>\n</div>', expandAbbr('div.card>h2{Hi}+p')],
    ['expandAbbr void tag', expandAbbr('img') === '<img src="" alt="">', expandAbbr('img')],
    ['expandAbbr not an abbreviation', expandAbbr('ul>>li') === null && expandAbbr('li*51') === null && expandAbbr('p+') === null, null],
    ['abbreviation on an indented line, caret in the first li', ab.value === '<div>\n  <ul>\n    <li></li>\n    <li></li>\n  </ul>' && ab.start === 21 && ab.end === 21, ab],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Same word marks (code-same.js): the word at the caret, its other whole-word uses, and every use changed at once.
{
  const w = wordAt('let total = total + 1', 6), sp = sameWordSpans('let total = total + totals', 'total', 4), r = replaceAllSpans('x + x', [{ at: 0, len: 1 }, { at: 4, len: 1 }], 'y');
  for (const [name, ok, seen] of [
    ['same word marks: wordAt', w?.at === 4 && w.word === 'total', w],
    ['same word marks: whole-word uses only', JSON.stringify(sp) === '[{"at":12,"len":5}]', sp],
    ['same word marks: one letter has none', sameWordSpans('a a a', 'a', 0).length === 0, null],
    ['same word marks: replace every use', r.text === 'y + y' && r.caret === 5, r],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Share Quote (quote-share.js): X's post box with the quote and source, cut to 280 letters; the row under the source.
{
  const x = xIntent('Make it simple.', 'Ada', 'https://a.co/p');
  const long = decodeURIComponent(/text=([^&]*)/.exec(xIntent('a'.repeat(400), 'Ada', 'https://a.co/p'))[1]);
  const html = standinHtml({ id: 'q', standin: 'quote', quoteShare: true }), off = standinHtml({ id: 'q', standin: 'quote' });
  for (const [name, ok, seen] of [
    ['xIntent quote and source', x === 'https://x.com/intent/post?text=%E2%80%9CMake%20it%20simple.%E2%80%9D%20%E2%80%94%20Ada&url=https%3A%2F%2Fa.co%2Fp', x],
    ['xIntent long quote cut to 280 with an ellipsis', Array.from(long).length <= 280 && long.endsWith('…'), long.length],
    ['Share Quote row: Share on X and the Copy link button', html.includes('aria-label="Share on X"') && /<button[^>]*>(?:(?!<\/button>).)*Copy link(?:(?!<\/button>).)*<\/button>/.test(html) && html.includes('rel="noopener noreferrer"'), html],
    ['Share Quote off draws no row', !off.includes('fe-quote-share'), off],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Export Markdown (md-export-blocks.js): a Chart's data as a table, pipes escaped; a Menu's items as priced list lines; the
// front matter; and a page with a Chart names nothing left out.
{
  const chart = chartMarkdown({ sp: {}, standin: 'chart', chartTitle: 'Sales', chartData: [['', 'Q1'], ['New York', '150'], ['A|B', '9']] });
  const menu = menuMarkdown({ type: 'shape', label: 'Menu', sp: { mnText: 'LE PAYSAN\nSmoked Turkey\n$14' } });
  const euroMenu = menuMarkdown({ sp: { mnCurrency: '€ Euro', mnText: 'Lunch\nIncludes a $10 voucher\n$14\n+ Dessert $3' } });
  const fm = frontMatter({ title: 'About', lang: 'fr' }), left = [];
  const page = pageMarkdown({ title: 'C', sections: [{ id: 's', blocks: [{ id: 'c', type: 'shape', standin: 'chart', chartCaption: 'Q' }] }] }, left);
  for (const [name, ok, seen] of [
    ['chartMarkdown table', chart === '**Sales**\n\n| | Q1 |\n| --- | --- |\n| New York | 150 |\n| A\\|B | 9 |', chart],
    ['menuMarkdown priced item', menu.includes('- LE PAYSAN — $14'), menu],
    ['menuMarkdown converts only item and option prices', euroMenu === '- Lunch — €14\\\n  Includes a $10 voucher\\\n  + Dessert €3', euroMenu],
    ['frontMatter title, no description', fm.startsWith('---\ntitle: About\n') && fm.includes('lang: fr') && !fm.includes('description'), fm],
    ['page with a Chart: a table, nothing left out', page.includes('| --- |') && page.includes('*Q*') && !page.includes('web page only') && !left.length, [page, left]],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// The published Download beside Copy (code-download.js): a fence's file name kept on its code, and the name each code saves as.
{
  const html = markdownHtml('```js app.js\nlet a = 1\n```');
  for (const [name, ok, seen] of [
    ['fence keeps its file name', html.includes('<code class="language-js" data-file="app.js">'), html],
    ['fence with a language only has no file', !markdownHtml('```js\nx\n```').includes('data-file'), markdownHtml('```js\nx\n```')],
    ['codeFileName: the file name', codeFileName({ lang: 'js', file: 'app.js' }, extOfMode) === 'app.js', codeFileName({ lang: 'js', file: 'app.js' }, extOfMode)],
    ['codeFileName: python', codeFileName({ lang: 'python' }, extOfMode) === 'code.py', codeFileName({ lang: 'python' }, extOfMode)],
    ['codeFileName: no language', codeFileName({ lang: '' }, extOfMode) === 'code.txt', codeFileName({ lang: '' }, extOfMode)],
    ['codeFileName: a Code block in JavaScript', codeFileName({ lang: 'javascript' }, extOfMode) === 'code.js', codeFileName({ lang: 'javascript' }, extOfMode)],
    ['extOfMode css', extOfMode('css') === 'css', extOfMode('css')],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Line numbers on published source code (code-lines.js): the lines an address's #<block>-L3-L5 marks, and the script on every page.
{
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  for (const [name, ok, seen] of [
    ['lineRange #b7-L3-L5', same(lineRange('#b7-L3-L5', 'b7'), [3, 5]), lineRange('#b7-L3-L5', 'b7')],
    ['lineRange #b7-L4', same(lineRange('#b7-L4', 'b7'), [4, 4]), lineRange('#b7-L4', 'b7')],
    ['lineRange #b7-L5-L3 reads backwards', same(lineRange('#b7-L5-L3', 'b7'), [3, 5]), lineRange('#b7-L5-L3', 'b7')],
    ['lineRange another block', lineRange('#b8-L3', 'b7') === null, lineRange('#b8-L3', 'b7')],
    ['lineRange no number', lineRange('#b7-Lx', 'b7') === null, lineRange('#b7-Lx', 'b7')],
    ['QUOTE_LINK_SCRIPT carries CODE_LINES_SCRIPT', QUOTE_LINK_SCRIPT.includes(CODE_LINES_SCRIPT), CODE_LINES_SCRIPT.slice(0, 40)],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// The Preview's broken in-page links (md-anchor-check.js): a #name on no heading of the text and no id of the page.
{
  const found = mdBrokenAnchors('# Prices\n\n[a](#prices) [b](#team) [c](https://x.y#z) [d](#about)', ['about']).map(({ line, target }) => ({ line, target }));
  const fenced = mdBrokenAnchors('Text\n\n```\n[x](#y)\n```\n\n`[x](#y)`');
  const setext = mdBrokenAnchors('Our Team!\n---\n\nSee [us](#our-team) and [top](#).');
  const rows = mdAnchorRowsHtml([{ line: 3, words: 'b<i>', target: 'team' }]);
  for (const [name, ok, seen] of [
    ['mdBrokenAnchors: #team has no heading or section', JSON.stringify(found) === JSON.stringify([{ line: 3, target: 'team' }]), found],
    ['mdBrokenAnchors: a link in a code fence or code span is not listed', !fenced.length, fenced],
    ['mdBrokenAnchors: a Setext heading is found; a bare # is the top', !setext.length, setext],
    ['mdAnchorCount: 1 and 2', mdAnchorCount(1) === '1 broken link' && mdAnchorCount(2) === '2 broken links', [mdAnchorCount(1), mdAnchorCount(2)]],
    ['mdAnchorRowsHtml: line, escaped words, target', rows.includes('data-md-anchor-line="3"') && rows.includes('Line 3') && rows.includes('b&lt;i&gt;') && rows.includes('#team'), rows],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// A numbered list counts again from its first number after an edit (md-renumber.js).
{
  const r = (x) => x && x.value;
  const enter = mdEnter('1. a\n2. b\n3. c', 4, 4), again = mdRenumber(enter.value, enter.start, enter.end);
  const twice = mdRenumber('5. x\n9. y\n\npara\n\n1. z', 0, 0), fenced = '```\n1. a\n1. b\n```', inFence = mdRenumber(fenced, 6, 6);
  const back = mdBackspace('1. a\n2. \n3. b\n4. c', 8, 8), nested = mdRenumber('1. a\n   4. x\n   4. y\n1. b', 12, 12);
  const lines = mdLines('a\nb\nc', 0, 5, 'number'), caret = mdRenumber('1. a\n1. bc', 9, 9), paren = mdRenumber('1) a\n1. b', 0, 0);
  for (const [name, ok, seen] of [
    ['mdRenumber: Enter mid list numbers the items below', again.value === '1. a\n2. \n3. b\n4. c' && again.start === 8 && r(enter) === again.value, again],
    ['mdRenumber: a list from 5 stays from 5; a paragraph ends it', twice.value === '5. x\n6. y\n\npara\n\n1. z', twice.value],
    ['mdRenumber: a list in a fence is left alone', inFence.value === fenced, inFence.value],
    ['mdRenumber: Backspace on an empty item numbers the rest on', r(back) === '1. a\n\n2. b\n3. c', r(back)],
    ['mdRenumber: a nested list counts on its own', nested.value === '1. a\n   4. x\n   5. y\n2. b', nested.value],
    ['mdRenumber: Numbered List counts 1 2 3', r(lines) === '1. a\n2. b\n3. c', r(lines)],
    ['mdRenumber: the caret stays on its words', caret.value === '1. a\n2. bc' && caret.start === 9, caret],
    ['mdRenumber: a ) list is another list', paren.value === '1) a\n1. b', paren.value],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// An Event link (calendar-link.js): its .ics file, its href read back, its kind, the link guards, its Google link and its row.
{
  const e = { title: 'Opening night', start: '2026-03-12T19:00:00Z', end: '2026-03-12T21:00:00Z', location: 'Main St, 8' };
  const ics = icsText(e, Date.UTC(2026, 0, 1)), href = eventHref(e), back = parseEvent(href);
  const day = icsText({ title: 'Fair', start: '2026-03-12', end: '2026-03-13', allDay: true }, Date.UTC(2026, 0, 1));
  for (const [name, ok, seen] of [
    ['icsText: the event in UTC', ['BEGIN:VEVENT', 'DTSTART:20260312T190000Z', 'DTEND:20260312T210000Z', 'SUMMARY:Opening night', 'LOCATION:Main St\\, 8', 'DTSTAMP:20260101T000000Z'].every((l) => ics.split('\r\n').includes(l)), ics],
    ['icsText: a stable UID', /^UID:\S+$/m.test(ics) && ics === icsText(e, Date.UTC(2026, 0, 1)) && ics.match(/^UID:.*$/m)[0] === icsText(e, Date.UTC(2027, 0, 1)).match(/^UID:.*$/m)[0], ics],
    ['icsText: all day ends the day after the last', day.includes('DTSTART;VALUE=DATE:20260312\r\n') && day.includes('DTEND;VALUE=DATE:20260314\r\n'), day],
    ['parseEvent(eventHref(e)) is e', JSON.stringify(Object.keys(e).map((k) => [k, back[k]])) === JSON.stringify(Object.entries(e)) && Object.keys(back).length === Object.keys(e).length, back],
    ['linkKind of an event href is event', linkKind(href) === 'event', linkKind(href)],
    ['an event href passes the link guards', safeHref(href) === href && unwrapUnsafeLinks(`<a href="${href}">x</a>`).includes('href'), href],
    ['googleCalendarUrl holds the dates', googleCalendarUrl(e).includes('dates=20260312T190000Z%2F20260312T210000Z'), googleCalendarUrl(e)],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// A phone's table cards (table-cards.js): each body cell carries its header's words; other HTML is left as it is.
{
  const md = labelCells(markdownHtml('| Name | Price |\n| --- | --- |\n| Tea | 3 |'));
  const amp = labelCells('<table><thead><tr><th><b>A&amp;B</b></th><th></th></tr></thead><tbody><tr><td>x</td><td>y</td></tr></tbody></table>');
  const block = renderSection({ ...base, blocks: [{ id: 'm', layout, type: 'markdown', text: '| A |\n| --- |\n| 1 |' }] }, { sections: [] });
  for (const [name, ok, seen] of [
    ['labelCells: Name on Tea', md.includes('<td data-label="Name">Tea</td>'), md],
    ['labelCells: Price on 3', md.includes('<td data-label="Price">3</td>'), md],
    ['labelCells: a header\'s tags dropped, its entity kept', amp.includes('<td data-label="A&amp;B">x</td>'), amp],
    ['labelCells: an empty header writes no label', amp.includes('<td>y</td>'), amp],
    ['labelCells: no table, unchanged', labelCells('<p>no table</p>') === '<p>no table</p>', labelCells('<p>no table</p>')],
    ['the Markdown block labels its cells', block.includes('<td data-label="A">1</td>'), block],
    ['the cards draw below 768 px on screen only', TABLE_CARDS_CSS.startsWith('@media screen and (max-width:767px){'), TABLE_CARDS_CSS],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Export Site Markdown copies (export-llms.js): each page's .md beside its .html, llms.txt listing the shown pages.
{
  const home = { title: 'Home', description: 'Fresh bread daily', header: { title: 'Bakery' }, sections: [] };
  const about = { title: 'About', sections: [] }, hidden = { title: 'Secret', noindex: true, sections: [] };
  const txt = llmsTxt([home, about], ['index.html', 'about.html']), full = llmsTxt([home, about], ['index.html', 'about.html'], 'https://bakery.example');
  const left = llmsTxt([home, about, hidden], ['index.html', 'about.html', 'secret.html']);
  const copies = markdownCopies([about], ['about.html']);
  const zip = withMarkdownCopies([{ name: 'index.html', text: '<head></head>' }, { name: 'about/index.html', text: '<head></head>' }, { name: 'site.css', text: '' }], [home, about]);
  for (const [name, ok, seen] of [
    ['Export Site Markdown copies: llms.txt starts with the site title', txt.startsWith('# '), txt],
    ['Export Site Markdown copies: the home description as a quote', txt.includes('> Fresh bread daily'), txt],
    ['Export Site Markdown copies: a line per page', txt.includes('- [About](about.md)'), txt],
    ['Export Site Markdown copies: full addresses with a base', full.includes('(https://bakery.example/about.md)'), full],
    ['Export Site Markdown copies: a noindex page left out', !left.includes('Secret'), left],
    ['Export Site Markdown copies: a page .md as Export Markdown writes it', copies.length === 1 && copies[0].name === 'about.md' && copies[0].text.startsWith('---\ntitle: About'), copies],
    ['Export Site Markdown copies: folders keep index.md beside index.html', zip.some((f) => f.name === 'about/index.md') && zip.some((f) => f.name === 'llms.txt'), zip.map((f) => f.name)],
    ['Export Site Markdown copies: each page head names its copy', zip[1].text.includes('<link rel="alternate" type="text/markdown" href="index.md">'), zip[1].text],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Check Page heading fix (page-check-fix.js, ours): only the heading's tag changes, its words, links and attributes stay;
// a skipped level goes one below the heading before it, a second H1 becomes an H2; a Scrolling block's words are not fixed.
{
  const skip = { sid: 's', bid: 'a', what: 'Skipped heading level (H2 then H4)', heading: 1 }, h1 = { sid: 's', bid: 'b', what: 'More than one H1', heading: 0 };
  const model = { sections: [{ id: 's', blocks: [{ id: 'a', type: 'text', html: '<h2>A</h2><h4>B</h4>' }, { id: 'b', type: 'text', html: '<h1>C</h1>' }, { id: 'c', type: 'scrolling', textHtml: '<h4>D</h4>' }] }] };
  const plan = fixAllPlan([skip, { sid: 's', bid: 'a', what: 'Empty link' }, h1, { sid: 's', bid: 'c', what: 'Skipped heading level (H2 then H4)' }]);
  const sids = applyHeadingFixes(model, plan), html = model.sections[0].blocks.map((b) => b.html ?? b.textHtml);
  for (const [name, ok, seen] of [
    ['Check Page heading fix: an H4 after an H2 becomes an H3, inside kept', fixHeadingHtml('<h2>A</h2><h4 class="x">B <a href="#c">c</a></h4>', 1, 3) === '<h2>A</h2><h3 class="x">B <a href="#c">c</a></h3>', fixHeadingHtml('<h2>A</h2><h4 class="x">B <a href="#c">c</a></h4>', 1, 3)],
    ['Check Page heading fix: the second H1 becomes an H2', fixHeadingHtml('<h1>A</h1><h1>B</h1>', 1, 2).endsWith('<h2>B</h2>'), fixHeadingHtml('<h1>A</h1><h1>B</h1>', 1, 2)],
    ['Check Page heading fix: a heading no longer at its level is left', fixHeadingHtml('<h2>A</h2><h3>B</h3>', 1, 3, 4) === '<h2>A</h2><h3>B</h3>', fixHeadingHtml('<h2>A</h2><h3>B</h3>', 1, 3, 4)],
    ['Check Page heading fix: a skipped level row', JSON.stringify(headingFixOf({ what: 'Skipped heading level (H2 then H4)' })) === '{"from":4,"to":3}', headingFixOf({ what: 'Skipped heading level (H2 then H4)' })],
    ['Check Page heading fix: a second H1 row', JSON.stringify(headingFixOf({ what: 'More than one H1' })) === '{"from":1,"to":2}', headingFixOf({ what: 'More than one H1' })],
    ['Check Page heading fix: any other row has none', headingFixOf({ what: 'Empty link' }) === null, headingFixOf({ what: 'Empty link' })],
    ['Check Page heading fix: Fix all takes the heading rows of Texts, in page order', plan.map((p) => `${p.bid}${p.index}>${p.to}`).join() === 'a1>3,b0>2', plan],
    ['Check Page heading fix: Fix all changes those Texts only', html.join('|') === '<h2>A</h2><h3>B</h3>|<h2>C</h2>|<h4>D</h4>' && sids.join() === 's', { html, sids }],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// The text bar count (text-count.js): words as the page language splits them, the selection's share, the characters.
for (const [name, ok, seen] of [
  ['text bar count: three words', countWords('Fresh bread, daily.', 'en') === 3, countWords('Fresh bread, daily.', 'en')],
  ['text bar count: blank is none', countWords('  ', 'en') === 0, countWords('  ', 'en')],
  ['text bar count: Japanese is more than one word', countWords('東京の天気', 'ja') > 1, countWords('東京の天気', 'ja')],
  ['text bar count: the block line', countLine(142, 0) === '142 words', countLine(142, 0)],
  ['text bar count: a selection', countLine(142, 12) === '12 of 142 words', countLine(142, 12)],
  ['text bar count: one word', countLine(1, 0) === '1 word', countLine(1, 0)],
  ['text bar count: characters', charsLine('a b') === '3 characters, 2 without spaces', charsLine('a b')],
  ['text bar count: the span', blockCountHtml('Fresh bread, daily.\n', '', 'en') === '<span class="tx-count" aria-live="polite" title="19 characters, 17 without spaces">3 words</span>', blockCountHtml('Fresh bread, daily.\n', '', 'en')],
]) {
  n++;
  if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
}
// Export Markdown form questions (md-export-form.js, ours): a Form is its name in bold, then its questions numbered, each
// with (required) and its kind; a Radio's choices under it. On the page it is no longer left out.
{
  const esc = (t) => String(t ?? '').replace(/([\\`*_[\]])/g, '\\$1');
  const form = { id: 'f', type: 'form', formName: 'Booking', fields: [{ label: 'Name', required: true }, { label: 'Email', kind: 'email' }, { label: 'Size', kind: 'radio', options: ['S', 'M'] }] };
  const md = formMarkdown(form, esc), left = [], page = pageMarkdown({ title: 'P', sections: [{ id: 's', blocks: [form] }] }, left);
  for (const [name, ok, seen] of [
    ['Export Markdown form questions: the name, then each question numbered', ['**Booking**', '1. Name (required)', '2. Email *email*', '3. Size *pick one*', '   - S'].every((t) => md.includes(t)), md],
    ['Export Markdown form questions: the page writes the form, nothing left out', page.includes('1. Name (required)') && !page.includes('is on the web page only') && !left.length, { page, left }],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Export Markdown event and copy links (md-export-links.js, ours): an Add to calendar link is its label, day, place and a Google
// Calendar link; a Copy text link its label and the text in inline code; others stay links. Buttons and Text links alike.
{
  const ev = eventHref({ title: 'Launch', start: '2026-03-12T19:00:00Z', end: '2026-03-12T21:00:00Z', location: 'Oslo' });
  const party = linkMarkdown('Party', ev), copy = linkMarkdown('Discount code', 'copy:SPRING10'), site = linkMarkdown('Site', 'https://a.io');
  const page = pageMarkdown({ title: 'P', sections: [{ id: 's', blocks: [{ id: 'b', type: 'button', label: 'Party', href: ev },
    { id: 't', type: 'text', html: `<p>Join <a href="${ev}">the launch</a> or <a href="copy:SPRING10">Discount code</a>.</p>` }] }] });
  const cells = pageMarkdown({ title: 'P', sections: [{ id: 's', blocks: [{ id: 't2', type: 'text',
    html: `<table><tr><th>What</th><th>Link</th></tr><tr><td>Sale</td><td><a href="copy:SPRING10">Code</a></td></tr><tr><td>Launch</td><td><a href="${ev}">Party</a></td></tr></table>` },
  { id: 'i', type: 'image', src: 'https://a.io/p.png', alt: 'Poster', href: ev }, { id: 'i2', type: 'image', src: 'https://a.io/q.png', alt: 'Coupon', href: 'copy:SPRING10' }] }] });
  for (const [name, ok, seen] of [
    ['Export Markdown event and copy links: an event as words', ['**Party**', 'Thursday 12 March 2026, 19:00-21:00 UTC', 'Oslo', 'calendar.google.com'].every((t) => party.includes(t)) && !party.includes('event:'), party],
    ['Export Markdown event and copy links: a copy text', copy === 'Discount code: `SPRING10`', copy],
    ['Export Markdown event and copy links: other links as before', site === '[Site](https://a.io)', site],
    ['Export Markdown event and copy links: the page has no event: or copy: link', !page.includes('(event:') && !page.includes('(copy:') && page.includes('**the launch**') && page.includes('Discount code: `SPRING10`'), page],
    ['Export Markdown event and copy links: a table cell and an Image hold no event: or copy: link', !cells.includes('(event:') && !cells.includes('(copy:'), cells],
    ['Export Markdown event and copy links: a table cell writes the words on one line', cells.includes('| Sale | Code: `SPRING10` |') && cells.includes('| Launch | **Party**: Launch (Thursday 12 March 2026, 19:00-21:00 UTC) |'), cells],
    ['Export Markdown event and copy links: an Image is its picture, then the link as words', cells.includes('![Poster](https://a.io/p.png)\n\n**Poster**: Launch') && cells.includes('![Coupon](https://a.io/q.png)\n\nCoupon: `SPRING10`'), cells],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// Copy as (block-copy-as.js, ours): a block's Markdown as Export Markdown writes it, its HTML as the page draws it with whole
// addresses, and both entries grey on a Line.
{
  const caText = { id: 't', type: 'text', html: '<h2>Hours</h2><p>Open <a href="/visit">daily</a></p>' };
  const caImage = { id: 'i', type: 'image', alt: 'Shop front', src: 'shop.jpg' };
  const caMd = copyAsMarkdown([caText], {}), caPic = copyAsMarkdown([caImage], {}), caHtml = copyAsHtml([caText], {}, 'https://example.com');
  const caLine = copyAsRows([{ id: 'l', type: 'line' }], {}), caRows = copyAsRows([caText], {});
  const caTwo = copyAsMarkdown([{ ...caImage, layout: { desktop: { area: [5, 2, 3, 4] } } }, { ...caText, layout: { desktop: { area: [2, 2, 2, 4] } } }], {});
  // The menu's click, the editor at http://localhost:5178: links whole against the kept site address, else kept relative.
  const caClick = (kept) => {
    let on, put = '';
    const menu = { addEventListener: (t, f) => { on = f; } };
    const item = { disabled: false, dataset: { cm: 'copyas-html' } };
    const win = { location: { origin: 'http://localhost:5178' }, navigator: { clipboard: { writeText: (t) => { put = t; return Promise.resolve(); } } } };
    bindCopyAs(menu, () => ({ blocks: [caText], model: {} }), () => {}, win, () => kept);
    on({ target: { closest: () => item }, stopPropagation: () => {} });
    return put;
  };
  const caKept = caClick('https://example.com'), caNone = caClick('');
  for (const [name, ok, seen] of [
    ['copy as markdown: a Text with a heading and a link', caMd === '## Hours\n\nOpen [daily](/visit)', caMd],
    ['copy as markdown: an Image', caPic === '![Shop front](shop.jpg)', caPic],
    ['copy as markdown: two blocks in reading order', caTwo === `${caMd}\n\n${caPic}`, caTwo],
    ['copy as html: the link made whole', caHtml.includes('href="https://example.com/visit"') && caHtml.includes('<h2>Hours</h2>'), caHtml],
    ['copy as html click: the link whole against the kept site address, not the editor', caKept.includes('href="https://example.com/visit"') && !caKept.includes('localhost'), caKept],
    ['copy as html click: no site address kept leaves the link relative', caNone.includes('href="/visit"') && !caNone.includes('localhost'), caNone],
    ['copy as rows: both entries grey on a Line', (caLine.match(/ disabled/g) || []).length === 2 && caLine.includes('data-cm="copyas-markdown"') && caLine.includes('data-cm="copyas-html"'), caLine],
    ['copy as rows: both entries on for a Text', !caRows.includes(' disabled'), caRows],
  ]) {
    n++;
    if (!ok) { bad++; console.error(`${name}: ${JSON.stringify(seen)}`); }
  }
}
// print QR route (print-qr.js, ours): a printed page of Export Site's single file leads to the page shown, #/about kept, or
// about.html of the site's address; a plain #part is dropped and a file: page gets no code.
{
  for (const [name, got, want] of [
    ['print QR route: #/about kept', printAddress('https://example.com/site.html#/about', null, 'about'), 'https://example.com/site.html#/about'],
    ['print QR route: a #section dropped', printAddress('https://example.com/site.html#team', null), 'https://example.com/site.html'],
    ['print QR route: the canonical names about.html', printAddress('x', 'https://example.com/', 'about'), 'https://example.com/about.html'],
    ['print QR route: a file: page gets none', printAddress('file:///a.html#/about', null, 'about'), null],
  ]) {
    n++;
    if (got !== want) { bad++; console.error(`${name}: ${JSON.stringify(got)}`); }
  }
}
{
  const source = '[![Photo](/before.png)][ REF ] [ref][](/literal) [ref]\n\n[ref]: /old';
  const got = mapMarkdownDestinations(source, (address) => `${address}-new`);
  const want = '[![Photo](/before.png-new)][ REF ] [ref][](/literal) [ref]\n\n[ref]: /old-new';
  n++;
  if (got !== want) { bad++; console.error(`Markdown: explicit, collapsed and shortcut references changed unexpectedly: ${got}`); }
}
{
  const data = `data:image/png;base64,${'A'.repeat(200)}`;
  const ref = `[ref]: ${data}`, body = `example\n\n${ref}\n`;
  const open = (tag) => `<${tag}>`, close = (tag) => `</${tag} >`;
  const fence = '```';
  const live = '\n\n![Live][live]\n\n[live]: /before.png';
  for (const [label, source, html] of [
    ['multiline comment', `<!-- ${body}-->`, ''],
    ['single-line comment', `<!-- ${ref} -->`, `<p>&lt;! data-preserve-html-node="true"-- ${ref} --&gt;</p>`],
    ['pre', open('PRE') + body + close('pre'), `<pre data-preserve-html-node="true">${body}</pre>`],
    ['textarea', open('textarea') + body + close('textarea'), body],
    ['script', open('script') + body + close('script'), ''],
    ['style', open('style') + body + close('style'), ''],
    ['fence inside a comment', `<!-- example\n${fence}\n\n${ref}\n-->`, ''],
    ['comment inside a fence', `${fence}\n<!-- ${body}${fence}`, `<pre><code>&lt;!-- ${body}</code></pre>`],
  ]) {
    const mapped = mapMarkdownDestinations(source + live, () => '/after.png');
    n++;
    if (markdownHtml(source) !== html || mapped !== source + live.replace('/before.png', '/after.png')
      || markdownHtml(mapped) !== `${html}<p><img src="/after.png" alt="Live"></p>`) {
      bad++; console.error(`Markdown: ${label} changed a literal or hid the following live reference`);
    }
  }
  const indented = `    <!-- example\n\n${ref}\n\n![Live][ref]`;
  const mapped = mapMarkdownDestinations(indented, () => '/after.png');
  n++;
  if (mapped !== indented.replace(data, '/after.png')
    || markdownHtml(mapped) !== '<pre><code>&lt;!-- example\n</code></pre><p><img src="/after.png" alt="Live"></p>') {
    bad++; console.error('Markdown: an indented comment opener hid the following live reference');
  }
  for (const [label, block] of [
    ['list item comment', `- <!-- example\n\n  ${ref}\n  -->`],
    ['nested list comment', `  - - <!-- example\n\n      ${ref}\n      -->`],
    ['quoted comment', `> <!--\n>\n> ${ref}\n> -->`],
    ['list item raw HTML', `- <pre>\n\n  ${ref}\n  </pre>`],
    ['list item fence', `123456789. ${fence}\n\n           ${ref}\n           ${fence}`],
  ]) {
    const source = block + '\n\n![Live][ref]';
    n++;
    if (mapMarkdownDestinations(source, () => '/after.png') !== source
      || !markdownHtml(source).endsWith('<p>![Live][ref]</p>')) {
      bad++; console.error(`Markdown: ${label} exposed a definition inside the literal block`);
    }
  }
  for (const [label, block] of [
    ['unclosed list comment', '- <!-- example'],
    ['unclosed list fence', `- ${fence}\n  example`],
    ['unclosed list continuation pre', '- item\n  <pre>'],
    ['unclosed nested list continuation pre', '- item\n  - child\n    <pre>'],
    ['inline custom element', 'Para\n<pre-widget>inline</pre-widget>'],
    ['standalone custom element', 'Para\n<pre-widget>'],
  ]) {
    const source = block + '\n\n[ref]: /img.png\n\n![Live][ref]';
    n++;
    if (!markdownHtml(source).endsWith('<p><img src="/img.png" alt="Live"></p>')
      || mapMarkdownDestinations(source, () => '/after.png') !== source.replace('/img.png', '/after.png')) {
      bad++; console.error(`Markdown: ${label} hid a following live definition`);
    }
  }
}
{
  const source = '- item\n  <!-- unclosed\n- [ ] next item\n\n## Live\n\n1. First\n1. Second\n\n[here](#missing)';
  const heading = { line: 4, level: 2, text: 'Live' }, linkAt = source.indexOf('[here]');
  for (const [label, got, want] of [
    ['checkbox count', (markdownHtml(source).match(/type="checkbox"/g) ?? []).length, 1],
    ['click rendered checkbox', mdTaskToggle(source, 0), source.replace('- [ ] next item', '- [x] next item')],
    ['read heading', headingsOf(source), [heading]],
    ['shift heading', mdShiftHeadings(source, 0, source.length, 1).value, source.replace('## Live', '### Live')],
    ['renumber list', mdRenumber(source, 0, source.length).value, source.replace('1. Second', '2. Second')],
    ['read anchor', mdBrokenAnchors(source).map(({ target }) => target), ['missing']],
    ['edit link', mdLinkIn(source, linkAt, linkAt)?.href, '#missing'],
  ]) {
    n++;
    if (JSON.stringify(got) !== JSON.stringify(want)) {
      bad++; console.error(`R37 Markdown: a list continuation comment prevented ${label}: ${JSON.stringify(got)}`);
    }
  }
}
for (const [label, source] of [
  ['closed nested comment', '- item\n  - child\n    <!--\n    - [ ] hidden\n    -->\n- [ ] live'],
  ['unclosed nested comment', '- item\n  - child\n    <!--\n    - [ ] hidden\n  - [ ] live'],
  ['closed nested fence', '- item\n  - child\n    ~~~\n    - [ ] hidden\n    ~~~\n- [ ] live'],
  ['tab-indented comment', '- item\n\t<!--\n\t- [ ] hidden\n- [ ] live'],
]) {
  n++;
  if ((markdownHtml(source).match(/type="checkbox"/g) ?? []).length !== 1
    || mdTaskToggle(source, 0) !== source.replace('[ ] live', '[x] live')) {
    bad++; console.error(`R37 Markdown: ${label} mapped a rendered checkbox to the wrong line`);
  }
}
{
  const source = '- item\n  <!--\n[literal](#inside)\n- [ ] live';
  n++;
  if (mdLinkIn(source, source.indexOf('[literal]'), source.indexOf('[literal]')) !== null
    || mapMarkdownDestinations(source, () => '#changed') !== source
    || mdTaskToggle(source, 0) !== source.replace('[ ] live', '[x] live')) {
    bad++; console.error('R37 Markdown: a lazy list continuation escaped the literal before the item ended');
  }
}
for (const literal of ['<!-- unclosed', '~~~\n   1. hidden']) {
  const source = `3. First\n3. ${literal}\n3. Last`;
  n++;
  if (mdRenumber(source, 0, source.length).value !== `3. First\n4. ${literal}\n5. Last`) {
    bad++; console.error(`R37 Markdown: renumbering skipped a list item that opens ${literal}`);
  }
}
{
  const source = '- '.repeat(8_000) + '<!-- unclosed\n\n## Live';
  n++;
  if (headingsOf(source)[0]?.text !== 'Live') {
    bad++; console.error('R37 Markdown: repeated list markers hid a following heading');
  }
}
for (const [open, close] of [['<!--', '-->'], ['<pre>', '</pre>']]) {
  const literal = [open, '```', '- [ ] hidden in a fence', '```', '- [ ] hidden', '## Hidden',
    '1. Hidden first', '1. Hidden second', '[hidden](#hidden-missing)', close + ' [end](#end-missing)'].join('\n');
  const source = literal + '\n\n- [ ] visible\n\n## Visible\n\n1. First\n1. Second\n\n[visible](#visible-missing)';
  const expectedHeading = { line: source.slice(0, source.indexOf('## Visible')).split('\n').length - 1, level: 2, text: 'Visible' };
  for (const [name, got, want] of [
    ['task toggle', mdTaskToggle(source, 0), source.replace('- [ ] visible', '- [x] visible')],
    ['outline', headingsOf(source), [expectedHeading]],
    ['heading shift', mdShiftHeadings(source, 0, source.length, 1).value, source.replace('## Visible', '### Visible')],
    ['renumbering', mdRenumber(source, 0, source.length).value, source.replace('1. Second', '2. Second')],
    ['broken anchor scan', mdBrokenAnchors(source).map(({ target }) => target), ['visible-missing']],
    ['link editor', mdLinkIn(source, source.indexOf('[hidden]'), source.indexOf('[hidden]')), null],
  ]) {
    n++;
    if (JSON.stringify(got) !== JSON.stringify(want)) {
      bad++; console.error(`Markdown: ${name} handled ${open} content as active Markdown: ${JSON.stringify(got)}`);
    }
  }
}
{
  const source = String.raw`See https://example.test/![Literal](/x)\!. ![Photo](/before.png)`;
  const want = source.replace('/before.png', '/after.png');
  const got = mapMarkdownDestinations(source, (address) => address === '/before.png' ? '/after.png' : '');
  const html = markdownHtml(got);
  n++;
  if (got !== want || !html.includes('href="https://example.test/![Literal](/x)!">https://example.test/![Literal](/x)!</a>.')
    || !html.includes('<img src="/after.png" alt="Photo">')) {
    bad++; console.error(`Markdown: an escaped autolink changed unexpectedly: ${got} / ${html}`);
  }
}
for (const [source, destination, title] of [
  ['[x](  "title with spaces")', '', 'title with spaces'],
  ['[x](<path with spaces> "title")', 'path with spaces', 'title'],
  ['[x](<path>suffix)', '<path>suffix', null],
  [String.raw`[x](a(b)(c)\) 'escaped \' title')`, String.raw`a(b)(c)\)`, "escaped ' title"],
  [String.raw`[x](a (escaped \) title))`, 'a', 'escaped ) title'],
]) {
  const addresses = [];
  mapMarkdownDestinations(source, (address) => { addresses.push(address); return address; });
  const html = markdownHtml(source), titleAttr = title === null ? '' : ` title="${title}"`;
  n++;
  if (addresses.length !== 1 || addresses[0] !== destination || !html.includes(`${titleAttr}>x</a>`)) {
    bad++; console.error(`Markdown: ${source} scanned ${JSON.stringify(addresses)} and rendered ${html}`);
  }
}
for (const [source, visible] of [
  ['_https://example.test/![photo](/before.png)_', false],
  ['*https://example.test/![photo](/before.png)*', false],
  ['~~https://example.test/![photo](/before.png)~~', false],
  ['*https://example.test/x*![photo](/before.png)', true],
  ['_https://example.test/x_![photo](/before.png)', true],
  ['~~https://example.test/x~~![photo](/before.png)', true],
  ['foo_https://example.test/![photo](/before.png)_', true],
  ['a*https://example.test/x*![photo](/before.png)', true],
  ['[*https://example.test/x*![photo](/before.png)](/page)', true],
  ['[*https://example.test/![photo](/before.png)*](/page)', false],
  ['*https://example.test/x**![photo](/before.png)', true],
  ['*https://example.test/x**![photo](/before.png)z*', false],
  ['*https://example.test/x`a*`![photo](/before.png)*', false],
  ['*`![photo](/before.png)``*`', false],
  [String.raw`*https://example.test/x\*![photo](/before.png)*`, false],
  ['<https://example.test/x>![photo](/before.png)', true],
  ['<https://example.test/![photo](/before.png)>', false],
  ['<foo![photo](/before.png)>', true],
  ['[[ *a `x` ](d)](e) *https://example.test/x*![photo](/before.png)', true],
  ['[[ *a `x` ](d)](e) *https://example.test/![photo](/before.png)*', false],
]) {
  const mapped = mapMarkdownDestinations(source, (address) => address === '/before.png' ? '/after.png' : address);
  const html = markdownHtml(source), changed = markdownHtml(mapped);
  n++;
  if (html.includes('<img src="/before.png" alt="photo">') !== visible
    || mapped !== (visible ? source.replace('/before.png', '/after.png') : source)
    || changed !== (visible ? html.replace('<img src="/before.png"', '<img src="/after.png"') : html)) {
    bad++; console.error(`Markdown: inline boundaries changed the wrong destination in ${source}: ${mapped} / ${html}`);
  }
}
for (const source of [
  '[a ![x](b (bad ](dest) ![y](c (ok))',
  '[a ![x](b (bad ![x](b (bad ](dest) ![y](c (ok))',
  '[[a ![x](b (bad ](d)](dest) ![y](c (ok))',
]) {
  const mapped = mapMarkdownDestinations(source, (address) => `${address}-new`);
  n++;
  if (mapped !== source.replace('(d)', '(d-new)').replace('(dest)', '(dest-new)').replace('(c (ok))', '(c-new (ok))')
    || !markdownHtml(mapped).includes('<img src="c-new" alt="y" title="ok">')) {
    bad++; console.error(`Markdown: a failed title inside a label hid a later valid title: ${mapped}`);
  }
}
for (const [source, expected] of [
  ['[_a _](d)', '<a href="d">_a _</a>'],
  ['[_a_b](d)', '<a href="d">_a_b</a>'],
  ['[*a **b** c*](d)', '<a href="d"><em>a <strong>b</strong> c</em></a>'],
  ['[[*a **b**](d) c*](e)', '<a href="e"><a href="d"><em>a *<em></em>b*</em></a> c*</a>'],
  ['[![x](y "ok") z](d "unclosed', '[<img src="y" alt="x" title="ok"> z](d "unclosed'],
]) {
  const mapped = mapMarkdownDestinations(source, (address) => `${address}-new`);
  const changed = expected.replace(/(href|src)="([a-z])"/g, '$1="$2-new"');
  n++;
  if (markdownHtml(source).trim() !== `<p>${expected}</p>`
    || markdownHtml(mapped).trim() !== `<p>${changed}</p>`) {
    bad++; console.error(`Markdown: nested inline scopes disagree for ${source}: ${mapped}`);
  }
}
// Malformed destinations and deeply nested labels stay literal and scan in linear time.
for (const [label, sample, visits, limit = Infinity] of [
  ['incomplete image', (size) => '!['.repeat(size), 0],
  ['incomplete link', (size) => '['.repeat(size), 0],
  ['balanced with references', (size) => `[ref]: /x\n\n${'['.repeat(size)}x${']'.repeat(size)}`, 1],
  ['destination padding before an unclosed title', (size) => `![x](${' '.repeat(size)}X (bad`, 0],
  ['title padding before an unclosed title', (size) => `![x](a${' '.repeat(size)}(bad`, 0],
  ['unclosed quoted titles', (size) => `![x](a ${'"b'.repeat(size)}`, 0],
  ['unclosed angle destination', (size) => `![x](<${'a'.repeat(size)}`, 0],
  ['unclosed parenthesized titles', (size) => '![x](a (bad '.repeat(size), 0, 5],
  ['parenthesized titles with only one close', (size) => '![x](a (bad '.repeat(size) + ')', 0, 5],
  ['parenthesized titles with text after their only close', (size) => '![x](a (bad '.repeat(size) + ') x', 0, 5],
  ['one long valid parenthesized title', (size) => '![x](a (bad '.repeat(size) + '))', 1, 5],
  ['repeated malformed double-quoted titles', (size) => '![x](a "bad '.repeat(size), 0],
  ['repeated malformed single-quoted titles', (size) => "![x](a 'bad ".repeat(size), 0],
  ['unmatched stars', (size) => '*a '.repeat(size) + '![x](a)', 1, 10],
  ['unmatched underscores', (size) => '_a '.repeat(size) + '![x](a)', 1, 10],
  ['unmatched tildes', (size) => '~a '.repeat(size) + '![x](a)', 1, 10],
  ['unmatched double stars before a single pair', (size) => '**a '.repeat(size) + '*b* ![x](a)', 1, 10],
  ['unmatched stars before one final close', (size) => '*a '.repeat(size) + 'x* ![x](a)', 1, 10],
  ['stars alternating with backticks', (size) => '*a`'.repeat(size) + '` ![x](a)', 1, 10],
  ['unmatched stars in nested link labels',
    (size) => '[ref]: d\n\n' + '[ *a '.repeat(size) + 'x' + '][ref]'.repeat(size), 1],
  ['unmatched stars and escapes in nested link labels',
    (size) => String.raw`[ *a \+ `.repeat(size) + 'x' + '](d)'.repeat(size), null, 80],
  ['unclosed parenthesized titles in nested link labels',
    (size) => '[ ![x](a (bad '.repeat(size) + 'x' + '](d)'.repeat(size), null, 80],
  ['unmatched stars and code spans in nested link labels',
    (size) => '[ *a `x` '.repeat(size) + 'x' + '](d)'.repeat(size), null, 80],
  ['repeated malformed tags', (size) => '<a '.repeat(size) + '![x](a)', 1, 10],
]) {
  const sizes = [1_000, 2_000, 4_000, 8_000];
  const samples = sizes.map(sample);
  const withImage = `${samples.at(-1)} ![Photo](/before.png)`;
  const swap = (address) => address === '/before.png' ? '/after.png' : address;
  n++;
  if (mapMarkdownDestinations(withImage, swap) !== `${samples.at(-1)} ![Photo](/after.png)`) {
    bad++; console.error(`Markdown: ${label} hid the following image`);
  }
  for (const [i, source] of samples.entries()) {
    let visited = 0;
    const expectedVisits = visits ?? sizes[i];
    const mapped = mapMarkdownDestinations(source, (address) => { visited++; return address; });
    n++;
    if (mapped !== source || visited !== expectedVisits) {
      bad++;
      console.error('Markdown: ' + label + ' at ' + sizes[i] + ' produced ' + visited
        + ' destination visits (expected ' + expectedVisits + ') or changed the source');
    }
  }
  const identity = (address) => address;
  const { cpu: medians, baselines } = medianRunTimes((source) => mapMarkdownDestinations(source, identity), samples);
  // Half a millisecond of fixed slack keeps sub-millisecond baselines from deciding the check.
  const budget = Math.min(16 * unitBaseline(baselines, sizes) + 0.5, limit);
  const result = 'Markdown: ' + label + ' at 1k / 2k / 4k / 8k median '
    + medians.map((ms) => ms.toFixed(3)).join(' / ') + ' ms CPU (8k budget ' + budget.toFixed(3) + ' ms)';
  console.log(result);
  n++;
  if (medians[3] >= budget) { bad++; console.error(result + ' exceeded'); }
}
if (bad) { console.error(`Markdown: ${bad} of ${n} wrong`); process.exit(1); }
console.log(`Markdown: ${n} of ${n} match`);
