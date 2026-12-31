// T10: type into our code and embed Edit panels and compare what the block holds with what the
// oracle's did (parity/findings/CODEEMBED.json): the HTML of each mode, Display Source Code, the
// panel's rows and size, growth, Embed data, the bad-link error, one undo step. Keys are real
// input, so a Backspace in the code must stay in the code.
// Usage: FLUID_SURFACE=cdp:<port> npm run code-check. Under 2 min; `-- --full` also replays the row
// walks, every read edit and Link press, the last score, tips and the phone chains, 10 to 12 min,
// and writes the result file. `-- --fonts` runs the short way plus the three --full parts that hold the font rows (list
// keys and Link, the Code Editor view, tips and the phone chains) and writes parity/code-font-check.json: the macOS job
// (npm run code-font-check), which scores the font rows in full. browser-checks runs --full on Linux.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, browser, drag, mouse } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { near } from './lib/near.mjs';
import { lookJs } from './lib/sample-look.mjs';
import { placeholderOk, placeholderRatio } from './lib/placeholder-contrast.mjs';
import { matchOf as jumpOf } from '../app/src/code-look.js';
import { toggleComment, codeEnter, duplicateLines, deleteLines } from '../app/src/code-keys.js';
import { codePair, codeUnpair } from '../app/src/code-pairs.js';
import { lineCol } from '../app/src/code-goto.js';
import { colourAt as cssColourAt, recolour } from '../app/src/code-colors.js';
import { detectMode } from '../app/src/code-detect.js';
import { formatCode, formatRange } from '../app/src/code-format.js';
import { UNDO_TOAST_MS } from '../app/src/undo-toast.js';
const CASES = 1336; // 1257 + 27 text + 27 controls and message + 1 removal + 8 each for Undo, Redo and typing
const CODE_FONT_CASES = 618; // the rows --fonts runs (npm run code-font-check): scripts/lib/cases-count.mjs

const FULL = process.argv.includes('--full'), FONTS = process.argv.includes('--fonts');
// Any other argument is refused before the browser is used: a misspelt --full would run the short way, write nothing and exit 0.
const stray = process.argv.slice(2).find((a) => a !== '--full' && a !== '--fonts');
if (stray !== undefined || (FULL && FONTS)) { console.error(`code-check refused, nothing ran: ${stray === undefined ? '--full and --fonts together' : `unknown argument ${stray}`}; it takes --full or --fonts`); process.exit(2); }
const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/CODEEMBED.json', import.meta.url)));
const M = JSON.parse(readFileSync(new URL('../parity/findings/CODEMODAL.json', import.meta.url)));
const read = (name) => JSON.parse(readFileSync(new URL(`../parity/findings/${name}.json`, import.meta.url)));
let pass = 0, total = 0;
const results = [], known = [];
const add = (what, ok, detail) => { total++; if (ok) pass++; results.push({ what, ok }); console.log(`${what.padEnd(34)} ${ok ? 'match' : `DIFF ${detail}`}`); };
// Linux only (browser-checks runs code-check --full on ubuntu-24.04): 17 rows place the Markdown bar's buttons, its Link
// box and one tip, all set by text drawn in Helvetica Neue, which Linux lacks. Its stand-in draws Heading's name 2.07 px
// narrower (108.03 against 110.1), so every button after Heading, and the Link box under Link, sits 2.07 px further left,
// and the Numbered List tip is 5.35 px narrower (91.05 + 22 against 118.4, room 5). Each goes through fontRow, with its
// x (or width) apart from the rest (top, height, and width where the font doesn't set it, text, colour). On Linux a row
// whose x alone is off, by Heading's own shift (headDx) to within the row's room, or whose width alone is off by no more
// than FONT_ROOM, is a named known miss: printed every run, never a pass, not a failed run. Any other miss fails there too.
// On a Mac (npm run code-font-check, --fonts) they're scored in full, rest and width together, as before.
const LINUX = process.platform === 'linux';
const FONT_ROOM = 8;
let headDx = 0; // our Heading button's width less the read's: what the font moves every button after it by
const fontRow = (what, rest, width, inRoom, detail = '') => {
  if (!(LINUX && rest && !width && inRoom)) return add(what, rest && width, detail);
  total++; known.push(what); results.push({ what, ok: false, known: 'Linux font' }); console.log(`${what.padEnd(34)} KNOWN MISS (Linux: no Helvetica Neue, ${detail}`);
};
const norm = (s) => String(s).replace(/\s+/g, ' ').replace(/> </g, '><').trim();

ensureVisible(S);
viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(1200);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(2000);

// Add through the same code the Add Block menu uses: a new block in the last section.
const start = (type, extra) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; const id = 'probe-${type}'; s.blocks = s.blocks.filter((b) => b.id !== id); s.blocks.push({ id, type: '${type}', ${extra} layout: { desktop: { area: ${type === 'code' ? '[1, 2, 7, 6]' : '[1, 2, 9, 10]'}, z: 50, justify: 'flex-start', align: 'flex-start' }, mobile: { area: ${type === 'code' ? '[1, 2, 7, 10]' : '[1, 2, 9, 10]'}, z: 50, justify: 'flex-start', align: 'flex-start' } } }); fe.load(next); await sleep(400); fe.select(s.id, id); await sleep(200); document.querySelector('#block-toolbar button[data-tb="edit"]').click(); await sleep(250); return JSON.stringify(id); })()`);
const htmlOf = (id, sel) => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument; const e = d.querySelector('.fe-block[data-block-id="${id}"] ${sel}'); return JSON.stringify(e ? e.innerHTML : null); })()`);
const typeInto = async (sel, text) => { evalJs(S, `(() => { const t = document.querySelector('#block-panel ${sel}'); t.focus(); t.select(); return 'true'; })()`); evalJs(S, `(() => { document.execCommand('insertText', false, ${JSON.stringify(text)}); return 'true'; })()`); await pause(200); };
const blur = () => evalJs(S, `(() => { const a = document.activeElement; a.blur(); return 'true'; })()`);
const setMode = async (v) => { evalJs(S, `(() => { const m = document.querySelector('#block-panel select[aria-label="Mode"]'); m.value = '${v}'; m.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(250); };
const want = (k) => F.code.writes[k].replace(/^<div class="sqs-code-container">|<\/div>$/g, '');

const code = start('code', `html: '<p>Hello, World!</p>',`);
const panel = evalJs(S, `(() => { const P = document.getElementById('block-panel'); const r = P.getBoundingClientRect(); return JSON.stringify({ w: r.width, tab: P.querySelector('[aria-selected="true"]')?.textContent, modes: [...P.querySelectorAll('select[aria-label="Mode"] option')].map((o) => o.textContent), source: !!P.querySelector('input[aria-label="Display Source Code"]'), value: P.querySelector('textarea[data-content="code"]')?.value }); })()`);
add('Opens on Content', panel.tab === F.code.openTab, panel.tab);
add('Panel is 575 wide', panel.w === F.code.panels.Content.box[2], panel.w);
add('Mode lists', panel.modes.join() === F.code.modes.join(), panel.modes.join());
add('Holds the code', panel.value === '<p>Hello, World!</p>', panel.value);

await typeInto('textarea[data-content="code"]', '<h2 class="x">Hi</h2>'); blur(); await pause(200);
add('Typed HTML shows as HTML', norm(htmlOf(code, '.sqs-code-container')) === '<h2 class="x">Hi</h2>', htmlOf(code, '.sqs-code-container'));

// A real Backspace stays in the code and leaves the block alone.
evalJs(S, `(() => { const t = document.querySelector('#block-panel textarea[data-content="code"]'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); return 'true'; })()`);
browser(S, 'press', 'Backspace'); await pause(200);
const back = evalJs(S, `(() => JSON.stringify({ value: document.querySelector('#block-panel textarea[data-content="code"]')?.value, block: !!document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${code}"]') }))()`);
add('Backspace edits the code only', back.block && back.value === '<h2 class="x">Hi</h2', JSON.stringify(back));
browser(S, 'press', '>'); await pause(100); blur(); await pause(200);

evalJs(S, `(() => { const c = document.querySelector('#block-panel input[aria-label="Display Source Code"]'); c.click(); return 'true'; })()`); await pause(250);
add('Display Source Code', norm(htmlOf(code, '.sqs-code-container')) === norm(want('Display Source Code on')).replace(/&lt;h2 class="x"&gt;/, '&lt;h2 class=&quot;x&quot;&gt;') || norm(htmlOf(code, '.sqs-code-container')) === norm(want('Display Source Code on')), htmlOf(code, '.sqs-code-container'));
evalJs(S, `(() => { const c = document.querySelector('#block-panel input[aria-label="Display Source Code"]'); c.click(); return 'true'; })()`); await pause(250);

await setMode('markdown');
await typeInto('textarea[data-content="code"]', '# Title\n\nSome *text*'); blur(); await pause(200);
add('Markdown renders', norm(htmlOf(code, '.sqs-code-container')) === norm(want('Markdown')), htmlOf(code, '.sqs-code-container'));
await setMode('css');
await typeInto('textarea[data-content="code"]', 'p { color: red }'); blur(); await pause(200);
add('CSS shows as source', norm(htmlOf(code, '.sqs-code-container')) === norm(want('CSS')), htmlOf(code, '.sqs-code-container'));
const on = evalJs(S, `(() => JSON.stringify(document.querySelector('#block-panel input[aria-label="Display Source Code"]').checked))()`);
add('CSS turns the source switch on', on === true, on);
await setMode('html');
await typeInto('textarea[data-content="code"]', '<b>x</b>'); blur(); await pause(200);
add('Source stays on back on HTML', norm(htmlOf(code, '.sqs-code-container')) === norm(want('HTML after Plain Text')), htmlOf(code, '.sqs-code-container'));

// Growth: long code adds rows; the steps below read the rest.
const rows = () => evalJs(S, `(() => { const b = fe.model.sections[1].blocks.find((x) => x.id === '${code}'); return JSON.stringify(b.layout.desktop.area); })()`);
evalJs(S, `(() => { const c = document.querySelector('#block-panel input[aria-label="Display Source Code"]'); c.click(); return 'true'; })()`); await pause(250);
await typeInto('textarea[data-content="code"]', '<p>a</p>'.repeat(30)); blur(); await pause(300);
add('Long code adds rows', rows()[2] > 7, rows());

// Undo: one step takes the last typing back, and Display Source Code stays off, as the switch before it left it.
const undone = evalJs(S, `(async () => { const a = JSON.stringify(fe.model), source = !!fe.model.sections[1].blocks.find((x) => x.id === '${code}').showSource; fe.undo(); await new Promise((r) => setTimeout(r, 300)); const b = fe.model.sections[1].blocks.find((x) => x.id === '${code}'); return JSON.stringify({ changed: a !== JSON.stringify(fe.model), html: b.html, source: [source, !!b.showSource] }); })()`);
add('Undo is one step', undone.changed && undone.html === '<b>x</b>' && undone.source.every((s) => s === false), JSON.stringify(undone));

// Embed
const embed = start('embed', '');
const e0 = evalJs(S, `(() => { const P = document.getElementById('block-panel'); return JSON.stringify({ tab: P.querySelector('[aria-selected="true"]')?.textContent, text: P.textContent, w: P.getBoundingClientRect().width }); })()`);
add('Embed opens on Content, 320 wide', e0.tab === F.embed.openTab && e0.w === F.embed.panels.Content.box[2], JSON.stringify([e0.tab, e0.w]));
for (const l of ['Embed as', 'Link', 'Code Snippet', 'Custom thumbnail', 'Only available for embedded videos.', 'Description']) add(`Embed row ${l}`, e0.text.includes(l) && F.embed.panels.Content.text.includes(l), l);
add('Empty embed text', /Embed Block/.test(htmlOf(embed, '.sqs-embed-container')) && /Add an embed URL or code\./.test(htmlOf(embed, '.sqs-embed-container')), htmlOf(embed, '.sqs-embed-container'));
await typeInto('input[data-content="embedUrl"]', 'not-a-real-link'); blur(); await pause(300);
const bad = evalJs(S, `(() => JSON.stringify({ panel: document.getElementById('block-panel').textContent.includes(${JSON.stringify(F.embed.afterBadUrl.panelError)}), html: document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${embed}"] .sqs-embed-container').innerHTML }))()`);
add('Bad link shows the errors', bad.panel && bad.html.includes(F.embed.afterBadUrl.message) && bad.html.includes('data-state="invalid"'), JSON.stringify(bad));
evalJs(S, `(() => { document.querySelector('#block-panel [data-embed="code"]').click(); return 'true'; })()`); await pause(200);
evalJs(S, `(() => { document.querySelector('#block-panel [data-embed="data"]').click(); return 'true'; })()`); await pause(200);
await typeInto('textarea[data-content="embedHtml"]', '<p class="probe">Embedded</p>'); blur(); await pause(250);
add('Embed data writes the snippet', norm(htmlOf(embed, '.sqs-embed-container')) === norm(F.embed.embedData.writes).replace(/^<div class="sqs-embed-container">|<\/div>$/g, '').trim(), htmlOf(embed, '.sqs-embed-container'));
const backed = evalJs(S, `(() => { document.querySelector('#block-panel [data-embed="back"]').click(); return JSON.stringify(document.getElementById('block-panel').textContent.includes('Embed as')); })()`);
add('Back returns to the tab', backed === true, backed);
const design = evalJs(S, `(() => { const P = document.getElementById('block-panel'); P.querySelector('[data-btab="Design"]').click(); const t = P.textContent; return JSON.stringify({ transforms: t.includes('Transforms'), stroke: t.includes('Stroke'), background: t.includes('Background') }); })()`);
add('Design is the transforms alone', design.transforms && !design.stroke && !design.background, JSON.stringify(design));

// Learn More ends the embed's note and opens a new tab (CODEMODAL.json).
const embed2 = start('embed', '');
const learn = evalJs(S, `(() => { const a = [...document.querySelectorAll('#block-panel a')].find((x) => x.textContent === 'Learn More'); if (!a) return JSON.stringify(null); const c = getComputedStyle(a); return JSON.stringify({ target: a.target, last: a === a.parentElement.lastElementChild && a.parentElement.textContent.startsWith('Paste the URL'), font: [c.fontSize, c.fontWeight, c.textDecorationLine] }); })()`);
add('Learn More ends the note, new tab', learn?.target === '_blank' && learn.last && learn.font[0] === M.learnMore.font[0] && learn.font[1] === M.learnMore.font[1] && learn.font[2] === M.learnMore.font[3], JSON.stringify(learn));
// The oracle's Embed data has no Expand (CODEMODAL.json); ours has the Code block's editor, Expand with it.
add('Embed data has Expand (ours)', evalJs(S, `(() => { document.querySelector('#block-panel [data-embed="code"]').click(); document.querySelector('#block-panel [data-embed="data"]').click(); return JSON.stringify(!!document.querySelector('#block-panel .bp-code.is-look[data-lang="html"] [data-code-expand]')); })()`));

const setText = async (sel, text, through) => { evalJs(S, `(() => { const t = document.querySelector('#block-panel ${sel}'); t.focus(); t.select(); if (${!!through} || !${JSON.stringify(text)}) document.execCommand('delete'); if (${JSON.stringify(text)}) { t.select(); document.execCommand('insertText', false, ${JSON.stringify(text)}); } return 'true'; })()`); await pause(120); };
const CODE_FIELD = 'textarea[data-content="code"]';
const undoKey = evalJs(S, `(() => JSON.stringify(/mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '') ? 'Meta+z' : 'Control+z'))()`);
const fresh = (type, extra) => { evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.setBp('desktop'); fe.load(next); await new Promise((res) => setTimeout(res, 200)); return 'true'; })()`); return start(type, extra); };
const areasOf = (id) => evalJs(S, `(() => { const l = fe.model.sections[1].blocks.find((x) => x.id === '${id}').layout; return JSON.stringify([l.desktop.area.join('/'), l.mobile.area.join('/')]); })()`);
const toEmbedData = `document.querySelector('#block-panel [data-embed="code"]').click(); document.querySelector('#block-panel [data-embed="data"]').click();`;
const modeIn = (v) => `{ const m = document.querySelector('#code-modal select'); m.value = '${v}'; m.dispatchEvent(new Event('change', { bubbles: true })); }`;
const openPanel = async (id, embed) => { evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const P = document.getElementById('block-panel'); if (P.hidden || !P.querySelector('textarea[data-content]')) { fe.select(fe.model.sections[1].id, '${id}'); await sleep(150); document.querySelector('#block-toolbar button[data-tb="edit"]').click(); await sleep(200); ${embed ? toEmbedData : ''} } return 'true'; })()`); await pause(150); };
if (FULL) { // the row walks
// The rows of a block as its content changes, step by step as the oracle's did.
const LINES = (n) => Array.from({ length: n }, (_, k) => `<p>row ${k}</p>`).join('\n');
const STEP = { thirty: LINES(30), twelve: LINES(12), eight: LINES(8), three: LINES(3), tall: '<p style="height:300px">d</p>' };
const rowsOf = (id) => evalJs(S, `(() => { const a = fe.model.sections[1].blocks.find((x) => x.id === '${id}').layout.desktop.area; return JSON.stringify(a[2] - a[0]); })()`);
const walk = async (name, id, sel, list, through) => {
  for (const [key, want] of list) {
    await setText(sel, STEP[key] ?? key, through);
    const got = rowsOf(id);
    add(`${name} ${key || 'empty'}: ${want} rows`, got === want, got);
  }
  blur(); await pause(150);
};
const code2 = start('code', `html: '<p>Hello, World!</p>',`);
await walk('Code', code2, 'textarea[data-content="code"]', M.rows.code.steps);
for (const [name, seq] of [['Embed', M.rows.embed], ['Embed again', M.rows.embedAgain]]) {
  const id = start('embed', '');
  evalJs(S, `(() => { document.querySelector('#block-panel [data-embed="code"]').click(); document.querySelector('#block-panel [data-embed="data"]').click(); return 'true'; })()`); await pause(200);
  await walk(name, id, 'textarea[data-content="embedHtml"]', seq.steps, true);
}

// More line counts, falls, a real pull and the phone, step by step as the oracle's walk went
// (CAP-T10ROWS.json, CAP-T10DOWN.json, CAP-T10PULL.json), each in a section of its own.
// A pull is real mouse, by the oracle's own pixels from the handle's middle, the phone's too: there the block's 2 lines
// overrun its row, and its handle sits at their foot (CAP-T10PULL.json).
const pullPx = async (id, dir, dx, dy) => {
  const p = evalJs(S, `(async () => { const sid = fe.model.sections[1].id; fe.select(sid, '${id}'); await new Promise((res) => setTimeout(res, 200)); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), h = f.contentDocument.querySelector('.fe-handle[data-dir="${dir}"]'); h.scrollIntoView({ block: 'center' }); await new Promise((res) => setTimeout(res, 150)); const r = h.getBoundingClientRect(); return JSON.stringify({ x: o.left + r.x + r.width / 2, y: o.top + r.y + r.height / 2, row: fe.measure(sid).pitch }); })()`);
  drag(S, [p.x, p.y], [p.x + dx, p.y + dy]); await pause(300);
  return p;
};
for (const name of ['CAP-T10ROWS', 'CAP-T10DOWN', 'CAP-T10PULL']) {
  const f = read(name), id = fresh('code', `html: '<p>Hello, World!</p>',`);
  await pause(200);
  for (let k = 0; k < f.steps.length; k++) {
    const [op, a, opt] = f.steps[k];
    if (op === 'setCode') { await openPanel(id); await setText(CODE_FIELD, a); }
    if (op === 'view') { evalJs(S, `(async () => { fe.setBp('${a === 'Mobile' ? 'mobile' : 'desktop'}'); await new Promise((res) => setTimeout(res, 300)); return 'true'; })()`); await pause(200); }
    if (op === 'drag') await pullPx(id, f.steps[k][3], f.steps[k][4], f.steps[k][5]);
    if (op === 'read' && opt?.areas === 0) {
      const want = f.reads[a].areas[0].join(), got = areasOf(id).join();
      add(`${name.slice(4)} ${a}: ${want}`, got === want, got);
    }
  }
  evalJs(S, `(() => { fe.setBp('desktop'); return 'true'; })()`); await pause(200);
}

// An embed's first snippet of each length, then the same again: no change (CAP-T10EMBED.json).
const EMBED = read('CAP-T10EMBED');
for (const n of [1, 2, 3, 4, 6, 8, 10, 14]) {
  const id = fresh('embed', ''), snippet = Array.from({ length: n }, (_, k) => `<p>row ${k + 1}</p>`).join('');
  evalJs(S, `(() => { document.querySelector('#block-panel [data-embed="code"]').click(); document.querySelector('#block-panel [data-embed="data"]').click(); return 'true'; })()`); await pause(200);
  await setText('textarea[data-content="embedHtml"]', snippet);
  add(`Embed, first ${n} lines: ${EMBED.reads[`first snippet ${n}`].block.desktop}`, areasOf(id)[0] === EMBED.reads[`first snippet ${n}`].block.desktop, areasOf(id)[0]);
  await setText('textarea[data-content="embedHtml"]', `${snippet} `);
  add(`Embed, ${n} lines again: same`, areasOf(id)[0] === EMBED.reads[`same again ${n}`].block.desktop, areasOf(id)[0]);
}

// Sequences the rule hadn't seen when their predictions were pushed (CAP-T10FRESH.json).
const FRESH = read('CAP-T10FRESH');
const inViewNow = async (change) => { evalJs(S, `(() => { document.querySelector('#block-panel [data-code-expand]').click(); ${change} document.querySelector('#code-modal .code-modal-close').click(); return 'true'; })()`); await pause(250); };
for (const [name, q] of Object.entries(FRESH.sequences)) {
  const embed = q.type === 'Embed', field = embed ? 'textarea[data-content="embedHtml"]' : CODE_FIELD;
  viewport(S, q.width || 1600, q.width ? 900 : 1000);
  const id = fresh(q.type.toLowerCase(), embed ? '' : `html: '<p>Hello, World!</p>',`);
  if (q.view) { evalJs(S, `(async () => { fe.setBp('mobile'); await new Promise((res) => setTimeout(res, 300)); return 'true'; })()`); await pause(100); }
  if (q.view || embed) { evalJs(S, `(() => { document.getElementById('block-panel').hidden = true; return 'true'; })()`); }
  await openPanel(id, embed);
  for (let k = 0; k < q.ops.length; k++) {
    const op = q.ops[k], want = q.reads[k];
    if (op[0] === 'code') { await openPanel(id, embed); await setText(field, op[2]); }
    if (op[0] === 'pull') await pullPx(id, op[2], op[3], op[4]);
    if (op[0] === 'view') { await openPanel(id, embed); await inViewNow(`${modeIn(op[2].toLowerCase())} ${op[3] ? `document.querySelector('#code-modal input[data-content="showSource"]').click();` : ''}`); }
    if (op[0] === 'switch') { await openPanel(id, embed); evalJs(S, `(() => { document.querySelector('#block-panel input[aria-label="Display Source Code"]').click(); return 'true'; })()`); await pause(200); }
    if (want) add(`Fresh ${name} ${op[1]}: ${want.areas.join()}`, areasOf(id).join() === want.areas.join(), areasOf(id).join());
  }
}
viewport(S, 1600, 1000);
evalJs(S, `(() => { fe.setBp('desktop'); return 'true'; })()`); await pause(200);

}
// A block that fills its section: its content stretches every row, and rows still go by a row's own height (CAP-T10EMBED2.json).
const EMBED2 = read('CAP-T10EMBED2'), P_LINES = (n) => Array.from({ length: n }, (_, k) => `<p>row ${k + 1}</p>`).join('');
const fills = async (bp, type = 'Embed') => {
  const id = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await sleep(200); const sid = fe.model.sections[1].id; fe.addBlock(sid, '${type}'); fe.setBp('${bp}'); await sleep(250); return JSON.stringify(fe.model.sections[1].blocks.at(-1).id); })()`);
  await openPanel(id, type === 'Embed');
  return id;
};
const fillsD = await fills('desktop');
await setText('textarea[data-content="embedHtml"]', P_LINES(10));
add('Fills its section, 10 lines: 10 rows', areasOf(fillsD)[0] === '1/2/11/10', areasOf(fillsD)[0]);
const fillsP = await fills('mobile'), onPhone = (name) => EMBED2.reads[name].areas[0][1];
for (const [lines, name] of [[6, 'phone 6 lines'], [20, 'phone 20 lines'], [2, 'phone 2 lines']]) {
  await setText('textarea[data-content="embedHtml"]', P_LINES(lines));
  add(`Fills its section on the phone, ${lines} lines: ${onPhone(name)}`, areasOf(fillsP)[1] === onPhone(name), areasOf(fillsP)[1]);
}
add('The desktop stays', areasOf(fillsP)[0] === EMBED2.reads['back on desktop'].areas[0][0], areasOf(fillsP)[0]);
evalJs(S, `(() => { fe.setBp('desktop'); return 'true'; })()`); await pause(150);
// Rise after rise and a fall, where the section's rows move by the block's, spare rows kept (CAP-T7THICK.json, predictions first).
const THICK = read('CAP-T7THICK'), MD_LINES = (n) => Array.from({ length: n }, (_, k) => `row ${k + 1}`).join('\n\n');
const secRows = (bp) => evalJs(S, `(() => JSON.stringify(fe.model.sections[1].rows.${bp}))()`);
for (const [tag, type, bp, field, text, ns] of [['Code desktop', 'Code', 'desktop', CODE_FIELD, P_LINES, [30, 40, 2]], ...(FULL ? [['Code phone', 'Code', 'mobile', CODE_FIELD, P_LINES, [30, 40, 2]], ['Markdown desktop', 'Markdown', 'desktop', 'textarea[data-content="markdown"]', MD_LINES, [20, 30, 2]], ['Markdown phone', 'Markdown', 'mobile', 'textarea[data-content="markdown"]', MD_LINES, [20, 30, 2]], ['Embed desktop', 'Embed', 'desktop', 'textarea[data-content="embedHtml"]', P_LINES, [10, 20, 2]]] : [])]) {
  const fid = await fills(bp, type), side = bp === 'desktop' ? 0 : 1, start = THICK.reads[`${tag} start`].section.rows;
  evalJs(S, `(() => { fe.model.sections[1].rows.${bp} = ${start}; return 'true'; })()`);
  for (const n of ns) {
    await setText(field, text(n).replace(/<\/p><p>/g, '</p>\n<p>'));
    const r = THICK.reads[`${tag} ${n}`], want = r.areas[0][side], rows = secRows(bp);
    add(`Fills, ${tag} ${n}: ${want}, ${r.section.rows} rows`, areasOf(fid)[side] === want && rows === r.section.rows, `${areasOf(fid)[side]}, ${rows}`);
  }
  evalJs(S, `(() => { fe.setBp('desktop'); return 'true'; })()`); await pause(100);
}

// Mode and the switch in the Code Editor view reach the block on closing, and give rows up (CAP-T10VIEW.json).
const VIEW = read('CAP-T10VIEW');
const viewId = fresh('code', `html: '<p>Hello, World!</p>',`);
await setText(CODE_FIELD, '<p>row 1</p><p>row 2</p><p>row 3</p>'); blur(); await pause(150);
const inView = async (change) => { evalJs(S, `(() => { document.querySelector('#block-panel [data-code-expand]').click(); ${change} document.querySelector('#code-modal .code-modal-close').click(); return 'true'; })()`); await pause(250); };
const pickMode = (v) => `{ const m = document.querySelector('#code-modal select'); m.value = '${v}'; m.dispatchEvent(new Event('change', { bubbles: true })); }`;
for (const [what, change, want] of [['CSS', pickMode('css'), 'closed on CSS'], ['Markdown', pickMode('markdown'), 'closed on Markdown'], ['HTML, switch off', `${pickMode('html')} document.querySelector('#code-modal input[data-content="showSource"]').click();`, 'closed, switch off']]) {
  await inView(change);
  const r = VIEW.reads[want], got = areasOf(viewId).join(), html = htmlOf(viewId, '.sqs-code-container');
  add(`View, closed on ${what}: ${r.areas[0][0]}`, got === r.areas[0].join() && norm(html) === norm(r.htmlOf), `${got} ${html}`);
}

// Markdown through the Code block's mode, on the real page, against the oracle's HTML for each
// sample (CAP-T10MD.json; the parser alone runs in npm run check, node scripts/check-markdown.mjs).
const MD = read('CAP-T10MD');
const mdId = fresh('code', `html: '<p>Hello, World!</p>',`);
await setMode('markdown');
const htmlNorm = (h) => String(h).replace(/\s+/g, ' ').replace(/> /g, '>').replace(/ </g, '<').trim();
for (let k = 0; k < MD.steps.length; k++) {
  if (MD.steps[k][0] !== 'setCode') continue;
  const name = MD.steps.slice(k + 1, k + 4).find((x) => x[0] === 'read')[1];
  await setText(CODE_FIELD, MD.steps[k][1]);
  const want = MD.reads[name].htmlOf, script = name === 'html' ? (h) => h.replace(/<div class="sqs-blockStatus">.*?Preview in safe mode<\/div><\/div><\/div>/s, '').replace('<div class="removed-script">Script Disabled</div>', '') : (h) => h;
  const got = script(htmlOf(mdId, '.sqs-code-container'));
  add(`Markdown ${name}`, htmlNorm(got) === htmlNorm(want), got);
}

const MD2 = read('CAP-T10MD2');
if (FULL) { // scripts in a Code and an Embed block
// A script (CAP-T10MD2.json): a note in its place under a status box, rows as if the box weren't there.
const scriptId = fresh('code', `html: '<p>Hello, World!</p>',`);
await setText(CODE_FIELD, MD2.steps.find((x) => x[0] === 'setCode')[1]);
const inScript = MD2.reads['code html with script'];
add('Script: note under a status box', norm(htmlOf(scriptId, '.sqs-code-container')) === norm(inScript.htmlOf), htmlOf(scriptId, '.sqs-code-container'));
add('Script: the box takes no rows', areasOf(scriptId).join() === inScript.areas[0].join(), areasOf(scriptId).join());
const boxes = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, b = d.querySelector('.fe-block[data-block-id="${scriptId}"]').getBoundingClientRect(), q = (s) => { const r = d.querySelector('.fe-block[data-block-id="${scriptId}"] ' + s).getBoundingClientRect(); return [r.x - b.x, r.y - b.y, r.width, r.height]; }; return JSON.stringify(['.sqs-blockStatus', '.sqs-blockStatus-box', '.sqs-blockStatus-box-title', '.sqs-blockStatus-box-message', '.sqs-blockStatus-box-button', '.removed-script'].map(q)); })()`);
inScript.sel.forEach((e, i) => { const o = inScript.sel[0].box, w = [e.box[0] - o[0], e.box[1] - o[1], e.box[2], e.box[3]]; add(`Script: box of ${e.cls}`, w.every((v, j) => Math.abs(v - boxes[i][j]) <= 1.5), `${boxes[i]} want ${w}`); });
const handler = MD2.steps.filter((x) => x[0] === 'setCode')[1][1];
await setText(CODE_FIELD, handler);
// Ours: the oracle keeps the handler; the canvas is the editor's own origin, so it is left out there (raw-held.js).
add('A handler is left out on the canvas', norm(htmlOf(scriptId, '.sqs-code-container')) === norm(MD2.reads['code html with handler'].htmlOf.replace(' onclick="0"', '')), htmlOf(scriptId, '.sqs-code-container'));
blur(); await pause(150);
await setMode('css');
const locked = evalJs(S, `(() => { const c = document.querySelector('#block-panel input[aria-label="Display Source Code"]'); c.click(); return JSON.stringify({ on: c.checked, disabled: c.disabled, html: document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${scriptId}"] .sqs-code-container').innerHTML }); })()`);
add('CSS holds the switch on', locked.on && locked.disabled && norm(locked.html) === norm(MD2.reads['css switch pressed'].htmlOf), JSON.stringify(locked));
const embedScript = fresh('embed', '');
evalJs(S, `(() => { ${toEmbedData} return 'true'; })()`); await pause(200);
await setText('textarea[data-content="embedHtml"]', MD2.steps.filter((x) => x[0] === 'setCode')[2][1]);
add('Embed: a script, its rows', areasOf(embedScript)[0] === MD2.reads['embed with script'].block.desktop, areasOf(embedScript)[0]);
// Ours: the oracle keeps the paragraph's onclick; Embed code on the canvas is the editor's own origin, so it is left out (raw-held.js).
add('Embed: a note under a status box, its handler left out on the canvas', htmlNorm(htmlOf(embedScript, '.sqs-embed-container')) === htmlNorm(MD2.reads['embed with script'].htmlOf.replace(' onclick="0"', '')), htmlOf(embedScript, '.sqs-embed-container'));

}
// Expand: a full-screen view with its own copy of the code. Real keys and clicks.
const code3 = start('code', `html: '<p>Hello, World!</p>',`);
const blockText = () => htmlOf(code3, '.sqs-code-container');
add('Expand sits where the oracle\'s does', (() => { const r = evalJs(S, `(() => { const P = document.querySelector('#block-panel .bp-code').getBoundingClientRect(), r = document.querySelector('#block-panel [data-code-expand]').getBoundingClientRect(); return JSON.stringify([P.right - r.right, P.bottom - r.bottom, r.width, r.height]); })()`); return r.join() === '4,4,36,36'; })());
const open = () => evalJs(S, `(() => { document.querySelector('#block-panel [data-code-expand]').click(); return JSON.stringify(!document.getElementById('code-modal').hidden); })()`);
add('Expand opens the view', open() === true);
add('The view is modal', evalJs(S, `(() => JSON.stringify(document.querySelector('#code-modal .code-modal-box').getAttribute('aria-modal')))()`) === 'true');
const box = (sel) => `(() => { const r = document.querySelector('#code-modal ${sel}').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()`;
const geo = evalJs(S, `(() => JSON.stringify({ box: ${box('.code-modal-box')}, close: ${box('.code-modal-close')}, mode: ${box('select')}, editor: ${box('.bp-code')}, scrim: ${box('.code-modal-scrim')}, c: (() => { const s = getComputedStyle(document.querySelector('.code-modal-scrim')); return [s.backgroundColor, s.opacity]; })() }))()`);
add('View 900 by 675, centred', near(geo.box, M.expand.modal.box, 1), geo.box);
add('Close in its place', Math.abs(geo.close[0] - M.expand.modal.close.box[0]) <= 1 && Math.abs(geo.close[1] - M.expand.modal.close.box[1]) <= 1 && geo.close[3] === 44, geo.close);
add('Mode 406 wide, in its place', near(geo.mode, M.expand.modal.mode, 1), geo.mode);
add('Editor 834 by 471, in its place', near(geo.editor, M.expand.modal.editor, 1), geo.editor);
add('Scrim colour and opacity', geo.c[0] === M.expand.modal.scrim.color && geo.c[1] === M.expand.modal.scrim.opacity, geo.c);
const typeModal = (text) => evalJs(S, `(() => { const t = document.querySelector('#code-modal textarea'); t.focus(); t.select(); document.execCommand('insertText', false, ${JSON.stringify(text)}); return 'true'; })()`);
typeModal('<p>one</p>'); await pause(200);
add('The block waits while it is open', blockText() === '<p>Hello, World!</p>', blockText());
browser(S, 'press', 'Backspace'); await pause(150);
add('Backspace stays in the code', evalJs(S, `(() => JSON.stringify(document.querySelector('#code-modal textarea').value === '<p>one</p'))()`) && !!fe_block(code3));
function fe_block(id) { return evalJs(S, `(() => JSON.stringify(!!fe.model.sections[1].blocks.find((x) => x.id === '${id}')))()`); }
typeModal('<p>one</p>');
evalJs(S, `(() => { document.querySelector('#code-modal .code-modal-close').click(); return 'true'; })()`); await pause(250);
add('Close writes the block and the panel', blockText() === '<p>one</p>' && evalJs(S, `(() => JSON.stringify(document.querySelector('#block-panel textarea[data-content="code"]').value))()`) === '<p>one</p>', blockText());
add('Closing gives the focus back to Expand', evalJs(S, `(() => JSON.stringify(document.activeElement?.matches('#block-panel [data-code-expand]')))()`) === true);
const undoneModal = evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === '${code3}').html); })()`);
add('One undo takes it all back', undoneModal === '<p>Hello, World!</p>', undoneModal);
const reselected = evalJs(S, `(async () => { fe.select(fe.model.sections[1].id, '${code3}'); await new Promise((r) => setTimeout(r, 150)); if (document.getElementById('block-panel').hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await new Promise((r) => setTimeout(r, 200)); return JSON.stringify(!!document.querySelector('#block-panel [data-code-expand]')); })()`);
open(); await pause(100);
browser(S, 'press', 'Escape'); await pause(200);
const afterEsc = evalJs(S, `(() => JSON.stringify({ gone: document.getElementById('code-modal').hidden, panel: !document.getElementById('block-panel').hidden }))()`);
add('Escape closes it, the panel stays', reselected && afterEsc.gone && afterEsc.panel, JSON.stringify(afterEsc));
open(); await pause(100);
const r0 = evalJs(S, `(() => { document.querySelector('.code-modal-scrim').click(); return JSON.stringify({ gone: document.getElementById('code-modal').hidden, panel: !document.getElementById('block-panel').hidden }); })()`);
add('A scrim click closes it, the panel stays', r0.gone && r0.panel, JSON.stringify(r0));
// Find in the view (ours): Cmd+F opens a bar, typing marks the matches, Enter steps, Escape shuts the bar and not the view.
open(); await pause(100);
typeModal('a b a c a'); await pause(150);
browser(S, 'press', 'Meta+f'); await pause(150);
browser(S, 'press', 'a'); await pause(150);
const found = () => evalJs(S, `(() => { const t = document.querySelector('#code-modal textarea'); return JSON.stringify({ bar: document.querySelector('#code-modal .code-find-count')?.textContent ?? null, marks: document.querySelectorAll('#code-modal .bp-code-hl .c-find').length, sel: [t.selectionStart, t.selectionEnd], open: !document.getElementById('code-modal').hidden }); })()`);
const f1 = found();
add('Find: the bar reads 1 of 3', f1.bar === '1 of 3' && f1.marks === 3, JSON.stringify(f1));
browser(S, 'press', 'Enter'); await pause(120); browser(S, 'press', 'Enter'); await pause(150);
const f3 = found();
add('Find: Enter twice picks the third', f3.bar === '3 of 3' && f3.sel.join() === '8,9', JSON.stringify(f3));
// Replace All (ours): every match swapped in one edit, the bar finds none, and one undo of the field gives the old code back.
const f5 = evalJs(S, `(async () => { const t = document.querySelector('#code-modal textarea'), w = document.querySelector('#code-modal .code-find-with'), all = document.querySelector('#code-modal [data-find-replace="all"]'); if (!w || !all) return JSON.stringify(null); w.value = 'x'; all.click(); await new Promise((r) => setTimeout(r, 150)); const after = t.value, bar = document.querySelector('#code-modal .code-find-count').textContent; t.focus(); document.execCommand('undo'); await new Promise((r) => setTimeout(r, 150)); return JSON.stringify({ after, bar, undone: t.value, marks: document.querySelectorAll('#code-modal .bp-code-hl .c-find').length }); })()`);
add('Find: Replace All swaps every match, one undo takes it back', f5?.after === 'x b x c x' && f5.bar === 'No results' && f5.undone === 'a b a c a', JSON.stringify(f5));
browser(S, 'press', 'Escape'); await pause(150);
const f4 = found();
add('Find: Escape shuts the bar, not the view', f4.bar === null && f4.marks === 0 && f4.open, JSON.stringify(f4));
browser(S, 'press', 'Escape'); await pause(200);
add('Find: a second Escape shuts the view', found().open === false);
evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
// Cmd+F over selected words starts from them; Cmd+G steps from the code and leaves the focus there.
evalJs(S, `(async () => { if (!document.querySelector('#block-panel [data-code-expand]')) { fe.select(fe.model.sections[1].id, '${code3}'); await new Promise((r) => setTimeout(r, 150)); if (document.getElementById('block-panel').hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await new Promise((r) => setTimeout(r, 200)); } return 'true'; })()`);
open(); await pause(100);
typeModal('ab x ab y ab'); await pause(150);
evalJs(S, `(() => { const t = document.querySelector('#code-modal textarea'); t.focus(); t.setSelectionRange(0, 2); return 'true'; })()`);
browser(S, 'press', 'Meta+f'); await pause(150);
const g1 = { ...found(), box: evalJs(S, `(() => JSON.stringify(document.querySelector('#code-modal .code-find input')?.value ?? null))()`) };
add('Find: Cmd+F on a selection fills the box with it', g1.box === 'ab' && g1.bar === '1 of 3' && g1.marks === 3, JSON.stringify(g1));
evalJs(S, `(() => { document.querySelector('#code-modal textarea').focus(); return 'true'; })()`);
browser(S, 'press', 'Meta+g'); await pause(120); browser(S, 'press', 'Meta+g'); await pause(150);
const g3 = { ...found(), inCode: evalJs(S, `(() => JSON.stringify(document.activeElement?.matches('#code-modal textarea')))()`) };
add('Find: Cmd+G twice from the code picks the third', g3.bar === '3 of 3' && g3.sel.join() === '10,12' && g3.inCode === true, JSON.stringify(g3));
browser(S, 'press', 'Meta+Shift+g'); await pause(150);
const g2 = found();
add('Find: Cmd+Shift+G steps back', g2.bar === '2 of 3' && g2.sel.join() === '5,7', JSON.stringify(g2));
browser(S, 'press', 'Escape'); await pause(150); browser(S, 'press', 'Escape'); await pause(200);
evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
// Match Case and Whole Word (ours): a click or Alt+C narrows the matches, and both start off each time the bar opens.
evalJs(S, `(async () => { if (!document.querySelector('#block-panel [data-code-expand]')) { fe.select(fe.model.sections[1].id, '${code3}'); await new Promise((r) => setTimeout(r, 150)); if (document.getElementById('block-panel').hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await new Promise((r) => setTimeout(r, 200)); } return 'true'; })()`);
open(); await pause(100);
typeModal('id hidden ID'); await pause(150);
browser(S, 'press', 'Meta+f'); await pause(150);
browser(S, 'press', 'i'); await pause(100); browser(S, 'press', 'd'); await pause(150);
const opts = () => ({ ...found(), on: evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#code-modal [data-find-opt]')].map((b) => b.getAttribute('aria-pressed'))))()`) });
const w0 = opts();
add('Find: id over id hidden ID reads 1 of 3', w0.bar === '1 of 3' && w0.marks === 3 && w0.on?.join() === 'false,false', JSON.stringify(w0));
browser(S, 'click', '#code-modal [data-find-opt="wholeWord"]'); await pause(150);
const w1 = opts();
add('Find: Whole Word reads 1 of 2', w1.bar === '1 of 2' && w1.marks === 2 && w1.on?.join() === 'false,true', JSON.stringify(w1));
browser(S, 'press', 'Alt+c'); await pause(150);
const w2 = opts();
add('Find: Alt+C for Match Case reads 1 of 1', w2.bar === '1 of 1' && w2.marks === 1 && w2.sel.join() === '0,2' && w2.on?.join() === 'true,true', JSON.stringify(w2));
browser(S, 'press', 'Escape'); await pause(150);
evalJs(S, `(() => { const t = document.querySelector('#code-modal textarea'); t.focus(); t.setSelectionRange(0, 2); return 'true'; })()`);
browser(S, 'press', 'Meta+f'); await pause(150);
const w3 = opts();
add('Find: the switches start off again', w3.bar === '1 of 3' && w3.marks === 3 && w3.on?.join() === 'false,false', JSON.stringify(w3));
browser(S, 'press', 'Escape'); await pause(150); browser(S, 'press', 'Escape'); await pause(200);
evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);

// Go to line (ours): the status line reads the caret's line and column; Ctrl+G on a Mac (Alt+G elsewhere), 40:7 and Enter put
// the caret at line 40 column 7 and shut the box, opening a fold over it; Escape shuts the box, not the view.
add('Go to: lineCol of a, bc at 3 is [2, 2]', lineCol('a\nbc', 3).join() === '2,2', lineCol('a\nbc', 3));
{
  const L = Array.from({ length: 50 }, (_, i) => (i === 29 ? '<div>' : i === 44 ? '</div>' : i > 29 && i < 44 ? '<p>x</p>' : `line ${i + 1}`)), T = L.join('\n');
  const at = (ln, col) => L.slice(0, ln - 1).join('\n').length + (ln > 1 ? 1 : 0) + col - 1;
  const goKey = evalJs(S, `(() => JSON.stringify(/mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '') ? 'Control+g' : 'Alt+g'))()`);
  evalJs(S, `(async () => { if (!document.querySelector('#block-panel [data-code-expand]')) { fe.select(fe.model.sections[1].id, '${code3}'); await new Promise((r) => setTimeout(r, 150)); if (document.getElementById('block-panel').hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await new Promise((r) => setTimeout(r, 200)); } return 'true'; })()`);
  open(); await pause(100);
  typeModal(T); await pause(150);
  const caretAt = (x) => evalJs(S, `(() => { const t = document.querySelector('#code-modal textarea'); t.focus(); t.setSelectionRange(${x}, ${x}); return 'true'; })()`);
  caretAt(at(12, 5)); await pause(150);
  const s1 = evalJs(S, `(() => JSON.stringify([document.querySelector('#code-modal .code-status-at')?.textContent, document.querySelector('#code-modal .code-status-mode')?.textContent]))()`);
  add('Go to: the status line reads Ln 12, Col 5', s1.join('|') === 'Ln 12, Col 5|HTML', JSON.stringify(s1));
  const where = () => evalJs(S, `(async () => { const { fullOf, realOf, foldsOf } = await import('/src/code-fold.js'); const t = document.querySelector('#code-modal textarea'), x = realOf(t, t.selectionStart); return JSON.stringify({ x, one: x === realOf(t, t.selectionEnd), same: fullOf(t) === ${JSON.stringify(T)}, box: !!document.querySelector('#code-modal .code-goto'), inCode: document.activeElement === t, folds: foldsOf(t)?.tops.length ?? 0, scrolled: t.scrollTop > 0, status: document.querySelector('#code-modal .code-status-at')?.textContent, open: !document.getElementById('code-modal').hidden, at: document.activeElement ? document.activeElement.tagName + '.' + document.activeElement.className : null }); })()`);
  const jump = async () => { browser(S, 'press', goKey); await pause(150); evalJs(S, `(() => { document.execCommand('insertText', false, '40:7'); return 'true'; })()`); browser(S, 'press', 'Enter'); await pause(250); };
  await jump();
  const j1 = where();
  add('Go to: 40:7 puts the caret there and shuts the box', j1.x === at(40, 7) && j1.one && j1.same && !j1.box && j1.inCode && j1.scrolled && j1.status === 'Ln 40, Col 7', JSON.stringify(j1));
  caretAt(0); await pause(100);
  evalJs(S, `(() => { [...document.querySelectorAll('#code-modal .bp-code-n')].find((n) => parseInt(n.textContent, 10) === 30)?.querySelector('[data-fold]')?.click(); document.querySelector('#code-modal textarea').focus(); return 'true'; })()`); await pause(150);
  const folded = where().folds;
  await jump();
  const j2 = where();
  add('Go to: the jump opens a fold over line 40', folded === 1 && j2.folds === 0 && j2.x === at(40, 7) && j2.same && !j2.box, JSON.stringify({ folded, j2 }));
  browser(S, 'press', goKey); await pause(150);
  const opened = !!evalJs(S, `(() => JSON.stringify(document.activeElement?.matches('#code-modal .code-goto input')))()`);
  browser(S, 'press', 'Escape'); await pause(150);
  const e1 = where();
  add('Go to: Escape shuts the box, not the view', opened && !e1.box && e1.inCode && e1.open && e1.x === at(40, 7), JSON.stringify({ opened, e1 }));
  browser(S, 'press', 'Escape'); await pause(200);
  evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}

// Ours, not on the oracle (app/src/code-colors.js): with the caret in a CSS colour the Code Editor view shows its swatch
// by the status line; the picker's colour goes into the code as written, one undo step; elsewhere the swatch hides.
{
  add('css colour swatch: #abc stays short, same case', recolour(cssColourAt('a{color:#ABC}', 10, 'css'), '#112233') === '#123' && recolour(cssColourAt('p{color:rgba(1, 2, 3, .5)}', 12, 'css'), '#00ff00') === 'rgba(0, 255, 0, .5)', 'no');
  const id = start('code', `html: 'a { color: #ff0000; }', codeMode: 'css',`);
  const swatch = (x) => evalJs(S, `(async () => { const t = document.querySelector('#code-modal textarea'); t.focus(); t.setSelectionRange(${x}, ${x}); t.dispatchEvent(new Event('keyup', { bubbles: true })); await new Promise((r) => setTimeout(r, 150)); const w = document.querySelector('#code-modal .code-swatch'); return JSON.stringify({ shown: !!w && !w.hidden && w.getBoundingClientRect().width > 0, bg: w ? getComputedStyle(w).backgroundColor : null, code: t.value }); })()`);
  evalJs(S, `(async () => { document.querySelector('#block-panel [data-code-expand]').click(); await new Promise((r) => setTimeout(r, 200)); return 'true'; })()`);
  const s1 = swatch(14);
  add('css colour swatch: shown in the colour', s1.shown && s1.bg === 'rgb(255, 0, 0)', JSON.stringify(s1));
  const picked = evalJs(S, `(async () => { const i = document.querySelector('#code-modal [data-code-swatch]'); i.value = '#00ff00'; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 200)); const t = document.querySelector('#code-modal textarea'); return JSON.stringify({ code: t.value, inCode: document.activeElement === t }); })()`);
  add('css colour swatch: the pick goes into the code', picked.code === 'a { color: #00ff00; }' && picked.inCode, JSON.stringify(picked));
  browser(S, 'press', undoKey); await pause(200);
  const undone = evalJs(S, `(() => JSON.stringify(document.querySelector('#code-modal textarea').value))()`);
  add('css colour swatch: one undo gives #ff0000', undone === 'a { color: #ff0000; }', JSON.stringify(undone));
  const s2 = swatch(1);
  add('css colour swatch: hidden off a colour', !s2.shown, JSON.stringify(s2));
  evalJs(S, `(async () => { document.querySelector('#code-modal .code-modal-close').click(); await new Promise((r) => setTimeout(r, 250)); return JSON.stringify('${id}'); })()`);
}
// Add Block > Markdown (CAP-T10PRE.json, CAP-T10MD*.json): a type of its own, with real presses and keys.
const PRE = read('CAP-T10PRE'), MD3 = read('CAP-T10MD3'), MD5 = read('CAP-T10MD5'), MD6 = read('CAP-T10MD6'), MD7 = read('CAP-T10MD7');
const MD_FIELD = 'textarea[data-content="markdown"]';
const mdBlock = (id, what = 'innerHTML') => evalJs(S, `(() => { const e = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${id}"] .sqs-block-markdown .sqs-block-content'); return JSON.stringify(e ? e.${what} : null); })()`);
const mdBox = (q) => evalJs(S, `(() => { const e = document.querySelector(${JSON.stringify(q)}); if (!e) return 'null'; const r = e.getBoundingClientRect(); return JSON.stringify([r.left, r.top, r.width, r.height]); })()`);
const pressAt = async (q) => { const b = mdBox(q); if (!b) throw new Error(`nothing at ${q}`); drag(S, [b[0] + b[2] / 2, b[1] + b[3] / 2], [b[0] + b[2] / 2, b[1] + b[3] / 2], { steps: 1, holdMs: 30 }); await pause(220); };
const key = async (k) => { browser(S, 'press', k); await pause(120); };
const mdVal = (root = '#block-panel') => evalJs(S, `(() => JSON.stringify(document.querySelector('${root} ${MD_FIELD}').value))()`);
const setMd = async (t) => { await setText(MD_FIELD, t); evalJs(S, `(() => { document.querySelector('#block-panel ${MD_FIELD}').focus(); return 'true'; })()`); await pause(80); };
const caret = (at) => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${MD_FIELD}'); f.focus(); f.setSelectionRange(${at}, ${at}); return 'true'; })()`);
const selAll = () => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${MD_FIELD}'); f.focus(); f.select(); return 'true'; })()`);
const mdBtn = (label) => `#block-panel .bp-md-bar [aria-label="${label}"]`;
const line = (name, f = MD5) => f.reads[name].panelEls.map((p) => p.label).filter((l) => l !== 'Toggle visibility' && l !== 'Add markdown…').join('\n');
const freshMd = async () => {
  evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 16, mobile: 16 }; fe.setBp('desktop'); fe.load(next); await new Promise((res) => setTimeout(res, 200)); return 'true'; })()`);
  const id = evalJs(S, `(async () => { const sid = fe.model.sections[1].id; fe.addBlock(sid, 'Markdown'); await new Promise((res) => setTimeout(res, 300)); return JSON.stringify(fe.model.sections[1].blocks.at(-1).id); })()`);
  await openPanel(id);
  return id;
};
const md = await freshMd();
const land = PRE.reads['markdown selected'].block;
add('Markdown lands in its place', areasOf(md).join() === [land.desktop, land.mobile].join(), areasOf(md).join());
add('Markdown holds its placeholder', norm(mdBlock(md)) === norm(MD.reads.start.htmlOf), mdBlock(md));
const mdLook = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, b = d.querySelector('.fe-block[data-block-id="${md}"]'), st = b.querySelector('.sqs-blockStatus'), P = document.getElementById('block-panel'); return JSON.stringify({ cls: b.querySelector('.sqs-block').className, type: b.querySelector('.sqs-block').dataset.blockType, color: b.ownerDocument.defaultView.getComputedStyle(st).color, z: b.ownerDocument.defaultView.getComputedStyle(st).zIndex, h: st.getBoundingClientRect().height, tabs: [...P.querySelectorAll('[role=tab]')].map((e) => e.textContent), bar: [...document.querySelectorAll('#block-toolbar button')].map((e) => e.getAttribute('aria-label')), ph: P.querySelector('${MD_FIELD}').placeholder }); })()`);
add('Markdown class and type', mdLook.cls.includes('sqs-block-markdown') && mdLook.cls.includes('markdown-block') && mdLook.type === '1337', mdLook.cls);
add('Placeholder colour, z, height', mdLook.color === 'rgba(0, 0, 0, 0.3)' && mdLook.z === '1001' && Math.abs(mdLook.h - 22.4) < 0.6, JSON.stringify(mdLook));
add('Content tab alone', mdLook.tabs.join() === 'Content', mdLook.tabs.join());
add('Markdown toolbar', mdLook.bar.join() === PRE.reads['markdown selected'].controls.slice(9).map((c) => c.label).filter((l) => !l.startsWith('Move')).join(), mdLook.bar.join());
add('Editor placeholder', mdLook.ph === 'Add markdown…', mdLook.ph);
// The panel's parts, from its corner (the oracle's is at 343, 301).
const pBox = mdBox('#block-panel'), inP = (b) => [b[0] - pBox[0] + 343, b[1] - pBox[1] + 301, b[2], b[3]];
add('Panel 575 by 500', pBox[2] === 575 && pBox[3] === 500, pBox);
const readBar = PRE.reads['markdown panel'].controls;
for (const l of ['Heading', 'Bold', 'Italic', 'Link', 'Bulleted List', 'Numbered List', 'Quote']) {
  const w = readBar.find((c) => c.label === l).box, g = inP(mdBox(`#block-panel .bp-md-bar [aria-label="${l}"]`)), ok = (i, by = 0) => Math.abs(g[i] - by - w[i]) <= 1.5;
  // Heading's width is its name's; each button after it moves by that width alone (fontRow).
  if (l === 'Heading') { headDx = g[2] - w[2]; fontRow(`${l} in its place`, ok(0) && ok(1) && ok(3), ok(2), ok(2, headDx) && Math.abs(headDx) <= FONT_ROOM, `width only) ${g} want ${w}`); }
  else fontRow(`${l} in its place`, ok(1) && ok(2) && ok(3), ok(0), ok(0, headDx) && Math.abs(headDx) <= FONT_ROOM, `x by Heading's ${headDx.toFixed(2)} px only) ${g} want ${w}`);
}
const wantExp = readBar.find((c) => c.label === '' && c.box[2] === 36).box, gotExp = inP(mdBox('#block-panel .bp-code-expand'));
add('Expand in its place', gotExp.every((v, i) => Math.abs(v - wantExp[i]) <= 1.5), `${gotExp} want ${wantExp}`);
const gotEd = inP(mdBox('#block-panel .bp-code')), wantEd = PRE.reads['markdown panel'].panelEls[0].box;
add('Editor in its place', gotEd.every((v, i) => Math.abs(v - wantEd[i]) <= 1.5), `${gotEd} want ${wantEd}`);
const wantA = readBar.find((c) => c.role === 'a').box, gotA = inP(mdBox('#block-panel .bp-md-note a'));
add('Cheatsheet link in its place', Math.abs(gotA[0] - wantA[0]) <= 3 && Math.abs(gotA[1] - wantA[1]) <= 2, `${gotA} want ${wantA}`);
add('Cheatsheet is our own note', evalJs(S, `(() => JSON.stringify(document.querySelector('#block-panel .bp-md-note a').getAttribute('href')))()`) === 'help-markdown.html');

if (FULL) { // all 19 samples through the block
// All 19 samples through the block, with the rows each left on the oracle.
for (let k = 0; k < MD.steps.length; k++) {
  if (MD.steps[k][0] !== 'setCode') continue;
  const name = MD.steps.slice(k + 1, k + 4).find((x) => x[0] === 'read')[1];
  await setMd(MD.steps[k][1]);
  // A table cell's data-label (its column's name, for a phone's card layout, #1179) is ours; the rest is the oracle's.
  add(`Block ${name}`, htmlNorm(mdBlock(md).replace(/(<td) data-label="[^"]*"/g, '$1')) === htmlNorm(MD.reads[name].htmlOf), mdBlock(md));
  if (MD.reads[name].areas) add(`Block ${name} rows`, areasOf(md)[0] === MD.reads[name].areas[0][0], `${areasOf(md)[0]} want ${MD.reads[name].areas[0][0]}`);
}

}
const empty = async () => { selAll(); await key('Backspace'); await pause(150); };
if (FULL) { // rows on emptying
// Rows on emptying (CAP-T10MD6.json): its placeholder is 22 tall like any line, so the rule stays the same.
const mdRows = await freshMd();
const checkRows = (name) => add(`Rows: ${name}`, areasOf(mdRows)[0] === MD6.reads[name].areas[0][0], `${areasOf(mdRows)[0]} want ${MD6.reads[name].areas[0][0]}`);
const TEN = 'a\n\nb\n\nc\n\nd\n\ne\n\nf\n\ng\n\nh\n\ni\n\nj';
checkRows('fresh');
await setMd('a'); checkRows('one letter');
await empty(); checkRows('emptied from 6'); add('Emptied: the placeholder is back', norm(mdBlock(mdRows)) === norm(MD6.reads['emptied from 6'].htmlOf), mdBlock(mdRows));
await setMd('a'); checkRows('a after empty');
await empty(); checkRows('emptied from 2');
await setMd(TEN); checkRows('ten paragraphs');
await empty(); checkRows('emptied from ten');
await setMd('# a'); checkRows('h1');
await empty(); checkRows('emptied from h1');
await setMd(TEN); checkRows('ten again');
await setMd('a'); checkRows('ten to one');
await empty(); checkRows('emptied after the fall');

}
// The toolbar, by real presses (CAP-T10MD2.json, CAP-T10MD3.json, CAP-T10MD6.json).
const MD2R = MD2.reads, firstLabel = (r) => r.panelEls.map((p) => p.label).join('');
const m = await freshMd();
const pressOn = async (btn, text, name, want) => { await setMd(text); selAll(); await pressAt(mdBtn(btn)); add(name, mdVal() === want, JSON.stringify(mdVal())); };
for (const [btn, x] of [['Bold', 'bold empty typed'], ['Italic', 'italic empty typed'], ['Bulleted List', 'bullet empty typed'], ['Numbered List', 'number empty typed'], ['Quote', 'quote empty typed']]) {
  await empty(); await pressAt(mdBtn(btn)); await key('x');
  add(`${btn} on nothing, then a letter`, mdVal() === firstLabel(MD2R[x]), JSON.stringify(mdVal()));
}
await pressOn('Bold', 'word', 'Bold wraps a selection', firstLabel(MD2R['bold selected']));
await pressAt(mdBtn('Bold')); add('Bold again takes it off', mdVal() === firstLabel(MD2R['bold again']), JSON.stringify(mdVal()));
await pressOn('Italic', 'word', 'Italic wraps a selection', firstLabel(MD2R['italic selected']));
// The bar's keys (ours): Cmd+B and Cmd+I do what Bold and Italic do, the selection kept.
const mdSel = () => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${MD_FIELD}'); return JSON.stringify([f.value, f.value.slice(f.selectionStart, f.selectionEnd)]); })()`);
await setMd('word'); selAll(); await key('Meta+b');
add('Cmd+B wraps a selection', mdSel().join() === '**word**,word', JSON.stringify(mdSel()));
await key('Meta+b'); add('Cmd+B again takes it off', mdSel().join() === 'word,word', JSON.stringify(mdSel()));
await key('Meta+i'); add('Cmd+I wraps it as Italic does', mdSel().join() === '*word*,word', JSON.stringify(mdSel()));
// Cmd+Shift+8, 7 and 9 press Bulleted List, Numbered List and Quote (ours); Cmd+Alt digits pick what the Keyboard
// Shortcuts sheet lists for a Text block: 6 5 4 3 Heading 1 to 4, 2 1 0 Paragraph.
const bulletOn = () => evalJs(S, `(() => JSON.stringify(document.querySelector('${mdBtn('Bulleted List')}').getAttribute('aria-checked')))()`);
await setMd('a\nb'); selAll(); await key('Meta+Shift+8');
add('Cmd+Shift+8 bullets the lines as Bulleted List does', mdVal() === '* a\n* b' && bulletOn() === 'true', JSON.stringify([mdVal(), bulletOn()]));
await key('Meta+Shift+8'); add('Cmd+Shift+8 again takes them off', mdVal() === 'a\nb', JSON.stringify(mdVal()));
await key('Meta+Shift+7'); add('Cmd+Shift+7 numbers them', mdVal() === '1. a\n2. b', JSON.stringify(mdVal()));
await setMd('a\nb'); selAll(); await key('Meta+Shift+9'); add('Cmd+Shift+9 quotes them', mdVal() === '> a\n> b', JSON.stringify(mdVal()));
const sheetSrc = readFileSync(new URL('../app/src/shortcuts-sheet.js', import.meta.url), 'utf8');
const sheetDigits = (/'Heading 1 to 4', 'Mod\+Alt\+([\d ]+)'/.exec(sheetSrc)?.[1] || '').split(' ');
add('The sheet lists Heading 1 to 4 as Mod+Alt+6 5 4 3', sheetDigits.join() === '6,5,4,3', JSON.stringify(sheetDigits));
await setMd('a\nb'); caret(0);
for (const [i, d] of sheetDigits.entries()) {
  await key(`Meta+Alt+${d}`);
  add(`Cmd+Alt+${d} makes the line Heading ${i + 1}, as the sheet's row says`, mdVal() === `${'#'.repeat(i + 1)} a\nb`, JSON.stringify(mdVal()));
}
await key('Meta+Alt+1'); add('Cmd+Alt+1 back to Paragraph', mdVal() === 'a\nb', JSON.stringify(mdVal()));
await key('Meta+Alt+6'); await key('Meta+Alt+0'); add('Cmd+Alt+0 back to Paragraph', mdVal() === 'a\nb', JSON.stringify(mdVal()));
// A paste of one web address over words links them (ours): a real paste event on the panel's field.
const pasteMd = (text) => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${MD_FIELD}'), d = new DataTransfer(); d.setData('text/plain', ${JSON.stringify(text)}); f.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); return JSON.stringify([f.value, f.selectionStart, f.selectionEnd]); })()`);
await setMd('see docs'); evalJs(S, `(() => { const f = document.querySelector('#block-panel ${MD_FIELD}'); f.focus(); f.setSelectionRange(4, 8); return 'true'; })()`);
const pastedLink = pasteMd('https://x.io'); await pause(150);
add('A pasted address links the selection', pastedLink.join() === 'see [docs](https://x.io),24,24' && /<a href="https:\/\/x\.io">docs<\/a>/.test(mdBlock(m)), JSON.stringify([pastedLink, mdBlock(m)]));
await pressOn('Bold', 'one\ntwo', 'Bold over two lines', line('bold over two lines', MD7));
await pressOn('Bulleted List', 'one\ntwo', 'Bullets on two lines', '* one\n* two');
await pressAt(mdBtn('Bulleted List')); add('Bullets again', mdVal() === 'one\ntwo', JSON.stringify(mdVal()));
await pressOn('Numbered List', 'one\ntwo', 'Numbers on two lines', '1. one\n2. two'); // the oracle writes 1. 1. (CAP-T10MD2.json); ours counts 1 2 since #1141, the same list
await pressOn('Quote', 'one\ntwo', 'Quote on two lines', '> one\n> two');
await pressOn('Quote', 'word', 'Quote', '> word'); await pressAt(mdBtn('Quote')); add('Quote twice', mdVal() === line('quote twice', MD6), JSON.stringify(mdVal()));
await pressOn('Numbered List', 'word', 'Number', '1. word'); await pressAt(mdBtn('Numbered List')); add('Number twice', mdVal() === line('number twice', MD6), JSON.stringify(mdVal()));
await pressOn('Bulleted List', 'word', 'Bullet', '* word'); await pressAt(mdBtn('Numbered List')); add('Bullet then number', mdVal() === line('bullet then number', MD6), JSON.stringify(mdVal()));
if (FULL) { // Heading's list, the bar following the caret, no shortcuts
// Heading's list.
await setMd('word'); selAll(); await pressAt(mdBtn('Heading'));
const hList = evalJs(S, `(() => { const l = document.querySelector('#block-panel .bp-md-list'); const r = l.getBoundingClientRect(), P = document.getElementById('block-panel').getBoundingClientRect(); return JSON.stringify({ names: [...l.children].map((e) => e.textContent), box: [r.left - P.left + 343, r.top - P.top + 301, r.width, r.height], on: document.querySelector('#block-panel .bp-md-heading').classList.contains('is-on') }); })()`);
add('Heading lists five', hList.names.join() === 'Paragraph,Heading 1,Heading 2,Heading 3,Heading 4', hList.names.join());
add('The list in its place', Math.abs(hList.box[0] - 384) <= 1 && Math.abs(hList.box[1] - 408) <= 1 && Math.abs(hList.box[2] - 80) <= 1 && Math.abs(hList.box[3] - 220) <= 1 && hList.on, JSON.stringify(hList));
const pickH = async (n) => { await pressAt(`#block-panel .bp-md-list button:nth-child(${n + 1})`); };
await pickH(1);
add('Heading 1', mdVal() === firstLabel(MD3.reads['h1 picked']) && norm(mdBlock(m)) === MD3.reads['h1 picked'].htmlOf, `${mdVal()} ${mdBlock(m)}`);
const headWide = mdBox(mdBtn('Heading'));
add('The button follows its name', Math.abs(headWide[2] - MD3.reads['h1 picked'].controls.find((c) => c.label === 'Heading').box[2]) <= 3 && evalJs(S, `(() => JSON.stringify(document.querySelector('#block-panel .bp-md-heading span').textContent))()`) === 'Heading 1', headWide);
await pressAt(mdBtn('Heading')); await pickH(2); add('Heading 2 takes over', mdVal() === firstLabel(MD3.reads['h2 picked']), JSON.stringify(mdVal()));
await pressAt(mdBtn('Heading')); await pickH(0); add('Paragraph takes it off', mdVal() === firstLabel(MD3.reads['paragraph picked']), JSON.stringify(mdVal()));
await setMd('## one\nline two'); selAll(); await pressAt(mdBtn('Heading')); await pickH(3); add('Heading on two lines', mdVal() === line('heading on two lines', MD6), JSON.stringify(mdVal()));
await setMd('word'); selAll(); await pressAt(mdBtn('Heading')); await pressAt('#block-panel .bp-md-note'); add('A press away closes the list', evalJs(S, `(() => JSON.stringify(document.querySelector('#block-panel .bp-md-list').hidden))()`) === true);
// The toolbar follows the caret; Bold and Italic never show.
const onBtns = () => evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#block-panel .bp-md-btn.is-on')].map((e) => e.getAttribute('aria-label'))))()`).join();
for (const [text, at, want] of [['* a', 3, 'Bulleted List'], ['1. a', 4, 'Numbered List'], ['> a', 3, 'Quote'], ['**bold**', 4, ''], ['*ital*', 3, '']]) { await setMd(text); caret(at); await pause(120); add(`On ${text}: ${want || 'nothing'} shows`, onBtns() === want, onBtns()); }
await setMd('## h'); caret(4); await pause(120);
add('On a heading its name shows', evalJs(S, `(() => JSON.stringify(document.querySelector('#block-panel .bp-md-heading span').textContent))()`) === 'Heading 2');
// The oracle's field has no shortcuts: Cmd+B, I and K change nothing there (CAP-T10MD5.json). Ours press Bold, Italic and
// Link, a departure from the oracle kept on purpose (02e3c18d); Cmd+B and I are read with the bar above, Cmd+K here.
await setMd('word'); selAll(); await key('Meta+k');
const kLink = evalJs(S, `(() => JSON.stringify({ open: !document.getElementById('link-popover').hidden, text: document.querySelector('#block-panel ${MD_FIELD}').value }))()`);
add('Cmd+K opens the link box as Link does', kLink.open && kLink.text === 'word', JSON.stringify(kLink));
await pressAt('#block-panel .sp-tab'); await pause(150);
}
const MD8 = read('CAP-T10MD8');
const page = (href) => `#link-popover .lk-page[data-href="${href}"]`;
const lr = MD3.reads['link services'].controls, lk = (l) => lr.find((c) => c.label === l).box;
if (FULL || FONTS) { // list keys and Link, each press
// Enter and Backspace on a list line (CAP-T10MD5.json, CAP-T10MD6.json).
const keysOn = async (text, keys, want, name) => { await setMd(text); caret(text.length); for (const k of keys) await key(k); add(name, mdVal() === want, JSON.stringify(mdVal())); };
await keysOn('* a', ['Enter', 'b'], line('Enter on bullet'), 'Enter on a bullet');
await keysOn('1. a', ['Enter', 'b'], line('Enter on number'), 'Enter on a number');
await keysOn('> a', ['Enter', 'b'], line('Enter on quote'), 'Enter on a quote');
await keysOn('* a', ['Enter', 'Enter', 'b'], line('Enter twice on a bullet', MD6), 'Enter twice on a bullet');
await keysOn('1. a', ['Enter', 'Enter', 'b'], line('Enter twice on a number', MD6), 'Enter twice on a number');
await keysOn('> a', ['Enter', 'Enter', 'b'], line('Enter twice on a quote', MD6), 'Enter twice on a quote');
await keysOn('* a', ['Enter', 'Backspace', 'b'], line('Backspace on a new bullet', MD6), 'Backspace on a new bullet');
await keysOn('* a', ['Enter', 'Enter', 'Enter', 'b'], line('Enter three times on a bullet', MD8), 'Enter three times on a bullet');
await keysOn('1. a', ['Enter', 'Enter', 'Enter', 'b'], line('Enter three times on a number', MD8), 'Enter three times on a number');
await keysOn('> a', ['Enter', 'Enter', 'Enter', 'b'], line('Enter three times on a quote', MD8), 'Enter three times on a quote');
await keysOn('1. a', ['Enter', 'Backspace', 'b'], line('Backspace on a new number', MD8), 'Backspace on a new number');
await keysOn('> a', ['Enter', 'Backspace', 'b'], line('Backspace on a new quote', MD8), 'Backspace on a new quote');
await keysOn('plain', ['Enter', 'b'], line('Enter on plain', MD8), 'Enter on plain');
await setMd('* ab'); caret(3); await key('Enter'); await key('c'); add('Enter mid line', mdVal() === line('Enter mid line', MD8), JSON.stringify(mdVal()));
await setMd('* a'); caret(0); await key('Enter'); add('Enter at the start of a bullet', mdVal() === line('Enter at the start of a bullet', MD8), JSON.stringify(mdVal()));

// Link (CAP-T10MD3.json, CAP-T10MD4.json, CAP-T10MD5.json, CAP-T10MD7.json).
const linkOpen = () => evalJs(S, `(() => JSON.stringify(!document.getElementById('link-popover').hidden))()`);
const noUrl = (s) => s.replace(/<https>/g, 'https://');
await setMd('word'); selAll(); await pressAt(mdBtn('Link'));
const inPanel = (b) => { const P = mdBox('#block-panel'); return [b[0] - P[0] + 343, b[1] - P[1] + 301, b[2], b[3]]; };
// The box hangs under Link, so it moves with Link, by Heading's width (fontRow).
{
  const pill = inPanel(mdBox('#link-popover .lk-pill')), row = inPanel(mdBox('#link-popover .lk-row')), wp = lk('URL'), wr = lk('Enter link, search, or add files');
  const x = (g, w, by = 0) => Math.abs(g[0] - by - w[0]) <= 2, inRoom = (g, w) => x(g, w, headDx) && Math.abs(headDx) <= FONT_ROOM;
  fontRow('Link: URL pill in its place', Math.abs(pill[1] - wp[1]) <= 2, x(pill, wp), inRoom(pill, wp), `x by Heading's ${headDx.toFixed(2)} px only) ${pill} want ${wp}`);
  fontRow('Link: field in its place', [1, 2, 3].every((i) => Math.abs(row[i] - wr[i]) <= 2), x(row, wr), inRoom(row, wr), `x by Heading's ${headDx.toFixed(2)} px only) ${row} want ${wr}`);
}
add('Link: first page in its place', inPanel(mdBox(page('/services'))).every((v, i) => Math.abs(v - lk('Services/services')[i]) <= 5), `${inPanel(mdBox(page('/services')))} want ${lk('Services/services')}`);
add('Link: no new tab box here', evalJs(S, `(() => JSON.stringify(document.querySelector('#link-popover .lk-newtab').offsetHeight))()`) === 0);
add('Link: the button stays lit', mdBox('#block-panel .bp-md-btn.is-on') !== null);
await pressAt(page('/services'));
add('A page fills the field and stays', evalJs(S, `(() => JSON.stringify(document.querySelector('#link-popover .lk-input').value))()`) === '/services' && linkOpen() && mdVal() === 'word', JSON.stringify(mdVal()));
await key('Enter');
add('Enter writes it and closes', mdVal() === line('option then Enter') && !linkOpen() && htmlNorm(mdBlock(m)) === MD5.reads['option then Enter'].htmlOf, `${mdVal()} ${mdBlock(m)}`);
await setMd('word'); selAll(); await pressAt(mdBtn('Link')); await pressAt(page('/services')); await pressAt('#block-panel .sp-tab');
add('A press away writes it too', mdVal() === line('option then press away') && !linkOpen(), JSON.stringify(mdVal()));
const onCaret = async (text, at, how, want, name) => { await setMd(text); caret(at); await pressAt(mdBtn('Link')); if (typeof how === 'string') await pressAt(page(how)); else { for (const c of how) await key(c); } await key('Enter'); add(name, mdVal() === want, JSON.stringify(mdVal())); };
await onCaret('word', 4, '/about', line('caret at end, option, Enter'), 'A caret at the end: the address is the words');
await onCaret('word more', 0, '/about', line('caret at start, option, Enter'), 'A caret at the start');
await empty(); await pressAt(mdBtn('Link')); await pressAt(page('/about')); await key('Enter');
add('An empty block', mdVal() === line('empty, option, Enter', MD7), JSON.stringify(mdVal()));
await setMd('word'); selAll(); await pressAt(mdBtn('Link')); for (const c of 'example.test') await key(c); await key('Enter');
add('A typed domain gains https', mdVal() === noUrl(line('typed domain')), JSON.stringify(mdVal()));
// A caret in a link: the link, with Edit, Copy and Remove Link.
await setMd('[a](/x)'); caret(2); await pressAt(mdBtn('Link'));
const sum = evalJs(S, `(() => JSON.stringify({ href: document.querySelector('#link-popover .lk-md-href')?.textContent, acts: [...document.querySelectorAll('#link-popover [data-md-link]')].map((e) => e.textContent) }))()`);
add('A link shows with Edit, Copy, Remove Link', sum.href === '/x' && sum.acts.join() === 'Edit,Copy,Remove Link', JSON.stringify(sum));
await pressAt('#block-panel .sp-tab'); add('A press away leaves it', mdVal() === '[a](/x)' && !linkOpen(), JSON.stringify(mdVal()));
caret(2); await pressAt(mdBtn('Link')); await pressAt('#link-popover [data-md-link="remove"]');
add('Remove Link', mdVal() === line('remove link', MD7) && !linkOpen(), JSON.stringify(mdVal()));
await setMd('see [a](/x) now'); caret(5); await pressAt(mdBtn('Link')); await pressAt('#link-popover [data-md-link="remove"]');
add('Remove Link mid line', mdVal() === line('remove link mid line', MD7), JSON.stringify(mdVal()));
await setMd('[a](/x)'); caret(2); await pressAt(mdBtn('Link')); await pressAt('#link-popover [data-md-link="edit"]');
add('Edit shows the field with the link', evalJs(S, `(() => JSON.stringify(document.querySelector('#link-popover .lk-input')?.value))()`) === '/x', 'no field');
await key('Meta+a'); await key('/'); await key('y'); await key('Enter');
add('Edit writes the new address', mdVal() === line('edit link written', MD7), JSON.stringify(mdVal()));
await onCaret('word', 2, ['/', 'z'], line('caret mid word, typed', MD7), 'A caret mid word');
await setMd('word'); selAll(); await pressAt(mdBtn('Link')); await pressAt(page('/services')); await key('Escape'); await pause(200);
const esc = evalJs(S, `(() => JSON.stringify({ text: fe.model.sections[1].blocks.find((x) => x.id === '${m}').text, panel: document.getElementById('block-panel').hidden, bar: document.getElementById('block-toolbar').hidden, pop: document.getElementById('link-popover').hidden }))()`);
add('Escape drops it and lets the block go', esc.text === 'word' && esc.panel && esc.pop, JSON.stringify(esc));

}
// Undo: a press is one step, and typing before it another (CAP-T10MD7.json).
const mu = await freshMd();
const pressBar = (l) => pressAt(`[aria-label="${l}"]:not(#block-panel *)`);
await setMd('**one\ntwo**'); await pressAt('#block-panel .sp-tab');
await setMd('one'); await pressAt('#block-panel .sp-tab');
await pressBar('Undo'); await pause(250);
add('Undo after typing', mdVal() === line('undo after typing', MD7) && htmlNorm(mdBlock(mu)) === htmlNorm(MD7.reads['undo after typing'].htmlOf), `${mdVal()} ${mdBlock(mu)}`);
await pressBar('Redo'); await pause(250);
add('Redo after typing', mdVal() === line('redo after typing', MD7), JSON.stringify(mdVal()));
await setMd('two'); selAll(); await pressAt(mdBtn('Bold')); await pressBar('Undo'); await pause(250);
add('Undo after Bold', mdVal() === line('undo after bold', MD7), JSON.stringify(mdVal()));
await pressBar('Undo'); await pause(250);
add('Undo takes the typing next', mdVal() === line('undo twice', MD7), JSON.stringify(mdVal()));

// Cmd+] and Cmd+[ indent and outdent the selected lines (code-keys.js, ours): one step of the page's undo after the pause.
{
  const ci = fresh('code', `html: '',`);
  await setText(CODE_FIELD, 'a\nb'); await pause(600);
  const selCode = () => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.focus(); f.select(); return 'true'; })()`);
  const codeNow = () => evalJs(S, `(() => JSON.stringify({ value: document.querySelector('#block-panel ${CODE_FIELD}').value, html: fe.model.sections[1].blocks.find((x) => x.id === '${ci}').html, sel: [document.querySelector('#block-panel ${CODE_FIELD}').selectionStart, document.querySelector('#block-panel ${CODE_FIELD}').selectionEnd] }))()`);
  selCode(); await key('Meta+]');
  const ind = codeNow();
  add('Cmd+] indents the selected lines', ind.value === '  a\n  b' && ind.html === '  a\n  b' && ind.sel.join() === '2,7', JSON.stringify(ind));
  await key('Meta+[');
  const outd = codeNow();
  add('Cmd+[ outdents them', outd.value === 'a\nb' && outd.html === 'a\nb' && outd.sel.join() === '0,3', JSON.stringify(outd));
  await key('Meta+]'); await pause(600);
  const back = evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify({ html: fe.model.sections[1].blocks.find((x) => x.id === '${ci}').html, value: document.querySelector('#block-panel ${CODE_FIELD}')?.value }); })()`);
  add('One undo takes the indent back', back.html === 'a\nb' && (back.value ?? 'a\nb') === 'a\nb', JSON.stringify(back));
  await freshMd(); await setMd('a\nb'); selAll(); await key('Meta+]');
  add('Cmd+] in a Markdown block', mdVal() === '  a\n  b', JSON.stringify(mdVal()));
}
// Cmd+/ comments the selected lines in the mode's comment, and a second takes it off (code-keys.js, ours).
{
  const cc = fresh('code', `html: '',`);
  await setText(CODE_FIELD, 'a\nb'); await pause(600);
  const codeNow = () => evalJs(S, `(() => JSON.stringify({ value: document.querySelector('#block-panel ${CODE_FIELD}').value, html: fe.model.sections[1].blocks.find((x) => x.id === '${cc}').html }))()`);
  evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.focus(); f.select(); return 'true'; })()`); await key('Meta+/');
  const on = codeNow();
  add('Cmd+/ comments the selected lines in HTML', on.value === '<!-- a -->\n<!-- b -->' && on.html === '<!-- a -->\n<!-- b -->', JSON.stringify(on));
  await key('Meta+/');
  const off = codeNow();
  add('A second Cmd+/ takes the comment off', off.value === 'a\nb' && off.html === 'a\nb', JSON.stringify(off));
  const js = toggleComment('x', 0, 1, 'javascript');
  add('toggleComment gives // in JavaScript', js.value === '// x', JSON.stringify(js));
}
// Ours: Embed data is the Code block's HTML editor, colours, folds, its keys and Expand; typing is one undo step per pause.
{
  const em = fresh('embed', '');
  evalJs(S, `(() => { ${toEmbedData} return 'true'; })()`); await pause(200);
  const EMBED_FIELD = 'textarea[data-content="embedHtml"]';
  await setText(EMBED_FIELD, '<div><p>x</p></div>'); await pause(600);
  const tag = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#block-panel .bp-code-hl .c-tag')].map((x) => x.textContent)))()`);
  add('Embed data colours the tags', tag[0] === 'div', JSON.stringify(tag));
  evalJs(S, `(() => { const f = document.querySelector('#block-panel ${EMBED_FIELD}'); f.focus(); f.setSelectionRange(3, 3); return 'true'; })()`); await key('Meta+/');
  const onIt = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === '${em}').html))()`);
  add('Cmd+/ comments Embed data', onIt === '<!-- <div><p>x</p></div> -->', JSON.stringify(onIt));
  await pause(600);
  const view = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); document.querySelector('#block-panel [data-code-expand]').click(); await sleep(150); const M = document.getElementById('code-modal'); const got = { open: !M.hidden, title: M.querySelector('.code-modal-head span')?.textContent, value: M.querySelector('textarea[data-content="embedHtml"]')?.value }; M.querySelector('.code-modal-close').click(); await sleep(250); return JSON.stringify(got); })()`);
  add('Expand opens Embed data in the view', view.open && view.title === 'Embed data' && view.value === '<!-- <div><p>x</p></div> -->', JSON.stringify(view));
  const undoneEm = evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === '${em}').html); })()`);
  add('One undo takes the comment back', undoneEm === '<div><p>x</p></div>', JSON.stringify(undoneEm));
  await openPanel(em, true);
  await setText(EMBED_FIELD, '<div>\n<p>x</p>\n</div>'); await pause(200);
  const fold = evalJs(S, `(() => JSON.stringify(!!document.querySelector('#block-panel .bp-code-n:first-child [data-fold]')))()`);
  add('Embed data folds a tag over lines', fold === true, fold);
  blur(); await pause(250);
}
// Alt+ArrowUp and Alt+ArrowDown move the caret's line one place (code-keys.js, ours); one undo takes it back.
{
  const cm = fresh('code', `html: '',`);
  await setText(CODE_FIELD, 'a\nb\nc'); await pause(600);
  const onB = () => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.focus(); f.setSelectionRange(2, 2); return 'true'; })()`);
  const codeNow = () => evalJs(S, `(() => JSON.stringify({ value: document.querySelector('#block-panel ${CODE_FIELD}').value, html: fe.model.sections[1].blocks.find((x) => x.id === '${cm}').html, sel: [document.querySelector('#block-panel ${CODE_FIELD}').selectionStart, document.querySelector('#block-panel ${CODE_FIELD}').selectionEnd] }))()`);
  onB(); await key('Alt+ArrowUp');
  const up = codeNow();
  add('Alt+ArrowUp moves the line up', up.value === 'b\na\nc' && up.html === 'b\na\nc' && up.sel.join() === '0,0', JSON.stringify(up));
  await key('Alt+ArrowUp');
  const top = codeNow();
  add('At the first line it stays', top.value === 'b\na\nc' && top.sel.join() === '0,0', JSON.stringify(top));
  await pause(600);
  const back = evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify({ html: fe.model.sections[1].blocks.find((x) => x.id === '${cm}').html, value: document.querySelector('#block-panel ${CODE_FIELD}')?.value }); })()`);
  add('One undo takes the move back', back.html === 'a\nb\nc' && (back.value ?? 'a\nb\nc') === 'a\nb\nc', JSON.stringify(back));
}
// Cmd+Shift+D copies the lines the selection touches below them, Cmd+Shift+K deletes them (code-keys.js, ours).
{
  const d1 = duplicateLines('a\nb\nc', 2, 3);
  add('duplicateLines copies the line below, the selection on the copy', d1.value === 'a\nb\nb\nc' && d1.start === 4 && d1.end === 5, JSON.stringify(d1));
  const d2 = duplicateLines('a\nb', 0, 3);
  add('duplicateLines copies every touched line', d2.value === 'a\nb\na\nb', JSON.stringify(d2));
  const k1 = deleteLines('ab\ncd\nef', 4, 4);
  add('deleteLines takes the line, the caret at its column below', k1.value === 'ab\nef' && k1.start === 4 && k1.end === 4, JSON.stringify(k1));
  const k2 = deleteLines('x', 0, 0);
  add('deleteLines on the only line leaves nothing', k2.value === '' && k2.start === 0, JSON.stringify(k2));
  const cd = fresh('code', `html: '',`);
  await setText(CODE_FIELD, 'a\nb\nc'); await pause(600);
  evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.focus(); f.setSelectionRange(2, 2); return 'true'; })()`);
  await key('Meta+Shift+D'); await pause(300);
  const dup = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === '${cd}').html))()`);
  add('Cmd+Shift+D on the second line leaves it twice in the code', dup === 'a\nb\nb\nc', JSON.stringify(dup));
  await key('Meta+Shift+K'); await pause(300);
  const del = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === '${cd}').html))()`);
  add('Cmd+Shift+K deletes the caret\'s line', del === 'a\nb\nc', JSON.stringify(del));
}
// Shift+Alt+F lays the code out again for its Mode (code-format.js, ours); one undo takes it back.
{
  const cases = [
    ['HTML nests one element per line', formatCode('<ul><li>a</li><li>b</li></ul>', 'html'), '<ul>\n  <li>a</li>\n  <li>b</li>\n</ul>'],
    ['HTML keeps inline tags on their line', formatCode('<div><p>Hi <b>you</b></p><pre> x\n  y</pre></div>', 'html'), '<div>\n  <p>Hi <b>you</b></p>\n  <pre> x\n  y</pre>\n</div>'],
    ['HTML style is laid out as CSS', formatCode('<style>a{x:1}</style>', 'html'), '<style>\n  a {\n    x: 1;\n  }\n</style>'],
    ['CSS: a declaration a line, a blank between rules', formatCode('a{color:red;margin:0}b{x:1}', 'css'), 'a {\n  color: red;\n  margin: 0;\n}\n\nb {\n  x: 1;\n}'],
    ['CSS: a string holding { is not split', formatCode('a{content:"{;"}', 'css'), 'a {\n  content: "{;";\n}'],
    ['JavaScript re-indents by brackets', formatCode('if (a) {\nb();\n}', 'javascript'), 'if (a) {\n  b();\n}'],
    ['JavaScript: a string holding { is not split', formatCode("a = '{';\nb();", 'javascript'), "a = '{';\nb();"],
    ['JavaScript: a comment holding { opens nothing', formatCode('// {\nb();', 'javascript'), '// {\nb();'],
    ['Markdown is left alone', formatCode('<ul><li>a</li></ul>', 'markdown'), '<ul><li>a</li></ul>'],
  ];
  for (const [name, got, want] of cases) add(`Format: ${name}`, got === want, JSON.stringify(got));
  const part = formatRange('x {\ny;\n}\nf() {\nz();\n}', 9, 21, 'javascript');
  add('Format: a selection tidies only its lines', part.value === 'x {\ny;\n}\nf() {\n  z();\n}' && part.start === 9 && part.end === part.value.length, JSON.stringify(part));
  const cf = fresh('code', `html: '',`);
  await setText(CODE_FIELD, '<ul><li>a</li><li>b</li></ul>'); await pause(600);
  evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.focus(); f.setSelectionRange(0, 0); return 'true'; })()`);
  await key('Shift+Alt+F'); await pause(300);
  const tidy = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === '${cf}').html))()`);
  add('Shift+Alt+F tidies the HTML in the panel', tidy === '<ul>\n  <li>a</li>\n  <li>b</li>\n</ul>', JSON.stringify(tidy));
  await pause(600);
  const back = evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === '${cf}').html); })()`);
  add('One undo takes the tidying back', back === '<ul><li>a</li><li>b</li></ul>', JSON.stringify(back));
}
// Enter keeps the line's indent, two spaces more after an opening bracket or tag (code-keys.js, ours).
{
  const r1 = codeEnter('a {', 3, 3, 'css');
  add('Enter after { steps in', r1.value === 'a {\n  ' && r1.start === 6, JSON.stringify(r1));
  const r2 = codeEnter('  f() {}', 7, 7, 'javascript');
  add('Enter between {} opens the pair', r2.value === '  f() {\n    \n  }' && r2.start === 12 && r2.end === 12, JSON.stringify(r2));
  const r3 = codeEnter('<ul>', 4, 4, 'html');
  add('Enter after an open tag steps in', r3.value === '<ul>\n  ', JSON.stringify(r3));
  const r4 = codeEnter('<br>', 4, 4, 'html');
  add('Enter after a void tag does not', r4.value === '<br>\n', JSON.stringify(r4));
  const ce = fresh('code', `html: '',`);
  await setText(CODE_FIELD, '    x'); await pause(600);
  evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.focus(); f.setSelectionRange(5, 5); return 'true'; })()`);
  await key('Enter'); await pause(300);
  const got = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === '${ce}').html))()`);
  add('Enter keeps the indent in the panel', got === '    x\n    ', JSON.stringify(got));
}

// A bracket or quote adds its partner, > on an HTML open tag its closing tag; Backspace takes an empty pair (code-pairs.js, ours).
{
  const same = (r, value, start, end = start) => !!r && r.value === value && r.start === start && r.end === end;
  const cases = [
    ['( adds )', codePair('', 0, 0, '(', 'javascript'), '()', 1],
    ['" wraps a selection', codePair('abc', 0, 3, '"', 'css'), '"abc"', 1, 4],
    [') steps over its twin', codePair('()', 1, 1, ')', 'javascript'), '()', 2],
    ['> adds the closing tag', codePair('<div class="a"', 14, 14, '>', 'html'), '<div class="a"></div>', 15],
    ['> on a void tag adds none', codePair('<img src="x"', 12, 12, '>', 'html'), '<img src="x">', 13],
    ['Backspace takes an empty pair', codeUnpair('a()', 2, 2, 'javascript'), 'a', 1],
  ];
  for (const [name, r, ...want] of cases) add(`Pairs: ${name}`, same(r, ...want), JSON.stringify(r));
  add("Pairs: a quote after a letter adds none", codePair('don', 3, 3, "'", 'javascript') === null);
  add('Pairs: none in Markdown', [codePair('', 0, 0, '(', 'markdown'), codePair('a', 0, 1, '"', 'markdown'), codePair('<p', 2, 2, '>', 'markdown'), codeUnpair('()', 1, 1, 'markdown')].every((r) => r === null));
}
if (FULL || FONTS) { // a double-click, and the Code Editor view by real keys
// Double-click, and the Code Editor view (CAP-T10MD3.json). A Markdown block of its own: the Code block rows above load a fresh page.
const mv = await freshMd();
evalJs(S, `(async () => { fe.select(null); await new Promise((r) => setTimeout(r, 200)); const d = document.getElementById('site-frame').contentDocument; d.querySelector('.fe-block[data-block-id="${mv}"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`); await pause(350);
add('A double-click opens the panel', evalJs(S, `(() => JSON.stringify(!document.getElementById('block-panel').hidden && !!document.querySelector('#block-panel ${MD_FIELD}')))()`) === true);
await setMd('word');
await pressAt('#block-panel .bp-code-expand'); // straight from typing, so the press mustn't lose its button
const view = { close: mdBox('.code-modal-close'), bar: mdBox('#code-modal .bp-md-bar [aria-label="Heading"]'), ed: mdBox('#code-modal .bp-code'), text: mdVal('#code-modal') };
const vr = MD3.reads['md view'].panelEls.find((p) => p.box[0] > 410).box;
add('The view: the same text', view.text === 'word', view.text);
add('The view: Close in its place', Math.abs(view.close[0] - 383) <= 1 && Math.abs(view.close[1] - 179) <= 2, view.close);
add('The view: the toolbar in its place', Math.abs(view.bar[1] - 260.5) <= 1.5, view.bar);
add('The view: the editor in its place', Math.abs(view.ed[0] + 31.4 - vr[0]) <= 1.5 && Math.abs(view.ed[1] - vr[1]) <= 1.5 && Math.abs(view.ed[3] - vr[3]) <= 1, `${view.ed} want ${vr}`);
evalJs(S, `(() => { const f = document.querySelector('#code-modal ${MD_FIELD}'); f.focus(); f.select(); return 'true'; })()`);
await pressAt('#code-modal .bp-md-bar [aria-label="Bold"]');
add('The view: Bold writes there', mdVal('#code-modal') === '**word**', mdVal('#code-modal'));
add('The view: the block waits', norm(mdBlock(mv)) === '<p>word</p>', mdBlock(mv));
evalJs(S, `(() => { const f = document.querySelector('#code-modal ${MD_FIELD}'); f.focus(); f.setSelectionRange(0, 8); return 'true'; })()`);
await pressAt('#code-modal .bp-md-bar [aria-label="Link"]');
const viewPill = mdBox('#link-popover .lk-pill'), wantPill = MD8.reads['view link'].controls.find((c) => c.label === 'URL').box;
fontRow('The view: Link in its place', Math.abs(viewPill[1] - wantPill[1]) <= 1.5, Math.abs(viewPill[0] - wantPill[0]) <= 1.5, Math.abs(viewPill[0] - headDx - wantPill[0]) <= 1.5 && Math.abs(headDx) <= FONT_ROOM, `x by Heading's ${headDx.toFixed(2)} px only) ${viewPill} want ${wantPill}`);
await pressAt(page('/about')); await key('Enter');
add('The view: Link writes there', mdVal('#code-modal') === '[**word**](/about)', mdVal('#code-modal'));
await pressAt('.code-modal-close'); await pause(200);
add('Close writes the block', mdVal() === '[**word**](/about)' && mdBlock(mv).includes('<strong>word</strong>'), mdBlock(mv));
await pressBar('Undo'); await pause(250);
add('One undo takes the view back', mdVal() === 'word', JSON.stringify(mdVal()));
await setMd('word'); selAll(); await pressAt(mdBtn('Link'));
add('An empty link field has no clear button', mdBox('#link-popover .lk-clear')?.[2] === 0, mdBox('#link-popover .lk-clear'));
await pressAt(page('/about'));
add('A filled one has', mdBox('#link-popover .lk-clear')?.[2] > 0, mdBox('#link-popover .lk-clear'));
await key('Escape'); await pause(150);

}
// Preview in the Markdown view (ours, not read on the oracle): the switch splits the view, the right half holds the
// page's reading of the text as it is typed, and off gives the one column back. Real presses.
{
  const pid = await freshMd(); await setMd('');
  await pressAt('#block-panel .bp-code-expand'); await pause(200);
  const wide = mdBox('#code-modal .bp-code')[2];
  await pressAt('#code-modal input[data-md-preview]'); await pause(150);
  evalJs(S, `(() => { const f = document.querySelector('#code-modal ${MD_FIELD}'); f.focus(); f.select(); document.execCommand('insertText', false, '# Hi'); return 'true'; })()`); await pause(200);
  const on = evalJs(S, `(() => { const p = document.querySelector('#code-modal .code-modal-preview'), h = p && [...p.children]; return JSON.stringify({ tags: h ? h.map((e) => e.tagName) : null, text: h?.[0]?.textContent ?? null, ed: document.querySelector('#code-modal .bp-code').getBoundingClientRect().width, pv: p ? p.getBoundingClientRect().width : 0 }); })()`);
  add('Preview: typing shows the page\'s h1 beside the source', on.tags?.join() === 'H1' && on.text === 'Hi' && on.ed < wide * 0.6 && on.pv > 0, JSON.stringify([on, wide]));
  await pressAt('#code-modal input[data-md-preview]'); await pause(150);
  const off = evalJs(S, `(() => JSON.stringify({ pane: !!document.querySelector('#code-modal .code-modal-preview'), ed: document.querySelector('#code-modal .bp-code').getBoundingClientRect().width }))()`);
  add('Preview off removes the half', !off.pane && Math.abs(off.ed - wide) <= 1, JSON.stringify([off, wide]));
  await pressAt('.code-modal-close'); await pause(250);
  const kept = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((b) => b.id === ${JSON.stringify(pid)})))()`);
  add('Preview is not stored on the block', kept?.text === '# Hi' && !JSON.stringify(kept).includes('review'), JSON.stringify(kept));
}
// A link pressed in the Preview leaves the editor where it is: a web address opens in a new tab, nothing else goes anywhere.
{
  await freshMd(); await setMd('[x](https://example.com) [y](/about)');
  await pressAt('#block-panel .bp-code-expand'); await pause(200);
  await pressAt('#code-modal input[data-md-preview]'); await pause(150);
  const at = evalJs(S, 'location.href');
  const links = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#code-modal .code-modal-preview a')].map((a) => [a.getAttribute('href'), a.target, a.rel])))()`);
  add('Preview: a web link opens in a new tab', JSON.stringify(links?.[0]) === JSON.stringify(['https://example.com', '_blank', 'noopener noreferrer']) && links?.[1]?.[1] === '', JSON.stringify(links));
  // The web link is not pressed: the tab it opens would take the CDP session's later reads (scripts/lib/cdp-run.mjs reads
  // the first page); its target and rel above are what keep the editor. A site link is pressed for real.
  await pressAt('#code-modal .code-modal-preview a[href="/about"]'); await pause(250);
  const stay = evalJs(S, `(() => JSON.stringify({ href: location.href, open: !!document.querySelector('#code-modal .code-modal-preview') }))()`);
  add('Preview: pressing its links keeps the editor and the view', stay?.href === at && stay?.open, JSON.stringify([stay, at]));
  await pressAt('.code-modal-close'); await pause(250);
}
// The Preview follows the source: scroll the source so '## 40' is its top line, and the Preview's '40' heading comes to its top.
{
  await freshMd(); await setMd(Array.from({ length: 60 }, (_, i) => `## ${i + 1}\n\nParagraph ${i + 1} holds a few words so the text runs well past the view.`).join('\n\n'));
  await pressAt('#block-panel .bp-code-expand'); await pause(200);
  await pressAt('#code-modal input[data-md-preview]'); await pause(150);
  evalJs(S, `(() => { const f = document.querySelector('#code-modal ${MD_FIELD}'), n = f.value.split('\\n').indexOf('## 40'), row = f.closest('.bp-code').querySelectorAll('.bp-code-hl > .bp-code-l')[n]; f.scrollTop = row.offsetTop - parseFloat(getComputedStyle(f).paddingTop); return 'true'; })()`); await pause(200);
  const sync = evalJs(S, `(() => { const p = document.querySelector('#code-modal .code-modal-preview'), h = p && [...p.querySelectorAll('h2')].find((e) => e.textContent === '40'); return JSON.stringify({ gap: h ? h.getBoundingClientRect().top - p.getBoundingClientRect().top : null, src: document.querySelector('#code-modal ${MD_FIELD}').scrollTop }); })()`);
  add('Preview: scrolling the source brings the same block to the Preview\'s top', sync?.gap != null && sync.gap >= -2 && sync.gap <= 30 && sync.src > 0, JSON.stringify(sync));
  await pressAt('.code-modal-close'); await pause(250);
}
// A press on a block in the Preview puts the source's caret at the start of the line that drew it, the focus on the
// source, and opens a fold over that line (ours, not read on the oracle).
{
  await freshMd(); await setMd('# One\n\nPara a\nstill a\n\n- x\n- y');
  await pressAt('#block-panel .bp-code-expand'); await pause(200);
  await pressAt('#code-modal input[data-md-preview]'); await pause(150);
  const at = () => evalJs(S, `(async () => { const { realOf, foldsOf } = await import('/src/code-fold.js'); const f = document.querySelector('#code-modal ${MD_FIELD}'); return JSON.stringify({ x: realOf(f, f.selectionStart), one: f.selectionStart === f.selectionEnd, focus: document.activeElement === f, folds: foldsOf(f)?.tops.length ?? 0 }); })()`);
  await pressAt('#code-modal .code-modal-preview li:nth-child(2)'); await pause(150);
  const item = at();
  add('Preview: pressing the second list item puts the caret at the start of line 7, in the source', item?.x === 27 && item.one && item.focus, JSON.stringify(item));
  await pressAt('#code-modal .code-modal-preview p'); await pause(150);
  const para = at();
  add('Preview: pressing the paragraph puts the caret at the start of line 3', para?.x === 7 && para.one && para.focus, JSON.stringify(para));
  evalJs(S, `(async () => { const { toggleFold } = await import('/src/code-fold.js'); const f = document.querySelector('#code-modal ${MD_FIELD}'); f.focus(); f.setSelectionRange(0, 0); toggleFold(f, 6, 21); f.dispatchEvent(new Event('input', { bubbles: true })); return 'true'; })()`); await pause(150);
  const folded = at().folds;
  await pressAt('#code-modal .code-modal-preview p'); await pause(150);
  const open = at();
  add('Preview: pressing a block under a fold opens it', folded === 1 && open?.folds === 0 && open.x === 7 && open.focus, JSON.stringify({ folded, open }));
  await pressAt('.code-modal-close'); await pause(250);
}
// md outline: the Outline in the Markdown view lists the headings, none from inside a fence, each at its level; a press on
// one puts the caret at the start of its line and leaves the text as it was (ours, not read on the oracle).
{
  const OUT = '# One\ntext\n## Two\n```\n# not\n```\nThree\n-----';
  await freshMd(); await setMd(OUT);
  await pressAt('#block-panel .bp-code-expand'); await pause(200);
  await pressAt('#code-modal [data-md-outline]'); await pause(150);
  const rows = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#code-modal .md-outline [data-md-outline-line]')].map((r) => [r.textContent, Number(r.dataset.level)])))()`);
  add('md outline: 3 rows One, Two, Three at levels 1, 2, 2', JSON.stringify(rows) === JSON.stringify([['One', 1], ['Two', 2], ['Three', 2]]), JSON.stringify(rows));
  await pressAt('#code-modal .md-outline [data-md-outline-line]:nth-child(3)'); await pause(150);
  const went = evalJs(S, `(() => JSON.stringify({ at: document.querySelector('#code-modal .code-status-at')?.textContent, text: document.querySelector('#code-modal ${MD_FIELD}').value, shut: !!document.querySelector('#code-modal .md-outline')?.hidden, focus: document.activeElement === document.querySelector('#code-modal ${MD_FIELD}') }))()`);
  add('md outline: pressing Three puts the caret at Ln 7, Col 1, the text unchanged', went?.at === 'Ln 7, Col 1' && went.text === OUT && went.shut && went.focus, JSON.stringify(went));
  await pressAt('.code-modal-close'); await pause(250);
}
// The editors' look, against CAP-T10LOOK: every coloured span of the same text, the number column, the band, the selection.
const LOOK = read('CAP-T10LOOK'), LOOK_TEXT = '# h1\n## h2\nplain **bold** *ital* `code` [a](/x) ~~del~~\n* item\n1. item\n> quote\n---\n```js\nfence\n```\n<b>html</b>\n![i](/y)\n[r]: /z';
// A CSS hex colour's underline in its own colour (.c-col) is ours, from the colour swatch (525d7276); its colour, weight and style are still the oracle's.
const lookIn = (root = '#block-panel') => evalJs(S, `(() => {
  const B = document.querySelector('${root} .bp-code.is-look'), R = B.getBoundingClientRect(), f = B.querySelector('textarea');
  const rel = (e) => { const q = e.getBoundingClientRect(); return [q.left - R.left, q.top - R.top, q.width, q.height]; };
  const hl = B.querySelector('.bp-code-hl'), on = B.querySelector('.bp-code-n.is-on');
  return JSON.stringify({
    box: [R.width, R.height], bg: getComputedStyle(B).backgroundColor, value: f.value, scrollH: f.scrollHeight, hlH: hl.offsetHeight, wrap: getComputedStyle(hl).whiteSpace,
    under: [...hl.children].map((l) => l.textContent).join('\\n'),
    spans: [...hl.querySelectorAll('span')].map((e) => { const c = getComputedStyle(e); return [e.textContent, c.color, c.fontWeight, c.fontStyle, e.matches('.c-col') && c.textDecorationLine === 'underline' ? 'none' : c.textDecorationLine, e.getBoundingClientRect().left - R.left]; }),
    gutter: rel(B.querySelector('.bp-code-lines')), gutterColor: getComputedStyle(B.querySelector('.bp-code-lines')).color, rows: [...B.querySelectorAll('.bp-code-n')].map((e) => [e.textContent, ...rel(e)]),
    on: on && rel(on), onBg: on && getComputedStyle(on).backgroundColor, band: rel(B.querySelector('.bp-code-band')), bandBg: getComputedStyle(B.querySelector('.bp-code-band')).backgroundColor,
    sels: [...B.querySelectorAll('.bp-code-sel div')].map((e) => [...rel(e), getComputedStyle(e).backgroundColor]), placeholder: getComputedStyle(f, '::placeholder').color,
    hlMove: hl.style.transform, line3: hl.children[2] ? rel(hl.children[2]) : null, row3: B.querySelectorAll('.bp-code-n')[2] ? rel(B.querySelectorAll('.bp-code-n')[2]) : null,
  });
})()`);
const nearBox = (a, b, by = 0.6) => a.length === b.length && a.every((n, i) => Math.abs(n - b[i]) <= by);
const lookRead = (name, cls) => LOOK.reads[name].panelCss.filter((e) => e.cls.split(' ').includes(cls));
const lk0 = await freshMd();
const emptyLook = lookIn();
const edEl = lookRead('empty', 'cm-editor')[0];
add('Editor box and colour', nearBox(emptyLook.box, edEl.box.slice(2)) && emptyLook.bg === edEl.bg, JSON.stringify([emptyLook.box, emptyLook.bg]));
add('One digit: the numbers\' width', Math.abs(emptyLook.gutter[2] - lookRead('empty', 'cm-gutters')[0].box[2]) < 0.1, emptyLook.gutter[2]);
add('Number colour', emptyLook.gutterColor === lookRead('empty', 'cm-gutters')[0].color, emptyLook.gutterColor);
// The oracle's #888 is 3.17:1 on the field's #f2f2f2; ours is --muted, 4.5:1 or more (WCAG 1.4.3, an intended difference).
const phOracle = lookRead('empty', 'cm-placeholder')[0].color;
add('Placeholder colour', placeholderOk(emptyLook.placeholder, phOracle, emptyLook.bg), `${emptyLook.placeholder} on ${emptyLook.bg}: ${placeholderRatio(emptyLook.placeholder, emptyLook.bg)}:1 (oracle ${phOracle}, ${placeholderRatio(phOracle, emptyLook.bg)}:1)`);
add('The empty field has its band', emptyLook.band[3] === 22 && emptyLook.rows.length === 1, JSON.stringify(emptyLook.band));
await setMd(LOOK_TEXT); await pause(150);
// Runs of one look, leaving plain letters out: the oracle has an element per word, ours a span per run.
const PLAIN = 'rgb(14, 14, 14),400,normal,none';
const runsOf = (rows) => { const out = []; for (const [text, ...look] of rows) { const st = look.slice(0, 4).join(); if (st === PLAIN) continue; const l = out.at(-1); if (l && l.st === st) l.text += text; else out.push({ text, st, x: look[4] }); } return out; };
const oRows = (els, left = 0) => els.filter((e) => !e.cls.startsWith('cm-')).map((o) => [o.text, o.color, o.weight, o.style, o.deco, o.box[0] - left]);
const marks = lookIn(), oSpans = runsOf(oRows(LOOK.reads.marks.panelCss, edEl.box[0])), mineR = runsOf(marks.spans);
add('Marks: as many runs', mineR.length === oSpans.length, `${mineR.length} of ${oSpans.length}`);
oSpans.forEach((o, n) => {
  const m = mineR[n];
  add(`Mark ${n + 1}: ${o.text}`, !!m && m.text === o.text && m.st === o.st && Math.abs(m.x - o.x) <= 0.6, m && `${JSON.stringify(m)} wants ${JSON.stringify(o)}`);
});
add('Two digits: the numbers\' width', Math.abs(marks.gutter[2] - lookRead('marks', 'cm-gutters')[0].box[2]) < 0.1, marks.gutter[2]);
add('Under the colours, the same text', marks.under === LOOK_TEXT && marks.value === LOOK_TEXT, JSON.stringify(marks.under));
const oLast = lookRead('selected', 'cm-activeLineGutter'), oLine = lookRead('selected', 'cm-activeLine')[0];
add('The band is on the caret\'s line', nearBox(marks.band, [oLine.box[0] - edEl.box[0], oLine.box[1] - edEl.box[1], oLine.box[2], oLine.box[3]]), JSON.stringify(marks.band));
add('Its number is lit the same', nearBox(marks.on, [0, oLast[0].box[1] - edEl.box[1], oLast[0].box[2] + oLast[1].box[2], 22]), JSON.stringify(marks.on));
add('Band colour', marks.bandBg === oLine.bg && marks.onBg === oLast[0].bg, `${marks.bandBg} ${marks.onBg}`);
selAll(); await pause(120);
const allSel = lookIn(), oSel = lookRead('selected', 'cm-selectionBackground');
add('The selection: as many pieces', allSel.sels.length === oSel.length, JSON.stringify(allSel.sels));
oSel.forEach((o, n) => add(`The selection: piece ${n + 1}`, !!allSel.sels[n] && nearBox(allSel.sels[n].slice(0, 4), [o.box[0] - edEl.box[0], o.box[1] - edEl.box[1], o.box[2], o.box[3]]) && allSel.sels[n][4] === o.bg, JSON.stringify(allSel.sels[n])));
caret(0); await pause(120);
add('A caret draws none', lookIn().sels.length === 0, JSON.stringify(lookIn().sels));
await pressBar('Undo'); await pause(250);
const afterUndo = lookIn();
add('Undo redraws the colours', afterUndo.under === afterUndo.value, JSON.stringify(afterUndo.under));
await setMd('word'); selAll(); await pressAt(mdBtn('Bold'));
const afterBold = lookIn();
add('A bar press redraws them', afterBold.value === '**word**' && afterBold.under === '**word**' && runsOf(afterBold.spans).map((q) => q.text).join() === '**,word,**', JSON.stringify(afterBold.spans));
await setMd('a < b & c > d'); await pause(100);
add('Marks in the text stay text', lookIn().under === 'a < b & c > d', lookIn().under);

const LONG = 'a long line of words that runs on for much longer than the width of this editor panel can hold on one line so that it has to wrap\nnext';
await setMd(LONG); caret(3); await pause(150);
const wr = lookIn(), oWrap = LOOK.reads.wrapped.panelCss, oN1 = oWrap.find((e) => e.text === '1'), oN2 = oWrap.find((e) => e.text === '2');
add('A wrapped line: one number that tall', wr.rows.length === 2 && wr.rows[0][4] === oN1.box[3] && wr.rows[1][4] === oN2.box[3], JSON.stringify(wr.rows));
add('Its top', Math.abs(wr.rows[0][2] - (oN1.box[1] - edEl.box[1])) <= 0.6, wr.rows[0][2]);
add('The band covers the whole line', wr.band[3] === oN1.box[3], JSON.stringify(wr.band));
add('Field and colours wrap alike', wr.scrollH === Math.max(344, wr.hlH), `${wr.scrollH} ${wr.hlH}`);
await setMd(`${'word '.repeat(60)}\n${'x'.repeat(200)}\n  two  spaces  `); await pause(150);
const wrHard = lookIn();
add('And on long words and spaces', wrHard.scrollH === Math.max(344, wrHard.hlH) && wrHard.hlH > 44, `${wrHard.scrollH} ${wrHard.hlH}`);
await setMd(LONG); caret(3); await pause(150);
caret(LONG.length); await pause(150);
const wr2 = lookIn(), oLn2 = lookRead('caret on the second', 'cm-activeLine')[0];
add('The band follows the caret', nearBox(wr2.band, [oLn2.box[0] - edEl.box[0], oLn2.box[1] - edEl.box[1], oLn2.box[2], oLn2.box[3]]), JSON.stringify(wr2.band));
evalJs(S, `(() => { document.querySelector('#block-panel ${MD_FIELD}').blur(); return 'true'; })()`); await pause(120);
add('It stays when focus leaves', lookIn().on?.[3] === 22, JSON.stringify(lookIn().on));

await setMd(Array.from({ length: 30 }, (_, n) => n + 1).join('\n')); await pause(150);
const many = lookIn(), oCont = lookRead('focus away', 'cm-content')[0];
add('Thirty lines: the numbers\' width', Math.abs(many.gutter[2] - lookRead('many lines', 'cm-gutters')[0].box[2]) < 0.1, many.gutter[2]);
add('Its full height', many.scrollH === oCont.box[3], many.scrollH);
evalJs(S, `(async () => { const f = document.querySelector('#block-panel ${MD_FIELD}'); f.scrollTop = 100; await new Promise((res) => setTimeout(res, 120)); return 'true'; })()`);
const sc = lookIn();
add('Numbers and colours scroll together', Math.abs(sc.line3[1] - sc.row3[1]) <= 0.6, JSON.stringify([sc.line3, sc.row3]));
add('The field scrolled them', Math.abs(sc.line3[1] - (11 + 44 - 100)) <= 0.6, sc.line3[1]);
evalJs(S, `(() => { const f = document.querySelector('#block-panel ${MD_FIELD}'); f.setSelectionRange(0, 0); f.scrollTop = 0; return 'true'; })()`); await pause(120);

// When Link lights (CAP-T10LOOK2's shots).
const linkOn = () => evalJs(S, `(() => JSON.stringify(document.querySelector('${mdBtn('Link')}').classList.contains('is-on')))()`);
const barLabel = () => evalJs(S, `(() => JSON.stringify(document.querySelector('#block-panel .bp-md-heading span').textContent))()`);
for (const [what, text, at, want] of [['two plain lines', 'one\ntwo', 'all', false], ['a selected word', 'word', 'all', false], ['the caret in a link', '[a](/x)', 2, true], ['a selected link', '[a](/x)', 'all', true], ['lines ending in a link', 'one\n[a](/x)', 'all', true], ['a heading', '# h', 'all', false], ['a fence', '```\nfence\n```', 5, false], ['inline code', '`code`', 2, false]]) {
  await setMd(text); if (at === 'all') selAll(); else caret(at); await pause(140);
  add(`Link ${want ? 'lit' : 'dark'}: ${what}`, linkOn() === want, linkOn());
}
await setMd('# h'); selAll(); await pause(140);
add('A selected heading names itself', barLabel() === 'Heading 1', barLabel());
await pressAt(mdBtn('Link')); await pause(120);
add('Link is lit while its form is open', linkOn() === true, linkOn());
await key('Escape'); await pause(150);
await openPanel(lk0);
await setMd('word'); caret(1); await pause(140);
add('And dark when it closes', linkOn() === false, linkOn());

// The view has the same look, and so does a Code block, by its mode.
await setMd('# h'); evalJs(S, `(() => { document.querySelector('#block-panel [data-code-expand]').click(); return 'true'; })()`); await pause(200);
const inModal = lookIn('#code-modal');
add('The view: Markdown has its colours', inModal.spans.length === 2 && inModal.band[3] === 22 && inModal.rows.length === 1, JSON.stringify(inModal.spans));
await pressAt('.code-modal-close'); await pause(200);
await key('Escape'); await pause(200);
const codeId = evalJs(S, `(async () => { const sid = fe.model.sections[1].id; fe.addBlock(sid, 'Code'); await new Promise((res) => setTimeout(res, 300)); return JSON.stringify(fe.model.sections[1].blocks.at(-1).id); })()`);
await openPanel(codeId);
const setCodeMode = async (v) => { evalJs(S, `(() => { document.querySelector('#block-panel select[data-content="codeMode"]').focus(); return 'true'; })()`); await pause(150); add(`The Mode list holds its press: ${v}`, evalJs(S, `(() => JSON.stringify(document.activeElement?.dataset?.content === 'codeMode'))()`) === true, evalJs(S, `(() => JSON.stringify(document.activeElement?.tagName))()`)); evalJs(S, `(() => { const m = document.querySelector('#block-panel select[data-content="codeMode"]'); m.value = '${v}'; m.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(250); };
await setCodeMode('html');
await setText(CODE_FIELD, '<b>x</b>'); await pause(150);
const htmlLook = lookIn();
add('HTML: tag names green, brackets plain', runsOf(htmlLook.spans).map((q) => `${q.text} ${q.st.split(',').slice(0, 3).join()}`).join() === 'bb rgb(0, 136, 85)', JSON.stringify(htmlLook.spans));
await setText(CODE_FIELD, LONG); await pause(150);
add('HTML wraps', lookIn().rows[0][4] === 66 && lookIn().wrap === 'break-spaces', JSON.stringify(lookIn().rows));
await setCodeMode('css'); await pause(100);
const cssLook = lookIn();
add('CSS doesn\'t wrap', cssLook.rows[0][4] === 22 && cssLook.wrap === 'pre', JSON.stringify(cssLook.rows));
add('CSS locks the source switch at once', evalJs(S, `(() => { const r = document.querySelector('#block-panel .bp-code-source'); return JSON.stringify(r.classList.contains('is-locked') && r.querySelector('input').checked); })()`) === true, 'not locked');
evalJs(S, `(() => { document.querySelector('#block-panel [data-code-expand]').click(); ${modeIn('html')} return 'true'; })()`); await pause(250);
add('The view: changing the mode redraws', lookIn('#code-modal').wrap === 'break-spaces' && lookIn('#code-modal').rows.length === 2, JSON.stringify(lookIn('#code-modal').rows));
evalJs(S, `(() => { document.querySelector('#code-modal .code-modal-close').click(); return 'true'; })()`); await pause(200);


// Every colour of every mode, run by run (CAP-T10TOKENS.json, CAP-T10MODES.json, CAP-T10FOLD.json).
const lastSet = (f) => { const m = {}; let t; for (const st of f.steps) { if (st[0] === 'setCode') t = st[1]; if (st[0] === 'read') m[st[1]] = t; } return m; };
const inMode = (els) => els.slice(els.findIndex((e) => e.cls.includes('focus-visible'))).filter((e) => !e.cls.includes('atchingBracket'));
const TOKENS = read('CAP-T10TOKENS'), MODES = read('CAP-T10MODES'), FOLD = read('CAP-T10FOLD');
const sameRuns = (what, cut) => { const mine = runsOf(lookIn().spans), want = runsOf(cut); return (name) => want.forEach((o, n) => { const m = mine[n], last = what && n === want.length - 1; add(`${name} ${n + 1}: ${o.text.slice(0, 20)}`, !!m && m.st === o.st && (last ? m.text.startsWith(o.text) : m.text === o.text), m && `${JSON.stringify(m)} wants ${JSON.stringify(o)}`); }); };
await freshMd();
const tokenSet = lastSet(TOKENS);
for (const k of ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7']) {
  await setMd(tokenSet[k]); caret(0); await pause(120);
  sameRuns(false, oRows(TOKENS.reads[k].panelCss))(`Markdown ${k}`);
}
await key('Escape'); await pause(200);
const codeBlock = evalJs(S, `(async () => { fe.addBlock(fe.model.sections[1].id, 'Code'); await new Promise((res) => setTimeout(res, 300)); return JSON.stringify(fe.model.sections[1].blocks.at(-1).id); })()`);
await openPanel(codeBlock);
const modeSet = lastSet(MODES);
const modeIs = async (v) => { evalJs(S, `(() => { const q = document.querySelector('#block-panel select[data-content="codeMode"]'); q.value = '${v}'; q.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(200); };
for (const [k, v, cut] of [['CSS', 'css'], ['JavaScript', 'javascript', true], ['Plain Text', 'plain'], ['Markdown', 'markdown'], ['HTML', 'html']]) {
  await modeIs(v); await setText(CODE_FIELD, modeSet[k]); await pause(120);
  evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.setSelectionRange(0, 0); f.dispatchEvent(new Event('select')); return 'true'; })()`); await pause(100);
  sameRuns(cut, oRows(inMode(MODES.reads[k].panelCss)))(`Code ${k}`);
}
await setText(CODE_FIELD, lastSet(FOLD)['code html']); await pause(150);
evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.setSelectionRange(0, 0); f.dispatchEvent(new Event('select')); return 'true'; })()`); await pause(100);
sameRuns(false, oRows(FOLD.reads['code html'].panelCss))('Code HTML, all kinds');
// JavaScript past the first read's limit: let, undefined, export default and the rest (CAP-T10SCORE3.json).
const SCORE3 = read('CAP-T10SCORE3'), jsSet = lastSet(SCORE3);
await modeIs('javascript');
for (const k of ['J1', 'J2', 'J3']) {
  const name = Object.keys(jsSet).find((x) => x.startsWith(`${k} `));
  await setText(CODE_FIELD, jsSet[name]); await pause(120);
  evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); f.setSelectionRange(0, 0); f.dispatchEvent(new Event('select')); return 'true'; })()`); await pause(100);
  sameRuns(false, oRows(inMode(SCORE3.reads[name].panelCss)))(`Code JavaScript ${k}`);
}
// A focused editor's corners, none with the focus away (CAP-T10SCORE3.json's shots).
const corners = () => evalJs(S, `(() => { const c = getComputedStyle(document.querySelector('#block-panel .bp-code'), '::after'); return JSON.stringify({ content: c.content, spots: (c.backgroundImage.match(/gradient/g) || []).length, size: c.backgroundSize, at: c.backgroundPosition }); })()`);
evalJs(S, `(() => { document.querySelector('#block-panel ${CODE_FIELD}').focus(); return 'true'; })()`); await pause(80);
{ const c = corners(); add('Focused: a pixel at three corners', c.spots === 3 && /1px 1px/.test(c.size) && c.at.startsWith('0px 0px, 100% 0px, 100% 100%'), JSON.stringify(c)); }
evalJs(S, `(() => { document.activeElement.blur(); return 'true'; })()`); await pause(80);
add('Focus away: none', corners().content === 'none', JSON.stringify(corners()));
// Which modes wrap.
const WRAP_TEXT = modeSet['CSS long'];
for (const [k, v, wraps] of [['CSS', 'css', false], ['JavaScript', 'javascript', false], ['Plain Text', 'plain', false], ['HTML', 'html', true], ['Markdown', 'markdown', true]]) {
  await modeIs(v); await setText(CODE_FIELD, WRAP_TEXT); await pause(120);
  add(`${k} ${wraps ? 'wraps' : 'doesn\'t wrap'}`, (lookIn().wrap === 'break-spaces') === wraps, lookIn().wrap);
}

if (FULL) { // matching marks by the caret
// Matching marks by the caret: as the oracle's, by text and colour.
const matchOf = () => evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#block-panel .bp-code-hl .c-match, #block-panel .bp-code-hl .c-nomatch')].map((e) => [e.textContent, getComputedStyle(e).backgroundColor])))()`);
const oMatch = (els) => { const m = els.filter((e) => /atchingBracket/.test(e.cls)); return m.slice(-2).filter((e, n, a) => a.length < 2 || /onmatch/.test(e.cls) === false || n === a.length - 1).map((e) => [e.text, e.bg]); };
const fCaret = (at, q = CODE_FIELD) => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${q}'); f.focus(); f.setSelectionRange(${at}, ${at}); f.dispatchEvent(new Event('select')); return 'true'; })()`);
const matchCase = async (what, mode, text, at, els, only) => { await modeIs(mode); await setText(CODE_FIELD, text); fCaret(at); await pause(120); const want = oMatch(els).slice(only ? -only : 0), got = matchOf(); add(`Match: ${what}`, JSON.stringify(got) === JSON.stringify(want), `${JSON.stringify(got)} wants ${JSON.stringify(want)}`); };
await matchCase('CSS', 'css', 'a { color: red }', 3, MODES.reads['css match'].panelCss);
await matchCase('JavaScript', 'javascript', 'f(x)', 2, MODES.reads['js match'].panelCss);
await matchCase('HTML, the bracket', 'html', '<p>x</p>', 1, MODES.reads['html match, by the bracket'].panelCss);
await matchCase('HTML, the name', 'html', '<p>x</p>', 2, MODES.reads['html match, by the name'].panelCss);
await matchCase('HTML, the end', 'html', '<p>x</p>', 8, MODES.reads['html match, the end'].panelCss);
await modeIs('html'); await setText(CODE_FIELD, '<p>x</p>'); evalJs(S, `(() => { document.querySelector('#block-panel ${CODE_FIELD}').select(); return 'true'; })()`); await pause(120);
add('Match: a selection marks nothing (inferred)', matchOf().length === 0, JSON.stringify(matchOf()));
// Cmd+Shift+\\ takes the caret to the marked partner and back (code-keys.js, ours).
{
  await modeIs('css'); await setText(CODE_FIELD, 'a { b: c; }'); fCaret(3); await pause(120);
  const at = () => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${CODE_FIELD}'); return JSON.stringify([f.selectionStart, f.selectionEnd]); })()`);
  await key('Meta+Shift+Backslash'); const there = at();
  await key('Meta+Shift+Backslash'); const back = at();
  add('Cmd+Shift+\\ to the partner and back', there.join() === '10,10' && back.join() === '3,3', JSON.stringify([there, back]));
  const tagTo = jumpOf('<div><p></p></div>', 2, 'html');
  add('matchOf: a div\'s name to its end tag\'s', tagTo === 15, String(tagTo));
}
await freshMd();
for (const [what, text, at, name, only] of [['Markdown, a bracket', '[a](/x)', 1, 'caret after a bracket', 2], ['Markdown, a tag\'s name', '<b>x</b>', 2, 'caret in a tag', 1], ['Markdown, none to match', '(a', 1, 'no match', 1]]) {
  await setMd(text); caret(at); evalJs(S, `(() => { document.querySelector('#block-panel ${MD_FIELD}').dispatchEvent(new Event('select')); return 'true'; })()`); await pause(120);
  const want = oMatch(TOKENS.reads[name].panelCss).slice(-only), got = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#block-panel .bp-code-hl .c-match, #block-panel .bp-code-hl .c-nomatch')].map((e) => [e.textContent, getComputedStyle(e).backgroundColor])))()`);
  add(`Match: ${what}`, JSON.stringify(got) === JSON.stringify(want), `${JSON.stringify(got)} wants ${JSON.stringify(want)}`);
}

}
const casesOf = (f) => { const out = []; let text = null, a = 0, b = 0, press = [];
  for (const [op, v] of f.steps) {
    if (op === 'setCode') { text = v; a = b = v.length; press = []; }
    else if (text === null) continue;
    else if (op === 'press') {
      if (v === 'Meta+ArrowUp') a = b = 0; else if (v === 'Meta+a') { a = 0; b = text.length; } else if (v === 'ArrowRight') a = b = a === b ? Math.min(text.length, b + 1) : b;
      else if (v === 'Shift+ArrowRight') b = Math.min(text.length, b + 1); else if (v === 'Home') a = b = text.lastIndexOf('\n', a - 1) + 1; else if (v === 'Enter') press.push('Enter');
    } else if (op === 'pressNamed') press.push(v);
    else if (op === 'read') out.push({ name: v, text, a, b, press, read: f.reads[v] });
  }
  return out; };
const setSel = (a, b) => evalJs(S, `(() => { const f = document.querySelector('#block-panel ${MD_FIELD}'); f.focus(); f.setSelectionRange(${a}, ${b}); f.dispatchEvent(new Event('select')); return 'true'; })()`);
const BAR = ['Bold', 'Italic', 'Link', 'Bulleted List', 'Numbered List', 'Quote'];
const barNow = () => evalJs(S, `(() => { const on = {}; for (const l of ${JSON.stringify(BAR)}) { const e = document.querySelector('${mdBtn('X')}'.replace('X', l)); on[l] = [e.classList.contains('is-on'), e.classList.contains('is-dim')]; } return JSON.stringify({ on, heading: document.querySelector('#block-panel .bp-md-heading span').textContent }); })()`);
const barWants = (read) => { const els = read.panelCss, want = {}; for (const l of BAR) { const n = els.findIndex((e) => e.label === l); if (n < 0) return null; want[l] = [els[n].bg === 'rgb(231, 231, 231)', els[n + 1]?.label === '' && els[n + 1].color === 'rgb(183, 183, 183)']; } return { on: want, heading: els.find((e) => e.label === 'Heading')?.text }; };
if (FULL) { // every read edit and Link press
// Each read edit, pressed for real on the same text and selection, predictions first (CAP-T10EDITS*.json, CAP-T10WRAP.json).
await freshMd();
let edits = 0, bars = 0;
for (const n of ['CAP-T10EDITS', 'CAP-T10EDITS2', 'CAP-T10EDITS3', 'CAP-T10WRAP', 'CAP-T10STATE']) {
  for (const c of casesOf(read(n))) {
    if (c.read.controls || c.read.block || /^(tip|L\d+ before|selection|before the view|typed|after Close|one undo)/.test(c.name) || c.press.some((p) => !['Enter', 'Bold', 'Italic'].includes(p))) continue;
    if (c.press.length > 1 && !c.press.every((p) => p === c.press[0])) continue;
    if (c.read.panelCss?.some((e) => e.label === 'Bold')) {
      await setMd(c.text); setSel(c.a, c.b); await pause(60);
      if (c.press.length && c.read.codeText === undefined) continue;
      for (const p of c.press) { if (p === 'Enter') await key('Enter'); else await pressAt(mdBtn(p)); }
      const want = barWants(c.read), got = barNow();
      if (want && want.heading) { bars++; add(`Bar, ${n.slice(7)} ${c.name.replace(/\n/g, ' ').slice(0, 32)}`, JSON.stringify(got.on) === JSON.stringify(want.on) && (c.press.length > 0 || got.heading === want.heading), `${JSON.stringify(got)} wants ${JSON.stringify(want)}`); }
    } else if (c.press.length) {
      await setMd(c.text); setSel(c.a, c.b); await pause(60);
      for (const p of c.press) { if (p === 'Enter') await key('Enter'); else await pressAt(mdBtn(p)); }
    } else continue;
    if (c.read.codeText !== undefined && c.press.length) { edits++; const v = mdVal(); add(`Edit, ${n.slice(7)} ${c.name.replace(/\n/g, ' ').slice(0, 32)}`, v === c.read.codeText, `${JSON.stringify(v)} wants ${JSON.stringify(c.read.codeText)}`); }
  }
}
add('All the reads were walked', edits >= 60 && bars >= 20, `${edits} edits, ${bars} bars`);

// Link, by what the press shows on the oracle: the first link touched, or the Add Link form.
const LINKS = [['CAP-T10STATE', /^L\d+$/], ['CAP-T10EDITS3', / press$/]]; // EDITS2's press reads ran on after a failed reselect: round 3 redid them
// What a Link press shows: the popover must be open, and a want of null means the Add Link form (its field, no link).
const linkNow = () => evalJs(S, `(() => { const p = document.getElementById('link-popover'); return JSON.stringify({ open: !p.hidden, href: p.querySelector('.lk-md-href')?.textContent ?? null, form: !!p.querySelector('.lk-input') }); })()`);
const linkIs = (got, href) => got.open && got.href === href && (href !== null || got.form);
const linkSays = (got) => !got.open ? 'closed' : got.href ?? (got.form ? 'the form' : 'empty');
let linkReads = 0;
for (const [n, re] of LINKS) {
  for (const c of casesOf(read(n))) {
    if (!re.test(c.name)) continue;
    const row = c.read.controls.map((x) => x.label), at = row.indexOf('Edit'), href = at > 0 ? row[at - 1] : null;
    await setMd(c.text); setSel(c.a, c.b); await pause(60); await pressAt(mdBtn('Link'));
    const got = linkNow();
    add(`Link shows, ${n.slice(7)} ${c.name.slice(0, 32)}`, linkIs(got, href), `${linkSays(got)} wants ${href ?? 'the form'}`);
    linkReads++;
    await key('Escape'); await pause(180);
    const P = evalJs(S, `(() => JSON.stringify(document.getElementById('block-panel').hidden))()`);
    if (P) { await openPanel(evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.at(-1).id))()`)); }
  }
}
add('Link: all the reads walked', linkReads >= 8, linkReads);

// The last score of the old rules was 29 of 39, with ten named misses (PRED-T10READS4.json, in T10). Those reads,
// seen by the rules PRED-T10FIX.json wrote afterwards.
const LAST = read('PRED-T10READS4'), LAST1 = read('CAP-T10SCORE').reads, LAST2 = read('CAP-T10SCORE2').reads;
const closeLink = async () => { await key('Escape'); await pause(180); if (evalJs(S, `(() => JSON.stringify(document.getElementById('block-panel').hidden))()`)) await openPanel(evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.at(-1).id))()`)); };
const shownBy = async () => { await pressAt(mdBtn('Link')); return linkNow(); };
const hrefOf = (r) => { const row = r.controls.map((x) => x.label), at = row.indexOf('Edit'); return at > 0 ? row[at - 1] : null; };
const flags = (o) => JSON.stringify([o.Bold, o.Italic, o.Link]);
for (const [name, c] of Object.entries(LAST.edit)) {
  await setMd(c.text); setSel(...c.sel); await pause(60);
  if (c.press === 'Enter') await key('Enter'); else await pressAt(mdBtn(c.press));
  const v = mdVal();
  add(`Seen ${name.split(' ')[0]}`, v === LAST1[name].codeText, `${JSON.stringify(v)} wants ${JSON.stringify(LAST1[name].codeText)}`);
}
for (const [name, c] of Object.entries(LAST.look)) {
  await setMd(c.text); setSel(...c.sel); await pause(60);
  const got = barNow().on, want = barWants(LAST2[name]).on, pressed = LAST2[`${name} press`]; // W's Link press wasn't read
  let same = flags(got) === flags(want), detail = `${flags(got)} wants ${flags(want)}`;
  if (pressed) { const shows = await shownBy(), href = hrefOf(pressed); same = same && linkIs(shows, href); detail += `, shows ${linkSays(shows)} wants ${href ?? 'the form'}`; await closeLink(); }
  add(`Seen ${name.split(' ')[0]}`, same, detail);
}
// The fresh round, predictions pushed first, 54 of 60 (PRED-T10FIX.json, CAP-T10FIX to CAP-T10FIX7). The six it missed stay
// named: a miss that starts matching means a new read, not a higher count.
const FIX = read('PRED-T10FIX'), FIX1 = read('CAP-T10FIX').reads, FIX2 = read('CAP-T10FIX2').reads, FIXP = { ...read('CAP-T10FIX5').reads, ...read('CAP-T10FIX6').reads }, FIX3 = read('CAP-T10FIX3').reads, FIX7 = read('CAP-T10FIX7').reads;
for (const [name, c] of Object.entries(FIX.edit)) {
  await setMd(c.text); setSel(...c.sel); await pause(60);
  if (c.press === 'Enter') await key('Enter'); else await pressAt(mdBtn(c.press));
  const v = mdVal();
  add(`Fresh ${name.split(' ')[0]}`, v === FIX1[name].codeText, `${JSON.stringify(v)} wants ${JSON.stringify(FIX1[name].codeText)}`);
}
for (const [name, c] of Object.entries(FIX.look)) {
  await setMd(c.text); setSel(...c.sel); await pause(60);
  const got = barNow().on, want = barWants(FIX2[name]).on, pressed = FIXP[`${name} press`];
  let same = flags(got) === flags(want), detail = `${flags(got)} wants ${flags(want)}`;
  if (pressed) { const shows = await shownBy(), href = hrefOf(pressed); same = same && linkIs(shows, href); detail += `, shows ${linkSays(shows)} wants ${href ?? 'the form'}`; await closeLink(); }
  add(`Fresh ${name.split(' ')[0]}`, same, detail);
}
// The Link form on a reference, built as read, so not scored (CAP-T10FIX3.json, CAP-T10FIX7.json, CAP-T10FORM.json, CAP-T10FORM2.json).
const formAs = { add: async () => { await pressAt(mdBtn('Link')); typeLink('/about'); await key('Enter'); await pause(200); }, edit: async () => { await pressAt(mdBtn('Link')); await pressAt('#link-popover [data-md-link="edit"]'); typeLink('/n'); await key('Enter'); await pause(200); }, remove: async () => { await pressAt(mdBtn('Link')); await pressAt('#link-popover [data-md-link="remove"]'); await pause(200); } };
function typeLink(v) { evalJs(S, `(() => { const i = document.querySelector('#link-popover .lk-input'); i.focus(); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event('input', { bubbles: true })); return 'true'; })()`); }
for (const [name, c] of Object.entries(FIX.form)) {
  await setMd(c.text); setSel(...c.sel); await pause(60);
  await formAs[c.do]();
  const v = mdVal(), wants = name.startsWith('F3') ? FIX7[name].codeText : FIX3[name].codeText;
  add(`Link form ${name}`, v === wants, `${JSON.stringify(v)} oracle ${JSON.stringify(wants)}`);
  await pause(120);
}
const FORM = read('CAP-T10FORM').reads, FORM2 = read('CAP-T10FORM2').reads;
const REF = '[x][y] and [z][y]\n\n[y]: /z';
for (const [name, text, how, sel = [1, 1], then] of [
  ['G1 Remove, a second reference to the definition', REF, 'remove'], ['G2 Edit, a second reference to the definition', REF, 'edit'],
  ['G3 Remove, text after the definition', '[x][y]\n\n[y]: /z\n\nlast', 'remove'], ['G4 Remove, text between', '[x][y]\n\nmid\n\n[y]: /z', 'remove'],
  ['G5 Remove a bare bracket', '[x] t\n\n[x]: /z', 'remove'], ['G6 Remove with an empty label', '[x][] t\n\n[x]: /z', 'remove'], ["G7 Edit, another label's case", '[x][Y]\n\n[y]: /z', 'edit'],
  ['G8 Add Link, text after', '[x][y] t\nnext\n\nlast', 'add', [0, 6]], ['G9 Add Link caret in a bare bracket, text after', '[x] t\n\nlast', 'add'],
  ['G10 Add Link, another definition at the end', '[x][y]\n\n[a]: /b', 'add', [0, 6]], ["G11 Add Link with a caret in a label's first part", '[x][y]', 'add'], ['G12 Add Link, a text ending in a new line', '[x][y]\n', 'add', [0, 6]],
  ['G13 Add Link, Meta+Z', '[x][y]', 'add', [0, 6], true], ['G14 Remove Link, Meta+Z', '[x][y]\n\n[y]: /z', 'remove', [1, 1], true],
]) {
  await setMd(text); setSel(...sel); await pause(60);
  await formAs[how]();
  if (then) { await key('Meta+z'); await pause(200); }
  const v = mdVal(), wants = (FORM[name] ?? FORM2[name]).codeText;
  add(`Link form ${name}`, v === wants, `${JSON.stringify(v)} oracle ${JSON.stringify(wants)}`);
  await pause(120);
}
// The unread pair (CAP-T10FIX4.json): import's names, and a CSS rule's marks, its braces beside the caret.
const colourAt = (html, word) => { const m = new RegExp(`<span class="(c-[a-z0-9]+)[^"]*">${word}</span>`).exec(html); return m?.[1] ?? null; };
const lookHtml = (t, lang) => evalJs(S, `(async () => { const { codeLines } = await import('/src/code-look.js'); return JSON.stringify(codeLines(${JSON.stringify(t)}, '${lang}', ${t.length}).join('|')); })()`);
const imp = lookHtml('import {a, b as c} from "d";\nimport * as e from "f";', 'javascript');
add('import: a and c are named, b is plain', colourAt(imp, 'a') === 'c-def' && colourAt(imp, 'c') === 'c-def' && colourAt(imp, 'b') === null && colourAt(imp, 'as') === 'c-kw', imp);
add('import: * as e', colourAt(imp, '\\*') === 'c-kw' && colourAt(imp, 'e') === 'c-def', imp);
const cssLook = lookHtml('a { color: red }', 'css');
add('A CSS rule: the braces marked beside the caret', (cssLook.match(/c-match/g) || []).length === 2, cssLook);

}
// A press while dim does nothing; the dim colour and the lit one.
if (!FULL) await freshMd();
await setMd('# h\nplain'); selAll(); await pause(120);
const dimLook = () => evalJs(S, `(() => { const b = document.querySelector('${mdBtn('Bold')}'); return JSON.stringify({ svg: getComputedStyle(b.querySelector('svg')).color, label: b.getAttribute('aria-disabled') }); })()`);
add('Dim: its colour, and not disabled', dimLook().svg === 'rgb(183, 183, 183)' && dimLook().label !== 'true', JSON.stringify(dimLook()));
await pressAt(mdBtn('Bold'));
add('Dim: a press does nothing', mdVal() === '# h\nplain', JSON.stringify(mdVal()));
await setMd('**b**'); setSel(2, 3); await pause(120);
add('Lit: its colour', evalJs(S, `(() => JSON.stringify(getComputedStyle(document.querySelector('${mdBtn('Bold')}')).backgroundColor))()`) === 'rgb(231, 231, 231)', 'no');

// Two rows meet halfway, and a selection loses its colour with the focus (CAP-T10STATE.json).
await setMd('one\ntwo'); selAll(); await pause(120);
const oAway = read('CAP-T10STATE').reads['selection, focus away'].panelCss, oP = oAway.filter((e) => e.cls === 'cm-selectionBackground'), oL2 = oAway.find((e) => e.cls.includes('cm-activeLine'));
const two = lookIn(), twoBase = two.band; // the caret's line is the second
add('Two rows: two pieces', two.sels.length === 2, JSON.stringify(two.sels));
oP.forEach((o, n) => add(`Two rows: piece ${n + 1}`, !!two.sels[n] && Math.abs(two.sels[n][1] - (o.box[1] - oL2.box[1] + twoBase[1])) <= 0.6 && Math.abs(two.sels[n][3] - o.box[3]) <= 0.6 && Math.abs(two.sels[n][2] - o.box[2]) <= 1, `${JSON.stringify(two.sels[n])} wants ${JSON.stringify(o.box)}`));
await pressAt('#block-panel .sp-tab'); await pause(120);
add('Focus away: its colour', lookIn().sels[0]?.[4] === oP[0].bg, JSON.stringify(lookIn().sels));

if (FULL || FONTS) { // tips, the view waiting, Preview and the phone chains
// Tips on the bar: the place, the height, the width near the oracle's (its font isn't ours), and none on Expand.
const tips = read('CAP-T10STATE').reads;
for (const l of ['Heading', 'Bold', 'Italic', 'Link', 'Bulleted List', 'Numbered List', 'Quote']) {
  const b = mdBox(mdBtn(l)); mouse(S, 'move', b[0] + b[2] / 2, b[1] + b[3] / 2); await pause(150);
  const t = evalJs(S, `(() => { const c = getComputedStyle(document.querySelector('${mdBtn(l)}'), '::after'); return JSON.stringify({ text: c.content, w: parseFloat(c.width), h: parseFloat(c.height), top: parseFloat(c.top), bg: c.backgroundColor }); })()`), o = tips[`tip: ${l}`].panelCss[0];
  fontRow(`Tip: ${l}`, t.text === `"${l}"` && t.bg === o.bg && t.h === o.box[3] && t.top === 47, Math.abs(t.w + 22 - o.box[2]) <= 5, Math.abs(t.w + 22 - o.box[2]) <= FONT_ROOM, `width only) ${JSON.stringify(t)} wants ${JSON.stringify(o.box)}`);
}
mouse(S, 'move', 5, 500);

// Text typed in the view waits for Close, then one undo takes it back (CAP-T10STATE.json).
const VIEWB = read('CAP-T10STATE'), vSet = lastSet(VIEWB), wait = await freshMd();
await setMd('start'); await pause(200);
await pressAt('#block-panel [data-code-expand]'); await pause(250);
const before = areasOf(wait).join();
evalJs(S, `(() => { const f = document.querySelector('#code-modal ${MD_FIELD}'); f.focus(); f.select(); document.execCommand('insertText', false, ${JSON.stringify(vSet['typed in the view'])}); return 'true'; })()`); await pause(250);
add('View: the block waits', norm(mdBlock(wait)) === norm(VIEWB.reads['typed in the view'].htmlOf) && areasOf(wait).join() === before, `${mdBlock(wait)} ${areasOf(wait).join()}`);
await pressAt('#code-modal .code-modal-close'); await pause(300);
add('View: Close brings it', norm(mdBlock(wait)) === norm(VIEWB.reads['after Close'].htmlOf) && areasOf(wait)[0] === VIEWB.reads['after Close'].areas[0][0], `${mdBlock(wait)} ${areasOf(wait).join()}`);
await pressBar('Undo'); await pause(300);
add('View: one undo takes it back', norm(mdBlock(wait)) === norm(VIEWB.reads['one undo'].htmlOf) && areasOf(wait).join() === before, `${mdBlock(wait)} ${areasOf(wait).join()}`);

// Preview: an empty block keeps its text at full black, in the same place (CAP-T10MD9.json).
const pv = await freshMd();
const pvRead = () => evalJs(S, `(() => { const e = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${pv}"] .sqs-blockStatus'); if (!e) return 'null'; const c = getComputedStyle(e), r = e.getBoundingClientRect(); return JSON.stringify({ color: c.color, display: c.display, box: [r.left, r.top, r.width, r.height] }); })()`);
const pvEdit = pvRead();
await pressAt('#preview'); await pause(350);
const pvOn = pvRead();
add('Preview: the placeholder stays', pvOn?.display === 'block' && nearBox(pvOn.box, pvEdit.box), JSON.stringify([pvEdit, pvOn]));
add('Preview: full black', pvOn?.color === 'rgb(0, 0, 0)', pvOn?.color);
add('Preview: rows kept', areasOf(pv).join() === read('CAP-T10MD9').reads['in preview'].areas?.[0]?.join() || areasOf(pv).join() === read('CAP-T10MD9').reads.back.areas[0].join(), areasOf(pv).join());
await pressAt('#preview'); await pause(300);
add('Back from Preview: pale again', pvRead()?.color === pvEdit.color, pvRead()?.color);

// The phone: the same bar in the same order and place, and the rows of each chain, new block each.
const ph = read('CAP-T10PHONEA');
await freshMd();
evalJs(S, `(async () => { fe.setBp('mobile'); await new Promise((res) => setTimeout(res, 300)); return 'true'; })()`); await pause(200);
const phId = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.at(-1).id))()`);
await openPanel(phId);
const phEl = (l) => ph.reads.start.panelCss.find((e) => e.label === l).box, phEd = ph.reads.start.panelCss.find((e) => e.cls.startsWith('cm-editor')).box, phP = mdBox('#block-panel .bp-code.is-look');
for (const l of ['Heading', 'Bold', 'Italic', 'Link', 'Bulleted List', 'Numbered List', 'Quote']) {
  const b = mdBox(mdBtn(l)), o = phEl(l);
  const dx = (by = 0) => !!b && Math.abs(b[0] - phP[0] - by - (o[0] - phEd[0])) <= 1;
  fontRow(`Phone bar: ${l}`, !!b && Math.abs(b[1] - phP[1] - (o[1] - phEd[1])) <= 1, dx(), l !== 'Heading' && dx(headDx) && Math.abs(headDx) <= FONT_ROOM, `x by Heading's ${headDx.toFixed(2)} px only) ${b} ${phP} wants ${o} ${phEd}`);
}
evalJs(S, `(() => { fe.setBp('desktop'); return 'true'; })()`); await pause(200);
for (const n of 'ABCDE') {
  const f = read(`CAP-T10PHONE${n}`), id = await freshMd();
  evalJs(S, `(async () => { fe.setBp('mobile'); await new Promise((res) => setTimeout(res, 300)); return 'true'; })()`); await pause(200);
  await openPanel(id);
  for (let k = 0; k < f.steps.length; k++) {
    const [op, a] = f.steps[k];
    if (op === 'setCode') await setMd(a);
    if (op === 'press' && a === 'Backspace') await empty();
    if (op === 'read' && a !== 'start') { await pause(120); const want = f.reads[a].areas[0].join(), got = areasOf(id).join(); add(`Phone ${n}${a}: ${want}`, got === want, got); }
  }
  evalJs(S, `(() => { fe.setBp('desktop'); return 'true'; })()`); await pause(200);
}

}
// 93, 94: Bold and Bulleted List on an empty Markdown block, as read (CAP-93MDEMBED.json, CAP-93HR.json): Bold's rule is
// 75% of the block, centred, 1 tall, its line one #ccc pixel at its bottom; a bare bullet is the text "* " in the block's colour.
{
  const R = read('CAP-93MDEMBED').reads, PH = read('CAP-93HR').reads.phone;
  const partsOf = (id, tag) => evalJs(S, `(() => { const f = document.getElementById('site-frame'), W = f.contentWindow, b = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]'); if (!b) return '[]'; const B = b.getBoundingClientRect(); return JSON.stringify([...b.querySelectorAll('${tag}')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const q = e.getBoundingClientRect(), c = W.getComputedStyle(e); return { box: [q.left - B.left, q.top - B.top, q.width, q.height], bw: B.width, top: c.borderTopStyle, bottom: c.borderBottomWidth + ' ' + c.borderBottomStyle + ' ' + c.borderBottomColor, color: c.color, text: e.textContent }; })); })()`);
  const oracleBox = (inside, tag, k = 0) => { const b = inside.find((e) => e.cls.startsWith('fluid-engine-block-contents')).box, e = inside.filter((x) => x.tag === tag)[k].box; return [e[0] - b[0], e[1] - b[1], e[2], e[3]]; };
  const rule = (h) => !!h && h.top === 'none' && h.bottom === '1px solid rgb(204, 204, 204)';
  let id = await freshMd(); await setMd(''); browser(S, 'click', mdBtn('Bold')); await pause(300);
  let hr = partsOf(id, 'hr');
  add('93 Bold on empty: the rule as read', hr.length === 1 && nearBox(hr[0].box, oracleBox(R['bold empty'].inside, 'hr')) && rule(hr[0]), JSON.stringify(hr));
  await setMd(R['rule between'].codeText); await pause(200);
  const ps = partsOf(id, 'p'); hr = partsOf(id, 'hr');
  add('93 A rule between two lines', ps.length === 2 && hr.length === 1 && nearBox(hr[0].box, oracleBox(R['rule between'].inside, 'hr')) && nearBox(ps[1].box, oracleBox(R['rule between'].inside, 'p', 1)), JSON.stringify([hr, ps.map((p) => p.box)]));
  evalJs(S, `(async () => { fe.setBp('mobile'); await new Promise((res) => setTimeout(res, 300)); return 'true'; })()`); await pause(200);
  hr = partsOf(id, 'hr'); const pb = PH.block.box, ph = oracleBox(PH.inside, 'hr');
  add('93 Phone: the rule keeps 75%, centred', hr.length === 1 && Math.abs(hr[0].box[2] / hr[0].bw - ph[2] / pb[2]) < 0.002 && Math.abs(hr[0].box[0] / hr[0].bw - ph[0] / pb[2]) < 0.002, JSON.stringify([hr, ph, pb[2]]));
  evalJs(S, `(() => { fe.setBp('desktop'); return 'true'; })()`); await pause(200);
  id = await freshMd(); await setMd(''); browser(S, 'click', mdBtn('Bulleted List')); await pause(300);
  const p = partsOf(id, 'p'), want = R['bullet empty'];
  add('94 Bulleted List on empty: the text "* "', mdBlock(id) === want.htmlOf && p.length === 1 && p[0].color === 'rgb(0, 0, 0)' && nearBox(p[0].box, oracleBox(want.inside, 'p')), JSON.stringify([mdBlock(id), p]));
}
// 95: an empty Embed's status box as read (CAP-93MDEMBED.json, embed empty): its words 379.3 wide in 459.3, so Rotate 50
// moves the content box as on the oracle (SAMPLE-ROWS.json, Embed Rotate, round 3, read by the same reader).
{
  const E = read('CAP-93MDEMBED').reads['embed empty'].inside, base = E.find((e) => e.cls.startsWith('fluid-engine-block-contents')).box;
  const rel = (cls) => { const b = E.find((e) => e.cls.split(' ').includes(cls)).box; return [b[0] - base[0], b[1] - base[1], b[2], b[3]]; };
  const id = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); fe.setBp('desktop'); const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; fe.load(next); await sleep(250); fe.addBlock(s.id, 'Embed'); await sleep(400); fe.select(null); await sleep(100); return JSON.stringify(fe.model.sections[1].blocks.at(-1).id); })()`);
  const parts = evalJs(S, `(() => { const f = document.getElementById('site-frame'), W = f.contentWindow, b = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]'), B = b.getBoundingClientRect(); return JSON.stringify(Object.fromEntries(['sqs-blockStatus-box', 'sqs-blockStatus-box-title', 'sqs-blockStatus-box-message'].map((c) => { const e = b.querySelector('.' + c), q = e.getBoundingClientRect(), s = W.getComputedStyle(e); return [c, { box: [q.left - B.left, q.top - B.top, q.width, q.height], css: [s.color, s.backgroundColor, s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor, s.borderTopLeftRadius, s.boxShadow, s.fontSize] }]; }))); })()`);
  const okPart = (c) => nearBox(parts[c].box, rel(c));
  add('95 Empty Embed: box, title, message as read', ['sqs-blockStatus-box', 'sqs-blockStatus-box-title', 'sqs-blockStatus-box-message'].every(okPart) && parts['sqs-blockStatus-box'].css.join() === ['rgb(62, 62, 62)', 'rgb(255, 255, 255)', '1px solid rgb(208, 208, 208)', '0px', 'none', '16px'].join() && parts['sqs-blockStatus-box-message'].css[5] === '11px', JSON.stringify(parts));
  evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)), b = m.sections[1].blocks.at(-1); b.design = { ...(b.design || {}), rotate: 50 }; fe.load(m); await new Promise((r) => setTimeout(r, 400)); fe.select(null); return 'true'; })()`);
  const want = JSON.parse(readFileSync(new URL('../parity/findings/SAMPLE-ROWS.json', import.meta.url))).picks.find((p) => p.tile === 'Embed' && p.name === 'Rotate').round3.oracle.d1, got = evalJs(S, lookJs('site-frame', id));
  add('95 Rotate 50: the content box moves as read', ['w', 'h', 'cl', 'ct', 'cr', 'cb'].every((k) => Math.abs(got[k] - want[k][1]) <= 1), JSON.stringify([got, want]));
}
// Ours, not on the oracle (app/src/code-file.js): Open file in the Code Editor view puts a file's text in the field and,
// on a Code block, sets Mode from its ending, one undo step; a field with words asks first. Download saves the field's text.
{
  const putFile = (name, text) => `{ const i = document.querySelector('#code-modal [data-code-file-input]'), d = new DataTransfer(); d.items.add(new File([${JSON.stringify(text)}], '${name}', { type: 'text/plain' })); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); }`;
  const id = start('code', `html: '',`);
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const at = () => fe.model.sections[1].blocks.find((x) => x.id === '${id}'); document.querySelector('#block-panel [data-code-expand]').click(); await sleep(150); const buttons = ['open', 'download'].every((k) => !!document.querySelector('#code-modal .code-modal-head [data-code-file="' + k + '"]')); ${putFile('styles.css', 'a { color: red; }')} await sleep(300); const opened = { html: at().html, mode: at().codeMode, field: document.querySelector('#code-modal textarea').value, select: document.querySelector('#code-modal select[data-content="codeMode"]')?.value }; fe.undo(); await sleep(300); const undone = { html: at().html, mode: at().codeMode || 'html', field: document.querySelector('#code-modal textarea')?.value, open: !document.getElementById('code-modal').hidden }; const t = document.querySelector('#code-modal textarea'); t.focus(); t.select(); document.execCommand('insertText', false, 'words'); ${putFile('b.css', 'b {}')} await sleep(300); const ask = document.querySelector('#code-modal .code-file-ask'); const asked = { shown: !!ask && !ask.hidden, text: ask?.textContent, field: document.querySelector('#code-modal textarea').value }; document.querySelector('#code-modal [data-code-file="cancel"]').click(); await sleep(100); asked.after = document.querySelector('#code-modal textarea').value; document.querySelector('#code-modal .code-modal-close').click(); await sleep(250); return JSON.stringify({ buttons, opened, undone, asked }); })()`);
  add('Code file: Open file and Download in the head', got.buttons === true, JSON.stringify(got));
  add('Code file: a .css file gives code and Mode CSS', got.opened.html === 'a { color: red; }' && got.opened.mode === 'css' && got.opened.field === 'a { color: red; }' && got.opened.select === 'css', JSON.stringify(got.opened));
  add('Code file: one undo gives the field before', got.undone.html === '' && got.undone.mode === 'html' && got.undone.field === '' && got.undone.open, JSON.stringify(got.undone));
  add('Code file: words ask Replace the code? first', got.asked.shown && /Replace the code\?/.test(got.asked.text) && /Cancel/.test(got.asked.text) && got.asked.field === 'words' && got.asked.after === 'words', JSON.stringify(got.asked));
  const dl = start('code', `html: '<p>Saved</p>',`);
  const down = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); document.querySelector('#block-panel [data-code-expand]').click(); await sleep(150); const was = HTMLAnchorElement.prototype.click; let saved = null; HTMLAnchorElement.prototype.click = function () { saved = { name: this.download, href: this.href }; }; try { document.querySelector('#code-modal [data-code-file="download"]').click(); } finally { HTMLAnchorElement.prototype.click = was; } const text = saved ? await (await fetch(saved.href)).text() : null; document.querySelector('#code-modal .code-modal-close').click(); await sleep(250); return JSON.stringify({ name: saved?.name ?? null, text, code: fe.model.sections[1].blocks.find((x) => x.id === '${dl}').html }); })()`);
  add('Code file: Download saves the code as .html', !!down.name && down.name.endsWith('.html') && down.text === down.code && down.code === '<p>Saved</p>', JSON.stringify(down));
}
// Ours, not on the oracle (app/src/code-detect.js): the Mode a paste is written in, and a paste over a new Code block's
// starter text takes it, one undo step with the paste.
{
  const cases = [['.a { color: red; }', 'css'], ['<div>x</div>', 'html'], ['const x = () => 1;', 'javascript'], ['# Title\n\n- a', 'markdown'], ['hello', null]];
  for (const [text, want] of cases) add(`Detect ${JSON.stringify(text)}`, detectMode(text) === want, detectMode(text));
  const id = start('code', `html: '<p>Hello, World!</p>',`);
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const f = document.querySelector('#block-panel textarea[data-content="code"]'); f.focus(); f.select(); const d = new DataTransfer(); d.setData('text/plain', '.a { color: red; }'); f.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); await sleep(200); const at = () => fe.model.sections[1].blocks.find((x) => x.id === '${id}'); const pasted = { html: at().html, mode: at().codeMode, select: document.querySelector('#block-panel select[data-content="codeMode"]').value, note: document.querySelector('#block-panel .bp-code-guess')?.textContent || '' }; fe.undo(); await sleep(300); return JSON.stringify({ pasted, undone: { html: at().html, mode: at().codeMode || 'html' } }); })()`);
  add('A CSS paste sets Mode to CSS', got.pasted.html === '.a { color: red; }' && got.pasted.mode === 'css' && got.pasted.select === 'css' && /Mode set to CSS/.test(got.pasted.note), JSON.stringify(got.pasted));
  add('One undo: the starter in HTML', got.undone.html === '<p>Hello, World!</p>' && got.undone.mode === 'html', JSON.stringify(got.undone));
}
// Ours, not on the oracle: on the published page a Code block in Plain Text gets a Copy button (app/src/code-copy.js) that
// puts its text on the clipboard and reads Copied; the editor canvas shows none. The clipboard is a stub in the page, so
// the press never reaches the system clipboard (scripts/lib/clip-guard.mjs says why).
{
  const canvas = evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)), s = m.sections[1]; s.blocks = [{ id: 'copy-probe', type: 'code', html: 'a\\nb', codeMode: 'plain', showSource: true, layout: { desktop: { area: [1, 2, 7, 6], z: 50, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 7, 10], z: 50, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((r) => setTimeout(r, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); const b = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="copy-probe"]'); return JSON.stringify({ block: !!b, button: !!b?.querySelector('.code-copy-button, button') }); })()`);
  add('Copy: none on the editor canvas', canvas.block && !canvas.button, JSON.stringify(canvas));
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  evalJs(S, `(() => { const c = { data: null }; window.__copyStub = c; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { c.data = String(t); }, readText: async () => c.data ?? '' }, configurable: true }); return 'true'; })()`);
  const btn = evalJs(S, `(() => { const b = document.querySelector('#block-copy-probe .code-copy-button'); return JSON.stringify(b ? { tag: b.tagName, type: b.type, text: b.textContent, tab: b.tabIndex } : null); })()`);
  add('Copy: a real button on the page', !!btn && btn.tag === 'BUTTON' && btn.type === 'button' && btn.text === 'Copy' && btn.tab === 0, JSON.stringify(btn));
  // The page scrolls smoothly (site.css): a press from offscreen would land where the button was before the scroll ends.
  evalJs(S, `(() => { document.querySelector('#block-copy-probe .code-copy-button')?.scrollIntoView({ block: 'center', behavior: 'instant' }); return 'true'; })()`);
  if (btn) browser(S, 'click', '#block-copy-probe .code-copy-button');
  await pause(300);
  const got = evalJs(S, `(async () => JSON.stringify({ text: await navigator.clipboard.readText(), label: document.querySelector('#block-copy-probe .code-copy-button')?.textContent }))()`);
  add('Copy: puts the code on the clipboard', got.text === 'a\nb' && got.label === 'Copied', JSON.stringify(got));
  goto(S, `${BASE}/index.html`); await pause(1500);
}
// Ours: Cmd+Z stays in the fresh field after a revert. Page Undo takes the revert back in one press, or two after typing on.
// With a block selected the card with Revert Block shows while Edit Section is open (Alt+Shift+E, Enter).
const controls = {
  source: 'input[data-content="showSource"]', plainSource: 'input[data-content="showSource"]',
  mode: 'select[data-content="codeMode"]', expand: '[data-code-expand]', back: '[data-embed="back"]',
  tab: '[data-btab="Content"]', fold: '.bp-code',
};
const fromControls = (type, names) => names.flatMap((name) => ['revert-block', 'revert-section'].map((action) => [type, action, true, null, name]));
const revertMessage = 'Cmd+Z and Ctrl+Z can’t undo Revert in this field. Use the page’s Undo button.';
// Start fresh for typing. An intervening Undo would hide the message before the key.
const afterRevert = [];
for (const type of ['code', 'embed']) for (const action of ['revert-block', 'revert-section']) {
  for (const fold of [false, true]) for (const after of ['buttons', 'typing']) afterRevert.push([type, action, false, null, null, { after, fold }]);
}
if (FULL) for (const [type, action, more, history, control, { added, after, fold } = {}] of [
  ['code', 'revert-block', false], ['code', 'revert-block', true], ['embed', 'revert-section', true],
  ['code', 'revert-block', false, 'retype'], ['code', 'revert-section', false, 'retype'],
  ['embed', 'revert-block', false, 'redo'], ['embed', 'revert-section', false, 'unfold'],
  ...fromControls('code', ['source', 'plainSource', 'mode', 'expand', 'tab', 'fold']),
  ...fromControls('embed', ['back', 'expand', 'tab', 'fold']),
  ['code', 'revert-section', false, null, null, { added: true }],
  ...afterRevert,
]) {
  const saved = after ? '<div>\nKeep these words\n</div>Last line' : history || control ? '<div>\nHei\n</div>ABC' : more ? '\nWords' : 'Words';
  const field = type === 'code' ? CODE_FIELD : 'textarea[data-content="embedHtml"]';
  const folded = fold || (control && control !== 'plainSource');
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 'true'; })()`); goto(S, `${BASE}/index.html`); await pause(2000);
  const key = async (k, ms = 100) => { browser(S, 'press', k); await pause(ms); };
  // A press on the middle of what q finds; false when something else lies there.
  const press = async (q) => {
    const at = evalJs(S, `(() => { const e = document.querySelector(${JSON.stringify(q)}); if (!e) return 'null'; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y), box = e.closest('.bp-code') || e; return JSON.stringify([x, y, !!t && box.contains(t)]); })()`);
    if (at?.[2]) { drag(S, at.slice(0, 2), at.slice(0, 2), { steps: 1, holdMs: 30 }); await pause(250); }
    return !!at?.[2];
  };
  evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)), at = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
    const sec = (id, n, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: n, mobile: n }, blocks });
    fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [sec('a', 8, []), sec('s', 30, ${!!added} ? [] : [{ id: 'm', type: '${type}', ${type === 'embed' ? "embedAs: 'code'," : ''} html: ${JSON.stringify(saved)}, layout: { desktop: at([2, 2, 8, 10]), mobile: at([1, 2, 7, 10]) } }])] }); await sleep(300);
    if (${!!added}) return 'true';
    document.getElementById('save').click(); await sleep(600); const c = document.getElementById('changes-toggle'); if (c.getAttribute('aria-checked') !== 'true') c.click(); await sleep(150);
    fe.select('s', 'm'); await sleep(150); document.querySelector('#block-toolbar button[data-tb="edit"]').click(); await sleep(200); return 'true'; })()`);
  const hit = [], got = [], want = [];
  const scrollToSection = async () => {
    evalJs(S, `(() => { const W = document.getElementById('site-frame').contentWindow; W.scrollBy({ top: W.document.querySelector('section[data-section-id="s"]').getBoundingClientRect().top, behavior: 'instant' }); return 'true'; })()`); await pause(300);
  };
  if (added) {
    hit.push(await press('#save')); await pause(400);
    hit.push(await press('#view-toggle'), await press('#changes-toggle'));
    hit.push(evalJs(S, `JSON.stringify(!fe.isDirty() && document.getElementById('changes-toggle').getAttribute('aria-checked') === 'true')`));
    await key('Escape');
    await scrollToSection();
    mouse(S, 'move', 800, 300); await pause(300);
    hit.push(await press('#section-chrome [data-sc="add-block"]'));
    for (const char of 'code') await key(char);
    await key('Enter', 400);
    hit.push(await press('#block-toolbar button[data-tb="edit"]'));
  }
  if (history && type === 'code') {
    hit.push(await press('#block-panel .bp-code-source .sp-switch'));
    // Alt+Shift+E is a page shortcut. Leave the checkbox by pressing the plain text beside it.
    hit.push(await press('#block-panel .bp-code-source .sp-label'));
  }
  if (history && type === 'embed') {
    browser(S, 'click', '#block-panel textarea[data-content="description"]'); // scroll the last field into view
    await key('D'); await key('Shift+Tab');
  }
  const setting = () => evalJs(S, `(() => { const b = fe.model.sections[1].blocks[0]; return JSON.stringify(b.type === 'code' ? !!b.showSource : b.description || ''); })()`);
  if (history) { got.push(setting()); want.push(type === 'code' ? true : 'D'); }
  if (type === 'embed') hit.push(await press('#block-panel [data-embed="data"]'));
  await key('Alt+Shift+E'); await key('Enter', 300);
  await scrollToSection();
  if (history || (folded && control !== 'fold')) hit.push(await press('#block-panel .bp-code-chev[data-fold]'));
  hit.push(await press('#block-panel .bp-code-l:last-child'));
  // Score only the field and model strings here. A missing notice or a missed focus has its own row.
  const texts = [], expected = [];
  const recordText = (state, text) => { texts.push(state.slice(0, 2)); expected.push([text, text]); };
  const readField = (text, focused = true) => {
    const state = evalJs(S, `(() => { const f = document.querySelector('#block-panel ${field}'); return JSON.stringify([f?.value, fe.model.sections[1].blocks[0].html, !!f && document.activeElement === f]); })()`);
    recordText(state, text);
    if (focused) hit.push(state[2]);
  };
  const readFold = (text, count = 1, focused = true) => {
    const state = evalJs(S, `(async () => { const { fullOf, foldsOf } = await import('/src/code-fold.js'), f = document.querySelector('#block-panel ${field}');
      return JSON.stringify([fullOf(f), fe.model.sections[1].blocks[0].html, foldsOf(f)?.tops.length ?? 0, document.activeElement === f]); })()`);
    recordText(state, text);
    got.push(state.slice(2)); want.push([count, focused]);
  };
  await key('End');
  if (after) {
    await key('Space'); await key('n'); await key('e'); await key('w', 600);
    readFold(saved + ' new', fold ? 1 : 0);
  } else if (history) {
    readFold(saved);
    if (history === 'redo') {
      await key('Q'); readFold(saved + 'Q');
      await key('Meta+z', 600);
    } else {
      await key('Backspace'); readFold(saved.slice(0, -1));
      await key('C', 1000);
    }
    if (history === 'unfold') await key('Meta+Alt+Shift+]');
    readFold(saved, history === 'unfold' ? 0 : 1);
  } else if (control) {
    await key('Q', 1000);
    // Shift+Tab reaches Expand without opening it and Back without leaving Embed data.
    if (control === 'source' || control === 'plainSource') hit.push(await press('#block-panel .bp-code-source .sp-switch'));
    if (control === 'fold') hit.push(await press('#block-panel .bp-code-chev[data-fold]'));
    if (control === 'tab') hit.push(await press('#block-panel [data-btab="Content"]'));
    if (control === 'expand' || control === 'back' || control === 'mode') await key('Shift+Tab');
    if (control === 'back' || control === 'mode') await key('Shift+Tab');
    if (control === 'mode') await key('Shift+Tab');
    readFold(saved + 'Q', folded ? 1 : 0, false);
    if (control === 'source' || control === 'plainSource') { got.push(setting()); want.push(true); }
  } else if (!added) {
    await key('Q', 600); await key('Z'); readField(saved + 'QZ');
  }
  // As in fold-check, move the section panel clear if needed and watch one physical press on this button.
  const watchPress = async (selector, field, from, added) => {
    const f = document.querySelector(field), frame = document.getElementById('site-frame'), W = frame.contentWindow;
    // A failed redraw can leave the old block on screen even after the model has dropped it.
    const removal = () => {
      const section = W.document.querySelector('section[data-section-id="s"]');
      return { blocks: fe.model.sections[1].blocks.map((b) => b.id), selected: fe.selIds,
        drawn: section && [...section.querySelectorAll('.fe-block')].map((el) => el.dataset.blockId),
        card: !document.getElementById('block-panel').hidden, editing: !document.getElementById('section-panel').hidden,
        undo: document.activeElement === document.getElementById('undo') };
    };
    const describe = (e) => e && { tag: e.tagName, id: e.id, cls: e.className, sc: e.dataset.sc ?? null };
    const read = () => {
      const button = document.querySelector(selector), r = button?.getBoundingClientRect();
      const point = r && [r.left + r.width / 2, r.top + r.height / 2], hit = point && document.elementFromPoint(...point);
      return { box: r ? [r.left, r.top, r.width, r.height] : null, point, hit: describe(hit), onButton: !!hit && button.contains(hit),
        covered: !!hit?.closest('#section-panel'), focus: describe(document.activeElement), atStart: document.activeElement === document.querySelector(from), inField: document.activeElement === document.querySelector(field), scroll: W.scrollY };
    };
    const initial = read();
    if (initial.covered) {
      // Edit Section keeps its last top within the section's content band (sectionPanelScrolled). Bring the
      // band's top just below the button, then scroll back. The card follows the section back up, the panel stays.
      const wrapper = W.document.querySelector('section[data-section-id="s"] > .content-wrapper');
      const below = initial.box[1] + initial.box[3] + 12;
      const painted = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      W.scrollBy({ top: frame.getBoundingClientRect().top + wrapper.getBoundingClientRect().top - below, behavior: 'instant' });
      await painted();
      W.scrollTo({ top: initial.scroll, behavior: 'instant' });
      await painted();
    }
    // Watch this button, not its parent: a replacement between down and up must not count as a click.
    const button = document.querySelector(selector), events = [], record = (e) => events.push(e.type);
    const errors = [], onError = (e) => errors.push(e.message);
    window.addEventListener('error', onError);
    button?.addEventListener('mousedown', record, { once: true });
    button?.addEventListener('mouseup', record, { once: true });
    button?.addEventListener('click', record, { once: true });
    window.foldPress = () => {
      window.removeEventListener('error', onError);
      const current = document.querySelector(field);
      return { events, errors, after: read(), removal: added && removal(), sameButton: !!button && document.querySelector(selector) === button,
        same: !!f && current === f, field: current?.value, message: document.querySelector('.undo-toast:not([hidden]) span')?.textContent, text: fe.model.sections[1].blocks[0]?.html };
    };
    return JSON.stringify({ typed: fe.model.sections[1].blocks[0]?.html, removal: added && removal(), coveredAt: initial.covered ? initial : undefined, before: read() });
  };
  const probe = evalJs(S, `(${watchPress})('#section-chrome [data-sc="${action}"]', '#block-panel ${field}', '#block-panel ${controls[control] || field}', ${!!added})`);
  console.log(type, action, 'before', JSON.stringify(probe));
  const { before } = probe;
  const pressedAt = Date.now();
  if (before.onButton) { drag(S, before.point, before.point, { steps: 1, holdMs: 30 }); await pause(220); }
  const put = evalJs(S, `(() => { const result = window.foldPress(); delete window.foldPress; return JSON.stringify(result); })()`);
  console.log(type, action, 'after', JSON.stringify(put));
  hit.push(before.onButton && before.atStart && put.events.join() === 'mousedown,mouseup,click' && !put.errors.length);
  if (added) {
    const was = probe.removal, now = put.removal;
    const id = was.blocks[0];
    add('Revert Section removes the new Code block from the canvas and focuses Undo',
      hit.every(Boolean) && was.card && was.editing && was.blocks.length === 1 && was.selected[0] === id && was.drawn?.includes(id)
      && !now.blocks.length && !now.selected.length && now.drawn?.length === 0 && !now.card && now.undo,
      JSON.stringify({ hit, was, now, errors: put.errors }));
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 'true'; })()`);
    continue;
  }
  hit.push(!put.same && put.after.inField);
  if (after) {
    const name = `${type} ${action} from ${fold ? 'folded' : 'open'} field`;
    // These fixtures are plain HTML. Compare all of it, including the words inside the fold, in three places.
    const readPage = () => evalJs(S, `(() => {
      const f = document.querySelector('#block-panel ${field}'), d = document.getElementById('site-frame').contentDocument;
      const box = d.querySelector('.fe-block[data-block-id="m"] .sqs-${type}-container');
      return JSON.stringify({ field: f?.getClientRects().length ? f.value : null, model: fe.model.sections[1].blocks[0]?.html,
        canvas: box?.getClientRects().length ? box.innerHTML : null, notice: !!document.querySelector('.undo-toast:not([hidden])') });
    })()`);
    const matches = (state, text) => state.field === text && state.model === text && state.canvas === text;
    const reverted = readPage();
    const ready = hit.every(Boolean) && JSON.stringify(texts) === JSON.stringify(expected) && JSON.stringify(got) === JSON.stringify(want)
      && probe.typed === saved + ' new' && matches(reverted, saved);
    const detail = { hit, texts, expected, got, want, reverted };
    if (after === 'buttons') {
      const undo = await press('#undo:enabled'), undone = readPage();
      const restored = undo && matches(undone, saved + ' new');
      add(`${name}: page Undo restores every saved and typed word`, ready && restored, JSON.stringify({ ...detail, undo, undone }));
      const redo = await press('#redo:enabled'), redone = readPage();
      add(`${name}: page Redo restores the reverted text`, ready && restored && redo && matches(redone, saved),
        JSON.stringify({ ...detail, undo, undone, redo, redone }));
    } else {
      await key('R', 700); // the page records a typing step after 400 ms
      const typed = readPage(), elapsed = Date.now() - pressedAt;
      add(`${name}: typing hides the Undo message`, ready && put.message === revertMessage && reverted.notice
        && matches(typed, saved + 'R') && !typed.notice && elapsed < UNDO_TOAST_MS,
        JSON.stringify({ ...detail, message: put.message, typed, elapsed }));
    }
    evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return 'true'; })()`);
    continue;
  }
  got.push(put.message); want.push(revertMessage);
  if (history || control) { got.push(setting()); want.push(type === 'code' ? false : ''); }
  readField(saved);
  const redoKey = undoKey === 'Meta+z' ? 'Meta+Shift+z' : 'Control+Shift+z';
  if (history === 'redo') { await key(redoKey); readField(saved); }
  await key('Meta+z', 300); readField(saved);
  await key('Control+z'); readField(saved);
  if (history) {
    await key(undoKey); readField(saved);
    await key(redoKey); readField(saved);
    await key('R'); readField(saved + 'R');
    await key(undoKey); readField(saved);
    await key(undoKey); readField(saved);
  } else {
    if (more) {
      await key('R', 600); readField(saved + 'R');
      hit.push(await press('#undo')); readField(saved, false);
    }
    hit.push(await press('#undo')); readField(saved + (control ? 'Q' : 'QZ'), false);
    if (control === 'source' || control === 'plainSource') { got.push(setting()); want.push(true); }
  }
  const name = `${type} ${action} from ${control || 'field'}, Cmd+Z and Ctrl+Z, ${history || (more ? 'type and press Undo twice' : 'press Undo once')}`;
  add(`${name}: field and block text`, texts.length > 0 && JSON.stringify(texts) === JSON.stringify(expected), JSON.stringify({ texts, expected }));
  add(`${name}: controls, focus and Undo message`, hit.every(Boolean) && JSON.stringify(got) === JSON.stringify(want), JSON.stringify({ hit, got, want }));
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return 'true'; })()`);
}
console.log(`Code and embed: ${pass} of ${total} checks match${known.length ? `, ${known.length} named known miss (Linux font)` : ''}`);
if (FULL) writeFileSync(new URL('../parity/code-check.json', import.meta.url), JSON.stringify({ check: 'code and embed panels', pass, total, results, ...(known.length && { known }) }, null, 2) + '\n');
if (FONTS) writeFileSync(new URL('../parity/code-font-check.json', import.meta.url), JSON.stringify({ check: 'code and embed panels, font rows', pass, total, results, ...(known.length && { known }) }, null, 2) + '\n');
if (!total || pass + known.length !== total) process.exitCode = 1;
