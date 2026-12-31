// U3, U4: compare our floating block toolbar and selection rings with the oracle's
// (parity/findings/TOOLBARGEO.json): for each measured block, scroll it to the same place in
// the canvas, select it, and compare the toolbar box, every button and separator box
// (relative to the block, within 1px), the button labels in order, and the ring colors.
// Our icons are drawn by us (O2), so the check compares boxes and colors, not pixels.
// Writes parity/chrome-check.json. Usage: npm run chrome-check [-- --shard k-of-N]; --shard runs a share of its parts
// (below) and writes parity/chrome-check.shard-k-of-N.json, as browser-checks and pr-browser-checks run it.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, reload, waitFor, viewport, pause, ensureVisible, requireSameEngine, mouse, moves, drag, cleanStart, browser, cdp, wheel } from './lib/cmux.mjs';
import { BASE, PORT } from './lib/base.mjs';
import { run as keysReplay } from './a3-keys-replay.mjs';
import { near } from './lib/near.mjs';
import { j12FocusHover } from './j12-focus-hover.mjs';
import { sealProbe, sealSteps } from './lib/seal-probe.mjs';
import { runCaseFiles } from './lib/case-files.mjs';
const CASES = 1816; // the rows chrome-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/TOOLBARGEO.json', import.meta.url)));
requireSameEngine(S, 'chrome-check', F);
ensureVisible(S);
viewport(S, 1600, 1000);
cleanStart(S, BASE);
goto(S, `${BASE}/index.html?replay`); await pause(2500);
let pass = 0, total = 0;
const results = [];
// Parts, for --shard k-of-N (CI runs this check as N jobs, scripts/ci-checks.mjs): a part starts where the check starts
// over anyway (viewport, cleanStart, goto: the toolbar part at the top, then each block that opens that way, then each case
// file), and runs on to the next part. The shards are filled by time, not by count: round-robin put 1193 s of rows in
// shards 2 and 4 of 4 and 707 in shard 3 (run 49203433939), as a few parts take most of the time. So the parts in SLOW (its
// seconds: each part over 30 s of rows in that run) are placed first, longest first, each on the shard with the fewest
// seconds so far (the lowest k on a tie); then every other part, in the order it comes, goes to the shard with the fewest
// seconds so far and counts FAST s (most take 4 to 20). Each shard works this out the same way, so each part runs in exactly
// one; the rest are skipped. With N = 1 shard 1 runs them all. At 1806 rows that gives 751, 733, 714, 710 and 696 s of rows
// over 5 shards (from that run's part seconds). A part in SLOW that is renamed or gone still counts its seconds, and a new
// slow part counts FAST s until it is added: when a shard runs long, update SLOW from the shards job's table (ci-shards.mjs
// lists each part's seconds). A full run (no flag) runs every part, as before. Each part's seconds (secs) and rows
// (rows: entries in results) go in the shard's result for scripts/ci-shards.mjs and scripts/stitch-shards.mjs, which put
// the shards back together as parity/chrome-check.json. A block that does not start over joins the part before it
// (if (on)), as it may lean on what that part left; a row added in a skipped part stops the check.
const shardAt = process.argv.indexOf('--shard'), shardArg = shardAt < 0 ? null : /^(\d+)-of-(\d+)$/.exec(process.argv[shardAt + 1] ?? '');
if (shardAt >= 0 && !(shardArg && Number(shardArg[1]) >= 1 && Number(shardArg[1]) <= Number(shardArg[2]))) throw new Error('--shard takes k-of-N, 1 <= k <= N');
const shard = shardArg && { k: Number(shardArg[1]), n: Number(shardArg[2]) };
const PARTS = [], ran = [], secs = {}, rows = {};
const SLOW = {
  toolbar: 511, 'reload-place': 52, 'page-rename': 90, 'cases/addsec-narrow': 40, 'cases/contact-menu-scout8': 49,
  'cases/dialogs-scout16': 313, 'cases/even-columns': 68, 'cases/export-made-pages': 31, 'cases/fit-scout7': 93,
  'cases/focus-scout5': 48, 'cases/highlight-spacing': 344, 'cases/keys-scout17': 46, 'cases/keys-scout6': 40,
  'cases/menus-scout7': 64, 'cases/panel-focus-scout7': 61, 'cases/panels-scout5': 41, 'cases/phone-empty-narrow': 41,
  'cases/scout11-contrast-targets': 53, 'cases/scout11-focus': 138, 'cases/scout9-check-page-media': 40,
  'cases/section-chrome-phone': 79, 'cases/site-styles-phone': 54, 'cases/standin-edit-scout15': 59,
  'cases/text-bar-phone': 68, 'cases/text-bar-slide-left': 39, 'cases/text200-scout10': 150, 'cases/topbar-fit': 31,
};
const FAST = 10;
const load = Array(shard?.n ?? 1).fill(0), placed = {};
const least = () => load.indexOf(Math.min(...load)) + 1;
for (const [p, s] of Object.entries(SLOW).sort((a, b) => b[1] - a[1])) { placed[p] = least(); load[placed[p] - 1] += s; }
let on = true, since = 0, from = 0, rowsAt = 0;
const lap = () => {
  if (on && ran.length) { secs[ran.at(-1)] = Math.round((Date.now() - since) / 1000); rows[ran.at(-1)] = results.length - from; }
  if (!on && total !== rowsAt) throw new Error(`${total - rowsAt} rows added in part ${PARTS.at(-1)}, which this shard skips: gate them with if (on)`);
};
const part = (name) => {
  if (PARTS.includes(name)) throw new Error(`part ${name} is asked twice`);
  lap();
  let k = placed[name];
  if (!k) { k = least(); load[k - 1] += FAST; }
  on = !shard || k === shard.k;
  PARTS.push(name);
  if (on) { ran.push(name); since = Date.now(); from = results.length; }
  rowsAt = total;
  return on;
};
if (part('toolbar')) {
for (const [name, [si, bi]] of Object.entries(F.cases)) {
  const o = F[name];
  if (!o?.bar) continue;
  const r = evalJs(S, `(async () => { const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const s = fe.model.sections[${si}]; const id = s.blocks.map((b) => b.id)[${bi}];
    const sorted = [...d.querySelectorAll('section[data-section-id="' + s.id + '"] .fe-block')].map((e) => e.dataset.blockId);
    const bid = sorted[${bi}] || id;
    const el = d.querySelector('.fe-block[data-block-id="' + bid + '"]');
    W.scrollTo(0, W.scrollY + el.getBoundingClientRect().top - ${o.block[1]}); await new Promise((res) => setTimeout(res, 250));
    fe.select(s.id, bid); await new Promise((res) => setTimeout(res, 200));
    const fr = f.getBoundingClientRect(), bq = el.getBoundingClientRect();
    const rel = (q) => [q.left - fr.left - bq.left, q.top - fr.top - bq.top, q.width, q.height].map((v) => Math.round(v * 10) / 10);
    const tb = document.getElementById('block-toolbar');
    const ind = d.querySelector('.fe-indicator:not(.is-hover)');
    return JSON.stringify({ block: [Math.round(bq.left), Math.round(bq.top)], frameTop: Math.round(fr.top), bar: rel(tb.getBoundingClientRect()), hidden: tb.hidden,
      buttons: [...tb.querySelectorAll('button')].map((x) => ({ label: x.getAttribute('aria-label'), box: rel(x.getBoundingClientRect()), color: getComputedStyle(x).color })),
      seps: [...tb.querySelectorAll('.tb-sep')].map((x) => rel(x.getBoundingClientRect())), rings: ind && [W.getComputedStyle(ind, '::before'), W.getComputedStyle(ind, '::after')].map((c) => [c.borderTopColor, c.top, c.borderTopWidth].join(' ')).join(', ') }); })()`);
  const checks = [];
  const add = (what, ok, detail) => { total++; if (ok) pass++; checks.push({ what, ok }); if (!ok) console.log(`  ${name}: ${what} ${detail || ''}`); };
  add('frame top', r.frameTop === o.frameTop, `oracle ${o.frameTop} ours ${r.frameTop}`);
  add('block place', near(r.block, o.block.slice(0, 2), 1), `oracle ${o.block} ours ${r.block}`);
  add('toolbar box', near(r.bar, o.bar.box, 1), `oracle ${o.bar.box} ours ${r.bar}`);
  add('labels', JSON.stringify(r.buttons.map((b) => b.label)) === JSON.stringify(o.buttons.map((b) => b.label)), `oracle ${o.buttons.map((b) => b.label)} ours ${r.buttons.map((b) => b.label)}`);
  for (const [k, ob] of o.buttons.entries()) { const ours = r.buttons[k]; add(`${ob.label} box`, !!ours && near(ours.box, ob.box, 1), `oracle ${ob.box} ours ${ours?.box}`); }
  add('separators', r.seps.length === o.seps.length && r.seps.every((b, k) => near(b, o.seps[k].box, 1)), `oracle ${o.seps.map((x) => x.box[0])} ours ${r.seps.map((x) => x[0])}`);
  add('rings', r.rings === 'rgb(2, 122, 255) -1px 1px, rgb(108, 164, 244) -2px 1px', r.rings);
  results.push({ name, checks });
  console.log(`${name}: ${checks.filter((c) => c.ok).length} of ${checks.length}`);
}
// Section chrome (U9, parity/findings/SECTIONBAR.json): hover sections 0 and 7 with the same
// section top in the canvas as on the oracle, and compare every control box relative to the
// section. Section 2 was hovered while scrolled under the previous section's toolbar, so it
// is left out.
const SB = JSON.parse(readFileSync(new URL('../parity/findings/SECTIONBAR.json', import.meta.url)));
const LABEL = { 'Open Layers Panel': 'layers', 'Add Block': 'add-block', 'Open Section Settings': 'edit', 'View Layouts': 'layouts', 'Duplicate Section': 'duplicate', 'Move Section Up': 'up', 'Move Section Down': 'down', 'Remove Section': 'remove' };
for (const i of ['0', '7']) {
  const h = SB.sections[i].hovered;
  const r = evalJs(S, `(async () => { const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow; const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    // No block selected: a selected block trims its section's chrome to the outline and Layers.
    d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(100);
    const sec = d.querySelectorAll('section.page-section')[${i}];
    W.scrollTo(0, W.scrollY + sec.getBoundingClientRect().top - ${h.section[1]}); await sleep(250);
    const q0 = sec.getBoundingClientRect(); sec.dispatchEvent(new W.PointerEvent('pointermove', { bubbles: true, clientX: q0.left + 500, clientY: q0.bottom - 40 })); await sleep(200);
    const fr = f.getBoundingClientRect(), q = sec.getBoundingClientRect();
    const rel = (e) => { const b = e.getBoundingClientRect(); return [b.left - fr.left - q.left, b.top - fr.top - q.top, b.width, b.height].map((v) => Math.round(v * 10) / 10); };
    const c = document.getElementById('section-chrome');
    return JSON.stringify({ secTop: Math.round(q.top), boxes: Object.fromEntries([...c.querySelectorAll('[data-sc]')].map((e) => [e.dataset.sc, rel(e)])), card: rel(c.querySelector('[data-sc-part="card"]')) }); })()`);
  const add = (what, ok, detail) => { total++; if (ok) pass++; if (!ok) console.log(`  section ${i}: ${what} ${detail || ''}`); return ok; };
  let n = 0, k0 = total;
  add('section place', Math.abs(r.secTop - h.section[1]) <= 1, `oracle ${h.section[1]} ours ${r.secTop}`);
  add('card box', near(r.card, h.card.box, 1), `oracle ${h.card.box} ours ${r.card}`);
  const seen = new Set();
  // Newest first: the section's own toolbar is listed after the one above it, if that one shows too.
  for (const b of [...h.buttons].reverse()) {
    // Add Section: the one in the top half of the section is the top edge button.
    const key = LABEL[b.label] || (b.label === 'Add Section' ? (b.box[1] < h.section[3] / 2 ? 'add-section-above' : 'add-section-below') : null);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    add(`${b.label} box`, !!r.boxes[key] && near(r.boxes[key], b.box, 1), `oracle ${b.box} ours ${r.boxes[key]}`);
  }
  console.log(`section ${i}: ${total - k0} checks`);
}
await j12FocusHover(S, (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF J12 focus hover: ${name} ${detail || ''}`); results.push({ name: `J12 focus hover: ${name}`, same: !!ok }); }); // a Tab-focused block's hover ring (j12-focus-hover.mjs)
// Move Forward and Backward on the toolbar, with real presses: one step past the next block it overlaps, or
// the next of all with a pin (CAP-U4ZPRESS.json, CAP-U4ZSTACK.json, CAP-U4ZPIN.json).
const SEC = 1;
const press = async (tb) => { const c = evalJs(S, `(() => { const q = document.querySelector('#block-toolbar [data-tb="${tb}"]').getBoundingClientRect(); return JSON.stringify([q.left + 18, q.top + 18]); })()`); mouse(S, 'move', c[0], c[1]); await pause(40); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(30); mouse(S, 'up', c[0], c[1]); await pause(200); };
for (const [file, pin, phone] of [['CAP-U4ZPRESS', false], ['CAP-U4ZSTACK', false], ['CAP-U4ZPIN', true], ['CAP-U4ZPHONE', false, true]]) {
  const zAt = phone ? 1 : 0, view = phone ? 'mobile' : 'desktop';
  const Z = JSON.parse(readFileSync(new URL(`../parity/findings/${file}.json`, import.meta.url)));
  const first = Object.values(Z.reads).find((r) => r.stack?.length && r.btnState), ids = first.stack.map((_, k) => `z${k}`);
  const top = ids[first.stack.findIndex((b) => Number(b.z[zAt]) === Math.max(...first.stack.map((x) => Number(x.z[zAt]))))];
  const grid = (t) => t.split('/').map(Number);
  const blocks = first.stack.map((b, k) => ({ id: ids[k], type: 'shape', layout: { desktop: { area: grid(b.desktop), z: Number(b.z[0]), justify: 'flex-start', align: 'flex-start', ...(pin && ids[k] === top ? { sticky: { anchor: 'top', offset: 0 } } : {}) }, mobile: { area: grid(b.phone), z: Number(b.z[1]), justify: 'flex-start', align: 'flex-start' } } }));
  evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[${SEC}]; s.blocks = ${JSON.stringify(blocks)}; s.rows = { desktop: 30, mobile: 30 }; fe.setBp('desktop'); fe.load(next); await new Promise((r) => setTimeout(r, 250)); fe.setBp('${view}'); await new Promise((r) => setTimeout(r, 400)); fe.select(s.id, '${top}'); await new Promise((r) => setTimeout(r, 250)); return 1; })()`);
  const bad = []; let presses = 0;
  for (const [at, step] of Z.steps.entries()) {
    if (step[0] !== 'pressNamed' || !/^Move (Forward|Backward)$/.test(step[1])) continue;
    await press(step[1] === 'Move Forward' ? 'z+' : 'z-');
    const name = Z.steps.slice(at).find((x) => x[0] === 'read')?.[1], R = Z.reads[name];
    if (!R?.btnState) continue;
    presses++;
    const ours = evalJs(S, `(() => JSON.stringify({ z: Object.fromEntries(fe.model.sections[${SEC}].blocks.map((b) => [b.id, b.layout.${view}.z])), desk: fe.model.sections[${SEC}].blocks.map((b) => b.layout.desktop.z).join(), off: ['z+', 'z-'].map((t) => document.querySelector('#block-toolbar [data-tb="' + t + '"]')?.classList.contains('is-off')) }))()`);
    const want = R.stack.map((b) => Number(b.z[zAt])), got = ids.map((id) => ours.z[id]);
    if (want.join() !== got.join() || (phone && ours.desk !== R.stack.map((b) => Number(b.z[0])).join()) || ours.off[0] !== R.btnState['Move Forward'].disabled || ours.off[1] !== R.btnState['Move Backward'].disabled) bad.push(`${name}: oracle z ${want} off ${R.btnState['Move Forward'].disabled},${R.btnState['Move Backward'].disabled}; ours z ${got} off ${ours.off}`);
  }
  total++; if (!bad.length && presses >= 4) pass++; else console.log(`DIFF ${file}, ${presses} presses: ${bad.join(' ; ')}`);
  results.push({ name: `${file}: Forward and Backward, ${presses} presses`, same: !bad.length && presses >= 4 });
}
// Offset, Rotate and Scale move the block, not its panel, open or opened again (CAP-PANELSTILL.json, CAP-PANELSTILL2.json).
{ const P = JSON.parse(readFileSync(new URL('../parity/findings/CAP-PANELSTILL.json', import.meta.url))).reads, P2 = JSON.parse(readFileSync(new URL('../parity/findings/CAP-PANELSTILL2.json', import.meta.url))).reads;
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const f = document.getElementById('site-frame'), d = () => f.contentDocument;
    fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 20, mobile: 20 }, blocks: [{ id: 'a', type: 'shape', label: 'a', fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } }] }] }); await sleep(200);
    fe.select('s', 'a'); await sleep(120); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200);
    const panel = () => { const q = document.getElementById('block-panel').getBoundingClientRect(); return [q.left, q.top]; }, blockAt = () => { const q = d().querySelector('.fe-block[data-block-id="a"]').getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map(Math.round); };
    const set = async (key, v) => { const i = document.querySelector('#block-panel input[data-design="' + key + '"]'); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); };
    const out = { start: panel(), block: blockAt(), steps: {}, moved: {} };
    for (const [name, key, v] of [['Offset X 200', 'tx', '200'], ['Offset Y 100', 'ty', '100'], ['Rotate 30', 'rotate', '30'], ['Scale X 150', 'sx', '150']]) { await set(key, v); out.steps[name] = panel(); out.moved[name] = blockAt(); }
    // Gone: hidden, or not drawn at all. Read after the Escape, then watched every 8 ms from before the block is pressed again.
    const gone = window.__panelGone = () => { const e = document.getElementById('block-panel'); return e.hidden || !e.getClientRects().length; };
    out.openBefore = !gone();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(200); out.closed = gone();
    window.__panelShown = 0; window.__panelWatch = setInterval(() => { if (!gone()) window.__panelShown++; }, 8);
    const fr = f.getBoundingClientRect(), q = d().querySelector('.fe-block[data-block-id="a"]').getBoundingClientRect(); out.press = [fr.left + q.left + q.width / 2, fr.top + q.top + q.height / 2].map(Math.round);
    return JSON.stringify(out); })()`);
  // Selected again by a real pointer press, as the oracle's select step, and the panel watched 800 ms: one that a press,
  // or a late timer, brings back is caught, not only one already up 150 ms after fe.select.
  mouse(S, 'move', ...r.press); await pause(40); mouse(S, 'down', ...r.press, { buttons: 1 }); await pause(30); mouse(S, 'up', ...r.press); await pause(800);
  Object.assign(r, evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const gone = window.__panelGone; clearInterval(window.__panelWatch);
    const out = { shownWhileSelected: window.__panelShown, closedSelected: gone(), selected: document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="a"]').dataset.isSelected === 'true' };
    document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); out.reopened = !gone(); const q = document.getElementById('block-panel').getBoundingClientRect(); out.again = [q.left, q.top];
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return JSON.stringify(out); })()`));
  r.steps.again = r.again;
  // The block's top is judged by how far each step moved it from its start read, as the oracle's moved from its own.
  const top0 = Math.round(P.start.block.box[1]);
  for (const name of ['Offset X 200', 'Offset Y 100', 'Rotate 30', 'Scale X 150']) { total++; const box = P[name].block.box.map(Math.round), still = near(r.steps[name], r.start, 1), same = r.moved[name].every((v, k) => k === 1 ? Math.abs((v - r.block[1]) - (box[1] - top0)) <= 2 : Math.abs(v - box[k]) <= 2); if (still && same) pass++; else console.log(`DIFF panel under ${name}: at ${r.start}, then ${r.steps[name]}; block ${r.moved[name]} from ${r.block}, oracle ${box} from top ${top0}`); results.push({ name: `panel stays under ${name}`, same: still && same }); }
  // The oracle's panel closed on Escape and opened again on Edit (CAP-PANELSTILL2.json's answer): a panel that never
  // closes, or one that a select alone brings back, would sit at its first place too, so both are read.
  total++; const closed = r.openBefore && r.closed && r.selected && r.closedSelected && r.shownWhileSelected === 0; if (closed) pass++; else console.log(`DIFF panel closed on Escape: open before ${r.openBefore}, gone after Escape ${r.closed}, pressed block selected ${r.selected}, gone 800 ms after ${r.closedSelected}, shown in ${r.shownWhileSelected} reads`); results.push({ name: 'panel closed on Escape, still closed when selected again', same: closed });
  // Opened again where it first opened, as the oracle's opened-again read sits from its start read.
  const oa = P2['opened again'].panelBox.box, o0 = P.start.panelBox.box, moved = [r.steps.again[0] - r.start[0], r.steps.again[1] - r.start[1]], omoved = [oa[0] - o0[0], oa[1] - o0[1]];
  total++; const again = r.reopened && near(moved, omoved, 1); if (again) pass++; else console.log(`DIFF panel opened again: shown ${r.reopened}, at ${r.steps.again}, at first ${r.start}; moved ${moved}, oracle ${omoved}`); results.push({ name: 'panel opened again beside the box', same: again });
}
// Alt+Shift+E on a selected block shows its section chrome with Edit Section focused; Escape gives the focus back (J14;
// ours, not read on the oracle: chrome-keys.js). Real key presses; Tab and Shift+Tab go round, Enter opens Edit Section.
{ const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, a = document.activeElement;
    return JSON.stringify({ card: !!document.querySelector('#section-chrome:not([hidden]) [data-sc-part="card"]'), focus: a?.dataset?.sc || (a === f ? 'frame:' + (d.activeElement?.dataset?.blockId || d.activeElement?.tagName) : a?.tagName),
      selected: d.querySelector('.fe-block[data-block-id="a"]')?.dataset.isSelected === 'true', panel: !document.getElementById('section-panel').hidden }); })()`);
  const focusBlock = `(async () => { const f = document.getElementById('site-frame'); const b = f.contentDocument.querySelector('.fe-block[data-block-id="a"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await new Promise((r) => setTimeout(r, 100)); return 1; })()`;
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
    const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
    fe.load({ version: 1, title: 't', sections: [sec('s', [shape('a')]), sec('t', [shape('b')])] }); await sleep(250); fe.select('s', 'a'); await sleep(200); return 1; })()`);
  evalJs(S, focusBlock);
  const before = read();
  browser(S, 'press', 'Alt+Shift+e'); await pause(250); const shown = read();
  browser(S, 'press', 'Tab'); await pause(80); const tab = read();
  browser(S, 'press', 'Shift+Tab'); await pause(80); const back = read();
  browser(S, 'press', 'Escape'); await pause(250); const esc = read();
  evalJs(S, focusBlock);
  browser(S, 'press', 'Alt+Shift+e'); await pause(250); browser(S, 'press', 'Enter'); await pause(250); const enter = read();
  evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`);
  const steps = [
    ['no card before', !before.card && before.selected],
    ['Alt+Shift+E shows the card, Edit Section focused', shown.card && shown.focus === 'edit' && shown.selected],
    ['Tab goes on in the chrome', tab.card && !!tab.focus && tab.focus !== 'edit' && !/^(frame|BODY)/.test(tab.focus)],
    ['Shift+Tab comes back to Edit Section', back.focus === 'edit'],
    ['Escape trims the chrome and gives the focus back to the block', !esc.card && esc.focus === 'frame:a' && esc.selected],
    ['Enter opens Edit Section', enter.panel],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF section chrome keys: ${name}: ${JSON.stringify({ before, shown, tab, back, esc, enter })}`); results.push({ name: `section chrome keys: ${name}`, same: !!ok }); }
}
await (await import('./j14-trace-moves.mjs')).run({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail}`); results.push({ name, same: !!ok }); } }); // J14: the key and drag traces by the keyboard alone
await (await import('./j14-trace-buttons.mjs')).run({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail}`); results.push({ name, same: !!ok }); } }); // J14: the toolbar-button traces by Alt+F10 and the z keys alone
await (await import('./j14-trace-resizes.mjs')).run({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail}`); results.push({ name, same: !!ok }); } }); // J14: the resize traces (J05, J09 phone) by the keyboard alone
await (await import('./j14-phone.mjs')).run({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail}`); results.push({ name, same: !!ok }); } }); // J14 for J09: the phone traces and a block added for the phone, by the keyboard alone
// A1 grid roles (grid-aria.js): roles, names and aria-selected after real keys, Mobile, Preview and page.html none (a1-grid-roles.mjs).
for (const [name, ok, read] of await (await import('./a1-grid-roles.mjs')).gridRoleRows(S)) { total++; if (ok) pass++; else console.log(`DIFF A1 grid roles: ${name}: ${JSON.stringify(read)}`); results.push({ name: `A1 grid roles: ${name}`, same: ok }); }
// With no block selected, Alt+Shift+E takes the section across the canvas middle, here a blank one no block key can
// reach: Edit Section focused; Escape leaves the focus on the canvas; Enter opens Edit Section for it (chrome-keys.js).
{ const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, a = document.activeElement, c = document.getElementById('section-chrome');
    const q = d.querySelector('section[data-section-id="e"]')?.getBoundingClientRect();
    return JSON.stringify({ card: !c.hidden && !!c.querySelector('[data-sc-part="card"]'), on: c.hidden ? null : c.dataset.key?.split('|')[0], mid: !!q && q.top <= W.innerHeight / 2 && q.bottom > W.innerHeight / 2,
      focus: c.contains(a) ? a.dataset.sc : a === f ? 'frame:' + (d.activeElement?.dataset?.blockId || d.activeElement?.tagName) : a?.tagName,
      selected: !!d.querySelector('.fe-block[data-is-selected="true"]'), panel: !document.getElementById('section-panel').hidden }); })()`);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
    const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
    fe.load({ version: 1, title: 't', sections: [sec('s', [shape('a')]), sec('r', [shape('b')]), sec('e', []), sec('t', [shape('c')]), sec('u', [shape('d')])] }); await sleep(250);
    const f = document.getElementById('site-frame'), W = f.contentWindow, q = f.contentDocument.querySelector('section[data-section-id="e"]').getBoundingClientRect();
    W.scrollTo(0, W.scrollY + q.top + q.height / 2 - W.innerHeight / 2); await sleep(250);
    fe.select('s', 'a'); await sleep(200); f.focus(); return 1; })()`);
  for (let i = 0; i < 3 && read().selected; i++) { browser(S, 'press', 'Escape'); await pause(150); }
  // The pointer goes to the top bar, which leaves every section: else the scroll puts section e under it and its hover
  // shows the chrome before and after the keys.
  const barAt = evalJs(S, `(() => { const r = document.querySelector('.bar').getBoundingClientRect(); return JSON.stringify([r.left + 40, r.top + r.height / 2]); })()`);
  mouse(S, 'move', barAt[0], barAt[1]); await pause(250);
  const before = read();
  browser(S, 'press', 'Alt+Shift+e'); await pause(250); const shown = read();
  browser(S, 'press', 'Escape'); await pause(300); const esc = read();
  browser(S, 'press', 'Alt+Shift+e'); await pause(250); browser(S, 'press', 'Enter'); await pause(250); const enter = read();
  evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`);
  const steps = [
    ['the blank section across the canvas middle, nothing selected', before.mid && !before.selected && !before.card],
    ['Alt+Shift+E shows its chrome, Edit Section focused', shown.card && shown.on === 'e' && shown.focus === 'edit' && !shown.selected],
    ['Escape leaves the focus on the canvas', /^frame:/.test(esc.focus || '') && !esc.card && !esc.selected],
    ['Enter opens Edit Section for it', enter.panel && enter.on === 'e'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF section chrome keys, none selected: ${name}: ${JSON.stringify({ before, shown, esc, enter })}`); results.push({ name: `section chrome keys, none selected: ${name}`, same: !!ok }); }
}
await (await import('./j14-rows-spacing.mjs')).run({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail}`); results.push({ name, same: !!ok }); } }); // J14: rows and spacing by keys alone
// Alt+F10 on a selected Text block focuses its toolbar's first button; ArrowRight goes to the second, ArrowLeft back, End
// to the last and ArrowRight round to the first; Escape gives the focus back to the block, still selected (J14; ours, not
// read on the oracle: bar-keys.js). Real key presses.
{ const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, a = document.activeElement, tb = document.getElementById('block-toolbar');
    const on = [...tb.querySelectorAll('button[data-tb]')].filter((b) => !b.classList.contains('is-off') && b.getClientRects().length).map((b) => b.dataset.tb);
    return JSON.stringify({ on, focus: tb.contains(a) ? a.dataset.tb : a === f ? 'frame:' + (d.activeElement?.dataset?.blockId || d.activeElement?.tagName) : a?.tagName,
      selected: d.querySelector('.fe-block[data-block-id="t"]')?.dataset.isSelected === 'true', bar: !tb.hidden }); })()`);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [{ id: 't', type: 'text', html: '<p>keys</p>', layout: { desktop: { area: [3, 2, 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] }); await sleep(250);
    fe.select('s', 't'); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="t"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const before = read();
  browser(S, 'press', 'Alt+F10'); await pause(200); const first = read();
  browser(S, 'press', 'ArrowRight'); await pause(80); const second = read();
  browser(S, 'press', 'ArrowLeft'); await pause(80); const left = read();
  browser(S, 'press', 'End'); await pause(80); const last = read();
  browser(S, 'press', 'ArrowRight'); await pause(80); const round = read();
  browser(S, 'press', 'Escape'); await pause(200); const esc = read();
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const on = first.on;
  const steps = [
    ['a selected Text with its bar, the focus on the block', before.bar && before.selected && before.focus === 'frame:t' && on.length >= 2],
    ['Alt+F10 focuses the first button', first.focus === on[0] && first.selected],
    ['ArrowRight goes to the second', second.focus === on[1]],
    ['ArrowLeft comes back to the first', left.focus === on[0]],
    ['End goes to the last', last.focus === on[on.length - 1]],
    ['ArrowRight on the last goes round to the first', round.focus === on[0]],
    ['Escape gives the focus back to the block, still selected', esc.focus === 'frame:t' && esc.selected && esc.bar],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF toolbar keys: ${name}: ${JSON.stringify({ before, first, second, left, last, round, esc })}`); results.push({ name: `toolbar keys: ${name}`, same: !!ok }); }
}
// F6 and Shift+F6 go round the editor's regions: top bar, canvas, the open panel, the block toolbar, skipping what is not
// shown (J14; ours, not read on the oracle: region-keys.js). With a Text's Edit panel open its toolbar is hidden. Real key presses.
{ const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, a = document.activeElement, tb = document.getElementById('block-toolbar'), p = document.getElementById('block-panel'), top = document.querySelector('header.bar');
    const topFirst = [...top.querySelectorAll('button:not([disabled])')].find((x) => x.getClientRects().length && !x.closest('[hidden]'));
    return JSON.stringify({ focus: tb.contains(a) ? 'tb:' + a.dataset.tb : p.contains(a) ? 'panel' : a === topFirst ? 'top:first' : top.contains(a) ? 'top:' + a.id : a === f ? 'frame:' + (d.activeElement?.dataset?.blockId || d.activeElement?.tagName) : a?.tagName,
      first: [...tb.querySelectorAll('button[data-tb]')].find((x) => !x.classList.contains('is-off') && x.getClientRects().length)?.dataset.tb, panel: !p.hidden, bar: !tb.hidden,
      said: document.querySelector('.region-say')?.textContent || '' }); })()`);
  const focusBlock = `const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="t"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100);`;
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [{ id: 't', type: 'text', html: '<p>keys</p>', layout: { desktop: { area: [3, 2, 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] }); await sleep(250);
    fe.select('s', 't'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); ${focusBlock} return 1; })()`);
  const before = read();
  const press = async (k) => { browser(S, 'press', k); await pause(200); return read(); };
  const panel = await press('F6'), top = await press('F6'), block = await press('F6'), again = await press('F6'), back = await press('Shift+F6');
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.select(null); await sleep(100); fe.select('s', 't'); await sleep(200); ${focusBlock} return 1; })()`);
  const closed = read(), bar = await press('F6'), round = await press('F6');
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const steps = [
    ['the Edit panel open, the focus on the block', before.panel && before.focus === 'frame:t'],
    ['F6 from the block: inside the block panel, read out', panel.focus === 'panel' && panel.said === 'Edit panel'],
    ['F6: the top bar\'s first button (the toolbar is hidden with the panel open)', top.focus === 'top:first' && top.said === 'Top bar'],
    ['F6: the selected block', block.focus === 'frame:t' && block.said === 'Canvas'],
    ['F6: inside the block panel again', again.focus === 'panel'],
    ['Shift+F6: back on the selected block', back.focus === 'frame:t'],
    ['the panel closed, the block selected with its toolbar', !closed.panel && closed.bar && closed.focus === 'frame:t'],
    ['F6 from the block: the toolbar\'s first button', bar.focus === 'tb:' + bar.first && bar.said === 'Block toolbar'],
    ['F6 from the toolbar: the top bar, no panel shown', round.focus === 'top:first'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF region keys: ${name}: ${JSON.stringify({ before, panel, top, block, again, back, closed, bar, round })}`); results.push({ name: `region keys: ${name}`, same: !!ok }); }
}
await (await import('./j14-add-type.mjs')).run({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF J14 add and type: ${name}: ${detail || ''}`); results.push({ name: `J14 add and type: ${name}`, same: !!ok }); } }); // Add Block and typing by the keys alone (J14)
// Download Page File gives the model as JSON; Open Page File with an edited copy shows the edit as one undo step, unsaved,
// and Cmd+Z puts the old page back; a file holding {} is refused and changes nothing (page-file.js; ours, not on the oracle).
{ const block = (html) => ({ id: 't', type: 'text', html, layout: { desktop: { area: [3, 2, 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
  const start = { version: 1, title: 'Page File Test', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [block('<p>before</p>')] }] };
  const shown = `document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="t"]')?.textContent.trim()`;
  const give = (body, name) => `const input = document.getElementById('page-file-input'), dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(body)}], '${name}', { type: 'application/json' })); input.files = dt.files; input.dispatchEvent(new Event('change')); await new Promise((r) => setTimeout(r, 400));`;
  const down = evalJs(S, `(async () => { fe.setBp('desktop'); fe.load(${JSON.stringify(start)}); await new Promise((r) => setTimeout(r, 250));
    const click = HTMLAnchorElement.prototype.click; let got = null; HTMLAnchorElement.prototype.click = function () { got = { name: this.download, href: this.href }; };
    try { document.getElementById('page-download').click(); } finally { HTMLAnchorElement.prototype.click = click; }
    const text = got ? await (await fetch(got.href)).text() : '';
    return JSON.stringify({ name: got?.name, text, model: JSON.stringify(fe.model) }); })()`);
  const edited = JSON.parse(down.text || '{}'); if (edited.sections) edited.sections[0].blocks[0].html = '<p>after</p>';
  const opened = evalJs(S, `(async () => { ${give(JSON.stringify(edited), 'edited.json')} if (!document.getElementById('exit-dialog').hidden) document.getElementById('exit-discard').click(); document.activeElement?.blur?.();
    return JSON.stringify({ shown: ${shown}, depth: fe.undoDepth, unsaved: !document.getElementById('save').disabled }); })()`);
  browser(S, 'press', 'Meta+z'); await pause(300);
  const undone = evalJs(S, `(() => JSON.stringify({ shown: ${shown}, html: fe.model.sections[0]?.blocks[0]?.html, depth: fe.undoDepth }))()`);
  const refused = evalJs(S, `(async () => { const was = JSON.stringify(fe.model), depth = fe.undoDepth; ${give('{}', 'empty.json')}
    return JSON.stringify({ same: JSON.stringify(fe.model) === was && fe.undoDepth === depth && ${shown} === 'before', note: document.getElementById('page-file-note').textContent }); })()`);
  const steps = [
    ['Download Page File names the file from the title', down.name === 'page-file-test.json'],
    ['Download Page File gives JSON equal to the model', !!down.text && JSON.stringify(JSON.parse(down.text)) === down.model],
    ['Open Page File shows the edit as one unsaved undo step', opened.shown === 'after' && opened.depth === 1 && opened.unsaved],
    ['Cmd+Z puts the old page back', undone.shown === 'before' && undone.html === '<p>before</p>' && undone.depth === 0],
    ['a file holding {} is refused with a note and the page is unchanged', refused.same && /not a page file/.test(refused.note)],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF page file: ${name}: ${JSON.stringify({ down: { name: down.name, same: down.text === down.model }, opened, undone, refused })}`); results.push({ name: `page file: ${name}`, same: !!ok }); }
}
// A .json page file dragged over the canvas shows the full-window drop layer; dropped, it opens as Open Page File does:
// the new title in the top bar, one undo step, and one Cmd+Z puts the old page back; a dropped {} changes nothing.
{ const drop = (body) => `const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelector('section.page-section'), dt = new DataTransfer();
    dt.items.add(new File([${body}], 'page-file-test.json', { type: 'application/json' }));
    const at = { bubbles: true, cancelable: true, dataTransfer: dt, clientX: 40, clientY: 40 };
    sec.dispatchEvent(new DragEvent('dragover', at)); const layer = !document.querySelector('.page-drop-layer').hidden;
    const taken = !sec.dispatchEvent(new DragEvent('drop', at)); await new Promise((r) => setTimeout(r, 400));`;
  const read = `document.querySelector('.page-name')?.textContent.trim()`;
  const dropped = evalJs(S, `(async () => { fe.setBp('desktop'); fe.load(${JSON.stringify({ version: 1, title: 'Before Drop', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [] }] })}); await new Promise((r) => setTimeout(r, 250));
    const blocks = fe.model.sections.map((s) => s.blocks.length).join(), next = JSON.parse(JSON.stringify(fe.model)); next.title = 'Dropped Page';
    ${drop('JSON.stringify(next)')} if (!document.getElementById('exit-dialog').hidden) document.getElementById('exit-discard').click(); document.activeElement?.blur?.();
    return JSON.stringify({ layer, taken, title: ${read}, depth: fe.undoDepth, blocks: fe.model.sections.map((s) => s.blocks.length).join() === blocks, unsaved: !document.getElementById('save').disabled }); })()`);
  browser(S, 'press', 'Meta+z'); await pause(300);
  const undone = evalJs(S, `(() => JSON.stringify({ title: ${read}, model: fe.model.title, depth: fe.undoDepth }))()`);
  const refused = evalJs(S, `(async () => { const was = JSON.stringify(fe.model), depth = fe.undoDepth; ${drop("'{}'")}
    return JSON.stringify({ taken, same: JSON.stringify(fe.model) === was && fe.undoDepth === depth, note: document.getElementById('page-file-note').textContent }); })()`);
  const steps = [
    ['a page file over the canvas shows the drop layer', dropped.layer],
    ['the drop opens it: the new title in the top bar, one unsaved undo step, no Image added', dropped.taken && dropped.title === 'Dropped Page' && dropped.depth === 1 && dropped.unsaved && dropped.blocks],
    ['one Cmd+Z puts the old page back', undone.title === 'Before Drop' && undone.model === 'Before Drop' && undone.depth === 0],
    ['a dropped {} is refused and the page and undo depth stay', refused.taken && refused.same && /not a page file/.test(refused.note)],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF page file drop: ${name}: ${JSON.stringify({ dropped, undone, refused })}`); results.push({ name: `page file drop: ${name}`, same: !!ok }); }
}
// Author HTML in a page file someone else made (raw-held.js; ours). The canvas is a frame of the editor's own origin, so
// a handler there would run with the editor's powers. Opened, an onerror in its HTML Code block and in its text, an
// onerror inside a frame's srcdoc in its Embed code and an ontoggle in a Video's embed code reach neither the editor's
// window nor this browser's storage. The markup still shows without its handlers, and a player frame from another site
// in Embed code still draws.
{ const L = { z: 1, justify: 'flex-start', align: 'flex-start' }, at = (d) => ({ desktop: { area: d, ...L }, mobile: { area: d, ...L } });
  const KINDS = ['code', 'text', 'embed', 'video'];
  const hit = (k) => `try{top.__feOwned=(top.__feOwned||[]).concat('${k}')}catch(e){}try{localStorage.setItem('fe-owned-${k}','1')}catch(e){}`;
  const file = { version: 1, title: 'Shared Page', sections: [{ id: 'xs', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 30 }, blocks: [
    { id: 'xc', type: 'code', html: `<h2 class="x">Hi</h2><img src="missing-x.png" alt="" onerror="${hit('code')}">`, layout: at([1, 2, 4, 10]) },
    { id: 'xt', type: 'text', html: `<p>Words</p><p><img src="missing-t.png" alt="" onerror="${hit('text')}"></p>`, layout: at([4, 2, 7, 10]) },
    { id: 'xe', type: 'embed', html: `<iframe title="Inner" srcdoc="<img src=missing-e.png onerror=&quot;${hit('embed')}&quot;>"></iframe>`, layout: at([7, 2, 10, 10]) },
    { id: 'xv', type: 'video', html: `<details open ontoggle="${hit('video')}"><summary>Clip</summary></details>`, layout: at([10, 2, 13, 10]) },
    { id: 'xy', type: 'embed', html: '<iframe src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ" width="560" height="315" title="Player" allow="fullscreen" allowfullscreen></iframe>', layout: at([13, 2, 24, 10]) },
  ] }] };
  const give = (body, name) => `const input = document.getElementById('page-file-input'), dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(body)}], '${name}', { type: 'application/json' })); input.files = dt.files; input.dispatchEvent(new Event('change'));`;
  const got = evalJs(S, `(async () => { const was = JSON.stringify(fe.model); fe.setBp('desktop'); delete window.__feOwned; for (const k of ${JSON.stringify(KINDS)}) localStorage.removeItem('fe-owned-' + k);
    ${give(JSON.stringify(file), 'shared-page.json')} await new Promise((r) => setTimeout(r, 400));
    if (!document.getElementById('exit-dialog').hidden) document.getElementById('exit-discard').click(); await new Promise((r) => setTimeout(r, 1600));
    const d = document.getElementById('site-frame').contentDocument, q = (id, s) => d.querySelector('.fe-block[data-block-id="' + id + '"] ' + s);
    const yt = q('xy', 'iframe'), box = yt?.getBoundingClientRect();
    const out = { title: fe.model.title, owned: window.__feOwned || [], kept: ${JSON.stringify(KINDS)}.filter((k) => localStorage.getItem('fe-owned-' + k)),
      h2: q('xc', 'h2.x')?.textContent ?? null, img: !!q('xc', 'img'), words: q('xt', 'p')?.textContent ?? null,
      handlers: [...d.querySelectorAll('.fe-block[data-block-id^="x"] *')].filter((e) => [...e.attributes].some((a) => /^on/i.test(a.name))).length,
      yt: yt ? { src: yt.getAttribute('src'), w: Math.round(box.width), h: Math.round(box.height) } : null };
    delete window.__feOwned; for (const k of ${JSON.stringify(KINDS)}) localStorage.removeItem('fe-owned-' + k);
    fe.load(JSON.parse(was)); await new Promise((r) => setTimeout(r, 250));
    return JSON.stringify(out); })()`);
  const r = typeof got === 'string' ? JSON.parse(got) : got;
  const safe = (k) => !r.owned.includes(k) && !r.kept.includes(k);
  const steps = [
    ['the shared page file opens', r.title === 'Shared Page'],
    ["an onerror in its HTML Code block reaches neither window.parent nor the editor's storage", safe('code')],
    ["an onerror in its text reaches neither window.parent nor the editor's storage", safe('text')],
    ["an onerror in a srcdoc frame in its Embed code reaches neither window.parent nor the editor's storage", safe('embed')],
    ["an ontoggle in a Video's embed code reaches neither window.parent nor the editor's storage", safe('video')],
    ['the HTML Code block still shows its heading and picture, and no element on the canvas keeps a handler', r.h2 === 'Hi' && r.img && r.words === 'Words' && r.handlers === 0],
    ["a video player frame from another site in Embed code still draws at the block's width", !!r.yt && r.yt.src.startsWith('https://www.youtube-nocookie.com/embed/') && r.yt.w > 100 && r.yt.h > 50],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF author HTML: ${name}: ${JSON.stringify(r)}`); results.push({ name: `author HTML: ${name}`, same: !!ok }); }
}
// The top bar's Undo and Redo name the step they would take in plain words (step-words.js), in title; aria-label stays Undo and Redo (step-labels.js;
// ours, the oracle's title is not read). A real ArrowDown moves the selected block, Cmd+Z undoes it.
{ const read = () => evalJs(S, `(() => { const u = document.getElementById('undo'), r = document.getElementById('redo');
    return JSON.stringify({ undo: u.title, redo: r.title, labels: [u.getAttribute('aria-label'), r.getAttribute('aria-label')], area: fe.model.sections[0]?.blocks[0]?.layout.desktop.area.join('/') }); })()`);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [{ id: 't', type: 'text', html: '<p>steps</p>', layout: { desktop: { area: [3, 2, 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] }); await sleep(250);
    fe.select('s', 't'); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="t"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const fresh = read();
  browser(S, 'press', 'ArrowDown'); await pause(300); const moved = read();
  browser(S, 'press', 'Meta+z'); await pause(300); const undone = read();
  const steps = [
    ['a fresh page reads plain Undo and Redo', fresh.undo === 'Undo' && fresh.redo === 'Redo'],
    ['after a move Undo names the move', moved.area === '4/2/8/8' && moved.undo === 'Undo Moved the Text "steps"' && moved.redo === 'Redo'],
    ['after Cmd+Z Redo names the move and Undo falls back', undone.area === '3/2/7/8' && undone.redo === 'Redo Moved the Text "steps"' && undone.undo === 'Undo'],
    ['aria-label stays Undo and Redo', [fresh, moved, undone].every((x) => x.labels.join() === 'Undo,Redo')],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF step names: ${name}: ${JSON.stringify({ fresh, moved, undone })}`); results.push({ name: `step names: ${name}`, same: !!ok }); }
}
// A3 and Y4: the oracle's key reads KEYS.json and KEYS2.json replayed on the demo, one row per key, and a block copied on the demo pasted on About.
await keysReplay({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail}`); results.push({ name, same: !!ok }); } });
// The Undo history's Mark box (history-marks.js; ours) takes no room while hidden: when its own flex beat the hidden
// attribute it stood over the top bar and took every press on Save (63cdffce).
{ const mk = evalJs(S, `(() => { const b = document.getElementById('history-mark'), s = document.getElementById('save').getBoundingClientRect(), h = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2); return JSON.stringify({ there: !!b, hidden: !!b && b.hidden, display: b && getComputedStyle(b).display, save: !!h && !!h.closest('#save') }); })()`);
  const ok = mk.there && mk.hidden && mk.display === 'none' && mk.save;
  total++; if (ok) pass++; else console.log(`DIFF history mark: hidden it takes no room and Save takes its press: ${JSON.stringify(mk)}`); results.push({ name: 'history mark: hidden it takes no room and Save takes its press', same: !!ok }); }
// Leaving the tab with changes Save has not kept makes the browser ask (leave-guard.js; ours): a beforeunload on the
// window is cancelled only while the page is dirty. A real ArrowDown moves the block, Cmd+Z goes back to the saved page.
{ const leaving = () => evalJs(S, `(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return JSON.stringify({ asks: e.defaultPrevented, dirty: fe.isDirty() }); })()`);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [{ id: 't', type: 'text', html: '<p>leave</p>', layout: { desktop: { area: [3, 2, 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] }); await sleep(250); return 1; })()`);
  const loaded = leaving();
  browser(S, 'click', '#save'); await pause(300); const saved = leaving();
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
    fe.select('s', 't'); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="t"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  browser(S, 'press', 'ArrowDown'); await pause(300); const moved = leaving();
  browser(S, 'press', 'Meta+z'); await pause(300); const undone = leaving();
  browser(S, 'click', '#redo'); await pause(300); const redone = leaving();
  browser(S, 'click', '#save'); await pause(300); const resaved = leaving();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`); // the next case opens a fresh editor
  const steps = [
    ['a loaded page not yet saved asks', loaded.asks && loaded.dirty],
    ['after Save it does not ask', !saved.asks && !saved.dirty],
    ['after a block move it asks', moved.asks && moved.dirty],
    ['undone back to the saved page it does not ask', !undone.asks && !undone.dirty],
    ['redone it asks, and after Save again it does not', redone.asks && !resaved.asks],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF leave question: ${name}: ${JSON.stringify({ loaded, saved, moved, undone, redone, resaved })}`); results.push({ name: `leave question: ${name}`, same: !!ok }); }
}
await (await import('./y3-exit-replay.mjs')).run({ S, add: (name, ok, seen) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${seen}`); results.push({ name, same: !!ok }); } }); // Y3: EXIT.json on ours
// Changes a closed tab left unsaved are offered back (draft-keep.js; ours): a draft of the demo with its first block one
// row down and a time, then a reload, shows a status bar with Restore and Discard. Restore puts the draft on the canvas as
// one undo step and turns Save on; Discard deletes the draft and keeps the saved page.
{ const DRAFT = 'fluid-editor:model:v2:draft';
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const plant = () => evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)), a = m.sections[0].blocks[0].layout.desktop.area; a[0]++; a[2]++; localStorage.setItem('${DRAFT}', JSON.stringify({ at: Date.now(), model: m })); return JSON.stringify(a); })()`);
  const read = () => evalJs(S, `(() => { const bar = [...document.querySelectorAll('[role=status]')].find((e) => /Unsaved changes from/.test(e.textContent)); return JSON.stringify({ bar: bar ? bar.textContent : null, buttons: bar ? [...bar.querySelectorAll('button')].map((b) => b.textContent) : [], area: fe.model.sections[0].blocks[0].layout.desktop.area, depth: fe.undoDepth, save: !document.getElementById('save').disabled, draft: localStorage.getItem('${DRAFT}') !== null }); })()`);
  const savedArea = JSON.stringify(read().area);
  const moved = JSON.stringify(plant()); // evalJs hands back the area itself; the rows compare its JSON
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const offered = read();
  browser(S, 'click', '.draft-bar button:nth-of-type(1)'); await pause(400); const restored = read();
  evalJs(S, `(() => { fe.undo(); return '1'; })()`); await pause(300); const undone = read(); // clean again, so the reload asks nothing
  plant();
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const again = read();
  browser(S, 'click', '.draft-bar button:nth-of-type(2)'); await pause(300); const discarded = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`); // the next case opens a fresh editor
  const steps = [
    ['a reload with a draft shows the bar with Restore and Discard', /^Unsaved changes from \d\d:\d\d were found/.test(offered.bar || '') && offered.buttons.join() === 'Restore,Discard' && JSON.stringify(offered.area) === savedArea],
    ['Restore puts the moved block on the canvas as one undo step, Save on', !restored.bar && JSON.stringify(restored.area) === moved && restored.depth === 1 && restored.save],
    ['Cmd+Z after Restore is the saved page and the draft goes', JSON.stringify(undone.area) === savedArea && !undone.save && !undone.draft],
    ['Discard deletes the draft and keeps the saved page', !!again.bar && !discarded.bar && !discarded.draft && JSON.stringify(discarded.area) === savedArea && discarded.depth === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF draft offer: ${name}: ${JSON.stringify({ savedArea, moved, offered, restored, undone, again, discarded })}`); results.push({ name: `draft offer: ${name}`, same: !!ok }); }
}
// Undo outlives a reload of the tab (undo-keep.js; ours): two named steps on the demo (a real ArrowDown, Cmd+D), Save and a
// reload give both back, named; one Cmd+Z takes the copy away. Save again and another tab's Save of a different model before
// the reload: the page opens as that model, and the kept steps are dropped.
{ goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => JSON.stringify({ can: fe.canUndo, depth: fe.undoDepth, blocks: fe.model.sections[0].blocks.length, title: document.getElementById('undo').title }))()`);
  const focusFirst = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const s = fe.model.sections[0], id = s.blocks[0].id; fe.select(s.id, id); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="' + id + '"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const start = read();
  await focusFirst();
  browser(S, 'press', 'ArrowDown'); await pause(300);
  browser(S, 'press', 'Meta+d'); await pause(400); const made = read();
  browser(S, 'click', '#save'); await pause(300);
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800); const back = read();
  evalJs(S, `(() => { document.getElementById('site-frame').focus(); return 1; })()`);
  browser(S, 'press', 'Meta+z'); await pause(400); const undone = read();
  browser(S, 'click', '#save'); await pause(300);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); m.sections[0].blocks[0].layout.desktop.area[1]++; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 1; })()`);
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800); const other = read();
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return '1'; })()`); // the next case opens a fresh editor
  const steps = [
    ['two named steps are made', start.depth === 0 && made.depth === 2 && made.blocks === start.blocks + 1],
    ['after Save and a reload Undo is on with both steps, the top one named', back.can && back.depth === 2 && back.blocks === made.blocks && back.title !== 'Undo'],
    ['one Cmd+Z takes the copy away', undone.depth === 1 && undone.blocks === start.blocks],
    ['a page another tab saved since opens with no kept steps', other.depth === 0 && !other.can],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF undo after reload: ${name}: ${JSON.stringify({ start, made, back, undone, other })}`); results.push({ name: `undo after reload: ${name}`, same: !!ok }); }
}
for (const [name, ok, detail] of await (await import('./y3-save-conflict.mjs')).default(S, BASE)) { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail}`); results.push({ name, same: !!ok }); } // Y3 revision conflicts
}
// Redo outlives a reload too (undo-keep.js; ours): three named steps, Cmd+Z twice, Save (the page saved as the one step
// left) and a reload: Undo has the one step, Redo the two, named; Cmd+Shift+Z twice gives the third step's page. A right
// press on Undo draws 'Before reload' above the kept rows; a step made now is listed above the divider.
if (part('undo-keep')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const pick = () => (evalJs(S, `(() => { const s = fe.model.sections.find((x) => x.blocks.some((b) => b.type === 'text')), b = s.blocks.find((x) => x.type === 'text');
    fe.normalize(s.id); fe.select(s.id, b.id); return JSON.stringify({ json: JSON.stringify(fe.model), bid: b.id }); })()`));
  const keys = (list) => evalJs(S, `(async () => { const key = (o) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...o })); return new Promise((r) => setTimeout(r, 200)); };
    for (const o of ${JSON.stringify(list)}) await key(o); return '1'; })()`);
  const read = () => (evalJs(S, `(() => { const m = document.getElementById('undo-history'), r = document.getElementById('redo');
    return JSON.stringify({ depth: fe.undoDepth, redoOn: !r.disabled, redoTitle: r.title, json: JSON.stringify(fe.model), open: !!m && !m.hidden,
      menu: m ? [...m.children].filter((c) => !c.matches('.undo-filter')).map((c) => c.getAttribute('role') === 'separator' ? '|' + c.textContent.trim() : c.textContent.trim()) : [] }); })()`));
  const start = pick();
  const z = { key: 'z', code: 'KeyZ', metaKey: true }, shiftZ = { key: 'Z', code: 'KeyZ', metaKey: true, shiftKey: true };
  keys([{ key: 'ArrowDown', code: 'ArrowDown' }, { key: 'd', code: 'KeyD', metaKey: true }, { key: 'H', code: 'KeyH', metaKey: true, shiftKey: true }]);
  const made = read();
  keys([z, z]); await pause(200);
  evalJs(S, `(() => { document.getElementById('save').click(); return '1'; })()`); await pause(300);
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800); const back = read();
  keys([shiftZ, shiftZ]); await pause(200); const redone = read();
  const right = () => evalJs(S, `(() => { document.getElementById('undo').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return '1'; })()`);
  right(); await pause(150); const listed = read();
  evalJs(S, `(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); return '1'; })()`); await pause(100);
  pick(); keys([{ key: 'ArrowDown', code: 'ArrowDown' }]); await pause(200);
  right(); await pause(150); const newer = read();
  evalJs(S, `(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const kept = ['Hid on desktop with Cmd+Shift+H', 'Duplicated a block'];
  const steps = [
    ['three named steps are made', made.depth === 3 && made.json !== start.json],
    ['after two Cmd+Z, Save and a reload Undo has one step and Redo the next, named', back.depth === 1 && back.redoOn && back.redoTitle === 'Redo Duplicated a block'],
    ['Cmd+Shift+Z twice gives the third step\'s page', redone.depth === 3 && redone.json === made.json && !redone.redoOn],
    ['a right press on Undo draws Before reload above the kept rows', listed.open && listed.menu.length === 4 && listed.menu[0] === '|Before reload' && listed.menu[1] === kept[0] && listed.menu[2] === kept[1] && listed.menu[3].startsWith('Moved the Text')],
    ['a step made after the reload is listed above the divider', newer.open && newer.menu.length === 5 && newer.menu[0].startsWith('Moved the Text') && newer.menu[1] === '|Before reload' && newer.menu[2] === kept[0]],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF redo after reload: ${name}: ${JSON.stringify({ start: start.bid, made: { ...made, json: 0 }, back: { ...back, json: 0 }, redone: { ...redone, json: redone.json === made.json }, listed: { ...listed, json: 0 }, newer: { ...newer, json: 0 } })}`); results.push({ name: `redo after reload: ${name}`, same: !!ok }); }
}
// The editor reopens in the view it was left in (model-key.js; ours, the oracle keeps its view per session): a real press
// on Mobile, then a reload, opens Mobile with the phone-wide frame; a stored 'x' opens Desktop.
if (on) { goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const m = document.getElementById('bp-mobile'); return JSON.stringify({ bp: fe.bp, pressed: m.classList.contains('is-on') && m.getAttribute('aria-checked') === 'true', stage: document.getElementById('stage').classList.contains('is-mobile'), frame: Math.round(document.getElementById('site-frame').getBoundingClientRect().width) }); })()`);
  const before = read();
  browser(S, 'click', '#bp-mobile'); await pause(500);
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const kept = read();
  evalJs(S, `(() => { localStorage.setItem('fluid-editor:view:v1', 'x'); return '1'; })()`);
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const odd = read();
  evalJs(S, `(() => { localStorage.removeItem('fluid-editor:view:v1'); return '1'; })()`);
  const steps = [
    ['a fresh visit opens Desktop', before.bp === 'desktop' && !before.pressed && !before.stage],
    ['after Mobile and a reload, Mobile is pressed and the frame is phone wide', kept.bp === 'mobile' && kept.pressed && kept.stage && kept.frame === 428],
    ["a stored 'x' opens Desktop", odd.bp === 'desktop' && !odd.pressed && !odd.stage && odd.frame > 428],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF view on reload: ${name}: ${JSON.stringify({ before, kept, odd })}`); results.push({ name: `view on reload: ${name}`, same: !!ok }); }
}
// A reload reopens the place the tab was left at (reload-place.js; ours): on the demo the canvas scrolled to the fourth
// section, a block there selected with its Edit panel on Design; a reload selects the same block, the panel on Design and
// the section's top within 40 px of where it was. A fresh visit (not a reload) opens with nothing selected. No fourth section fails.
if (part('reload-place')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const bp = document.getElementById('block-panel'), s = fe.model.sections[3], f = document.getElementById('site-frame');
    const q = s && f.contentDocument.querySelector('section[data-section-id="' + s.id + '"]');
    return JSON.stringify({ sel: fe.sel, panel: !bp.hidden, tab: bp.hidden ? null : bp.querySelector('[data-btab].is-on')?.dataset.btab ?? null, top: q ? Math.round(q.getBoundingClientRect().top) : null }); })()`);
  const picked = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); fe.select(null);
    const s = fe.model.sections[3], b = s?.blocks[0]; if (!b) return JSON.stringify(null);
    const w = document.getElementById('site-frame').contentWindow, q = w.document.querySelector('section[data-section-id="' + s.id + '"]');
    w.scrollTo({ top: w.scrollY + q.getBoundingClientRect().top - 80, behavior: 'instant' }); await sleep(400);
    fe.select(s.id, b.id); await sleep(250); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300);
    document.querySelector('#block-panel [data-btab="Design"]')?.click(); await sleep(300); return JSON.stringify({ sid: s.id, bid: b.id }); })()`);
  const before = read();
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(1000);
  const back = read();
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(1000);
  const fresh = read();
  const same = (x) => !!picked && x.sel?.sid === picked.sid && x.sel?.bid === picked.bid;
  const steps = [
    ['a block of the fourth section is selected, its Edit panel on Design, the section in view', same(before) && before.panel && before.tab === 'Design' && before.top != null && before.top > 0 && before.top < 1000],
    ['after a reload the same block is selected with its panel on Design', same(back) && back.panel && back.tab === 'Design'],
    ["after a reload the fourth section's top is within 40 px of where it was", back.top != null && before.top != null && Math.abs(back.top - before.top) <= 40],
    ['a fresh visit opens with nothing selected and no panel', !fresh.sel && !fresh.panel],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF reload place: ${name}: ${JSON.stringify({ picked, before, back, fresh })}`); results.push({ name: `reload place: ${name}`, same: !!ok }); }
}
// The Mobile view's width chip (phone-width.js; ours): it reads '428 px' over a 428-wide frame; picking 375 draws the frame
// 375 wide and a phone block on columns 2 to 10 spans the frame's content (its width less 6vw each side), with the page and
// the undo list untouched; Desktop hides the chip. No phone block on 2 to 10 fails the case.
if (on) { goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { window.pwModel = JSON.stringify(fe.model); return '1'; })()`);
  const read = () => evalJs(S, `(() => { const box = document.querySelector('.phone-width'), d = document.getElementById('site-frame').contentDocument;
    const b = fe.model.sections.flatMap((s) => s.blocks).find((x) => { const a = x.layout?.mobile?.area; return a && a[1] === 2 && a[3] === 10 && !x.layout.mobile.hidden; });
    const el = b && d.querySelector('.fe-block[data-block-id="' + b.id + '"]');
    return JSON.stringify({ shown: !!box && !box.hidden && box.offsetWidth > 0, chip: box ? box.querySelector('.pw-chip').textContent : null,
      frame: Math.round(document.getElementById('site-frame').getBoundingClientRect().width),
      block: el ? Math.round(el.getBoundingClientRect().width) : null, content: Math.round(d.documentElement.clientWidth * 0.88),
      same: JSON.stringify(fe.model) === window.pwModel, depth: fe.undoDepth }); })()`);
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-width:v1'); fe.setBp('mobile'); return '1'; })()`); await pause(500);
  const phone = read();
  browser(S, 'click', '.phone-width .pw-chip'); await pause(200);
  browser(S, 'click', '.pw-list [data-w="375"]'); await pause(600);
  const small = read();
  evalJs(S, `(() => { fe.setBp('desktop'); return '1'; })()`); await pause(400);
  const desk = read();
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-width:v1'); localStorage.removeItem('fluid-editor:view:v1'); return '1'; })()`);
  const steps = [
    ["on the phone the chip reads '428 px' over a 428-wide frame", phone.shown && phone.chip === '428 px' && phone.frame === 428],
    ['picking 375 draws the frame 375 wide', small.chip === '375 px' && small.frame === 375],
    ['a phone block on 2 to 10 is as wide as the frame content', small.block != null && Math.abs(small.block - small.content) <= 1],
    ['the page is unchanged and there is no undo step', small.same && small.depth === 0],
    ['Desktop hides the chip', !desk.shown && desk.frame > 428],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone width: ${name}: ${JSON.stringify({ phone, small, desk })}`); results.push({ name: `phone width: ${name}`, same: !!ok }); }
}
// Preview's Rotate (preview-device.js; ours): on the phone at 390, Preview keeps the chip reading '390 px'; Rotate draws
// the frame 844 wide inside (390's height), Rotate again 390; leaving Preview draws it 390 and Rotate is not shown.
if (on) { goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const box = document.querySelector('.phone-width'), r = document.querySelector('.pd-rotate');
    return JSON.stringify({ shown: !!box && !box.hidden && box.offsetWidth > 0, chip: box ? box.querySelector('.pw-chip').textContent : null,
      inner: document.getElementById('site-frame').contentWindow.innerWidth, rotate: !!r && r.offsetWidth > 0 }); })()`);
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-width:v1'); fe.setBp('mobile'); return '1'; })()`); await pause(500);
  browser(S, 'click', '.phone-width .pw-chip'); await pause(200);
  browser(S, 'click', '.pw-list [data-w="390"]'); await pause(600);
  browser(S, 'click', '#preview'); await pause(500);
  const shown = read();
  browser(S, 'click', '.pd-rotate'); await pause(500);
  const turned = read();
  browser(S, 'click', '.pd-rotate'); await pause(500);
  const upright = read();
  browser(S, 'click', '#preview'); await pause(500);
  const left = read();
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-width:v1'); fe.setBp('desktop'); localStorage.removeItem('fluid-editor:view:v1'); return '1'; })()`);
  const steps = [
    ["Preview shows the chip reading '390 px' and Rotate", shown.shown && shown.chip === '390 px' && shown.rotate && shown.inner === 390],
    ['Rotate draws the frame 844 wide inside', turned.inner === 844],
    ['Rotate again draws it 390', upright.inner === 390],
    ['leaving Preview draws it 390 and hides Rotate', left.inner === 390 && !left.rotate && left.shown],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF preview rotate: ${name}: ${JSON.stringify({ shown, turned, upright, left })}`); results.push({ name: `preview rotate: ${name}`, same: !!ok }); }
}
// The Desktop view's width chip (desk-width.js; ours): picking 1024 draws the frame 1024 wide inside, a selected block's
// toolbar stands over the block (4 px in, as toolbarPosition puts it) within 2 px when it clears Layers, and a real ArrowRight moves the block one
// column; Fit fills the stage again; the Mobile view hides the chip. A stage narrower than 1024 fails the case.
if (on) { goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const box = document.querySelector('.desk-width'), f = document.getElementById('site-frame'), st = document.querySelector('.stage');
    const fr = f.getBoundingClientRect(), b = f.contentDocument.querySelector('.fe-block[data-block-id="dw"]'), tb = document.getElementById('block-toolbar');
    const bq = b && b.getBoundingClientRect(), tq = tb.getBoundingClientRect();
    return JSON.stringify({ shown: !!box && !box.hidden && box.offsetWidth > 0, chip: box ? box.querySelector('.pw-chip').textContent : null,
      inner: f.contentWindow.innerWidth, frame: Math.round(fr.width), stage: st.clientWidth,
      bar: bq && !tb.hidden ? Math.round((tq.left - fr.left - bq.left - 4) * 10) / 10 : null,
      area: fe.model.sections[0]?.blocks[0]?.layout.desktop.area.join('/') }); })()`);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); sessionStorage.removeItem('fluid-editor:desk-width:v1'); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [{ id: 'dw', type: 'text', html: '<p>width</p>', layout: { desktop: { area: [3, 4, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] }); await sleep(250); return 1; })()`);
  const fit = read();
  browser(S, 'click', '.desk-width .pw-chip'); await pause(200);
  browser(S, 'click', '.desk-width .pw-list [data-w="1024"]'); await pause(600);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
    fe.select('s', 'dw'); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="dw"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const small = read();
  browser(S, 'press', 'ArrowRight'); await pause(300); const moved = read();
  browser(S, 'click', '.desk-width .pw-chip'); await pause(200);
  browser(S, 'click', '.desk-width .pw-list [data-w="0"]'); await pause(600);
  const back = read();
  evalJs(S, `(() => { fe.setBp('mobile'); return '1'; })()`); await pause(400);
  const phone = read();
  evalJs(S, `(() => { fe.setBp('desktop'); sessionStorage.removeItem('fluid-editor:desk-width:v1'); localStorage.removeItem('fluid-editor:view:v1'); return '1'; })()`);
  const steps = [
    ["on Desktop the chip reads 'Fit to window' over a frame as wide as the stage", fit.shown && fit.chip === 'Fit to window' && fit.stage >= 1024 && Math.abs(fit.frame - fit.stage) <= 1],
    ['picking 1024 draws the frame 1024 wide inside', small.chip === '1024 px' && small.inner === 1024],
    ["the selected block's toolbar stands over the block within 2 px", small.bar != null && Math.abs(small.bar) <= 2],
    ['a real ArrowRight moves the block one column', small.area === '3/4/7/10' && moved.area === '3/5/7/11'],
    ['Fit fills the stage again', back.chip === 'Fit to window' && Math.abs(back.frame - back.stage) <= 1],
    ['the Mobile view hides the chip', !phone.shown],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF desk width: ${name}: ${JSON.stringify({ fit, small, moved, back, phone })}`); results.push({ name: `desk width: ${name}`, same: !!ok }); }
}
// The fold line (phone-width.js; ours): on the phone at 375 the stage holds one .fold-line 667 px below the page's top, at
// 428 926; the list's 'Show first screen' switch off leaves none, and on again Preview leaves none either.
if (on) { goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), all = document.querySelectorAll('.fold-line');
    const top = all.length === 1 ? Math.round(all[0].getBoundingClientRect().top - f.getBoundingClientRect().top + f.contentWindow.scrollY) : null;
    return JSON.stringify({ n: all.length, top, hidden: all.length === 1 ? all[0].closest('[aria-hidden="true"]') !== null : null }); })()`);
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-width:v1'); sessionStorage.removeItem('fluid-editor:fold-line:v1'); fe.setBp('mobile'); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); return '1'; })()`); await pause(500);
  browser(S, 'click', '.phone-width .pw-chip'); await pause(200);
  browser(S, 'click', '.pw-list [data-w="375"]'); await pause(600);
  const small = read();
  browser(S, 'click', '.phone-width .pw-chip'); await pause(200);
  browser(S, 'click', '.pw-list [data-w="428"]'); await pause(600);
  const big = read();
  browser(S, 'click', '.phone-width .pw-chip'); await pause(200);
  browser(S, 'click', '.pw-list .pw-fold'); await pause(300);
  const off = read();
  browser(S, 'click', '.pw-list .pw-fold'); await pause(300);
  const back = read();
  browser(S, 'click', '#preview'); await pause(500);
  const preview = read();
  browser(S, 'click', '#preview'); await pause(300);
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-width:v1'); sessionStorage.removeItem('fluid-editor:fold-line:v1'); fe.setBp('desktop'); localStorage.removeItem('fluid-editor:view:v1'); return '1'; })()`);
  const steps = [
    ['at 375 one fold line sits 667 px down the page, hidden from screen readers', small.n === 1 && small.top === 667 && small.hidden],
    ['at 428 it sits 926 px down', big.n === 1 && big.top === 926],
    ["'Show first screen' off leaves no fold line", off.n === 0],
    ['Preview leaves no fold line', back.n === 1 && preview.n === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF fold line: ${name}: ${JSON.stringify({ small, big, off, back, preview })}`); results.push({ name: `fold line: ${name}`, same: !!ok }); }
}
// Phone peek (phone-peek.js; ours): on in the developer menu, a block selected in the demo's second section draws that
// section in the peek's frame, 375 wide inside; a real ArrowRight moves the block and the peek draws again with the block on
// its phone area; the Mobile view hides the peek. A demo without a second section fails the case.
if (on) { goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-peek:v1'); fe.setBp('desktop'); document.getElementById('phone-peek-toggle').click(); return '1'; })()`); await pause(600);
  const read = () => evalJs(S, `(() => { const box = document.querySelector('.phone-peek'), f = box && box.querySelector('iframe'), d = f && f.contentDocument, s = fe.model.sections[1];
    const b = s && s.blocks[0], el = b && d && d.querySelector('.fe-block[data-block-id="' + b.id + '"]'), cs = el && f.contentWindow.getComputedStyle(el);
    return JSON.stringify({ shown: !!box && !box.hidden && box.offsetWidth > 0, column: box ? Math.round(box.getBoundingClientRect().width) : null, hidden: box?.getAttribute('aria-hidden'),
      sid: s?.id, inFrame: !!(d && s && d.querySelector('section[data-section-id="' + s.id + '"]')), inner: f ? f.contentWindow.innerWidth : null, draws: Number(box?.dataset.draws || 0),
      desk: b ? b.layout.desktop.area : null, phone: b ? b.layout.mobile.area : null, peek: cs ? [cs.gridRowStart, cs.gridColumnStart, cs.gridRowEnd, cs.gridColumnEnd].map(Number) : null }); })()`);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const s = fe.model.sections[1], id = s.blocks[0].id; fe.select(s.id, id); await sleep(300);
    const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="' + id + '"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const picked = read();
  browser(S, 'press', 'ArrowRight'); await pause(500);
  const moved = read();
  evalJs(S, `(() => { fe.setBp('mobile'); return '1'; })()`); await pause(500);
  const phone = read();
  evalJs(S, `(() => { fe.setBp('desktop'); sessionStorage.removeItem('fluid-editor:phone-peek:v1'); localStorage.clear(); return '1'; })()`);
  const same = (a, b) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
  const steps = [
    ['on, the peek is a 200-wide column hidden from assistive tech', picked.shown && picked.column === 200 && picked.hidden === 'true'],
    ["the selected block's section is in the peek, drawn 375 wide inside", !!picked.sid && picked.inFrame && picked.inner === 375],
    ['the peek draws the block on its phone area', same(picked.peek, picked.phone)],
    ['a real ArrowRight moves the block and the peek draws again on its phone area', !same(moved.desk, picked.desk) && moved.draws > picked.draws && same(moved.peek, moved.phone)],
    ['the Mobile view hides the peek', !phone.shown],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone peek: ${name}: ${JSON.stringify({ picked, moved, phone })}`); results.push({ name: `phone peek: ${name}`, same: !!ok }); }
}
// Phone peek, the whole page (phone-peek.js; ours): a block selected in the demo's third section, the peek holds every
// shown section and one .peek-ring, on that block at its phone area; the canvas at its top brings the peek's first section
// into its view; a real press on the block's place in the peek opens the Mobile view with that block selected.
if (on) { goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-peek:v1'); fe.setBp('desktop'); document.getElementById('phone-peek-toggle').click(); return '1'; })()`); await pause(600);
  const pick = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const s = fe.model.sections[2], b = s && s.blocks.find((x) => !x.layout.mobile.hidden);
    if (!b) return JSON.stringify({}); fe.select(s.id, b.id); await sleep(300);
    const f = document.getElementById('site-frame'); f.contentDocument.querySelector('.fe-block[data-block-id="' + b.id + '"]').scrollIntoView({ block: 'center' }); await sleep(500);
    return JSON.stringify({ sid: s.id, bid: b.id }); })()`);
  const read = () => evalJs(S, `(() => { const box = document.querySelector('.phone-peek'), f = box && box.querySelector('iframe'), d = f && f.contentDocument, k = 200 / 375;
    const rings = d ? [...d.querySelectorAll('.peek-ring')] : [], ring = rings[0], cs = ring && f.contentWindow.getComputedStyle(ring), b = ${JSON.stringify(pick.bid || '')};
    const blk = b && d && d.querySelector('.fe-block[data-block-id="' + b + '"]'), q = blk && blk.getBoundingClientRect(), fr = f && f.getBoundingClientRect(), br = box && box.getBoundingClientRect();
    const first = d && d.querySelector('#page > section'), fq = first && first.getBoundingClientRect(), H = f ? f.contentWindow.innerHeight : 0;
    return JSON.stringify({ ids: d ? [...d.querySelectorAll('#page > section[data-section-id]')].map((x) => x.dataset.sectionId) : [], shown: fe.model.sections.filter((x) => !x.hidden).map((x) => x.id),
      rings: rings.length, ringId: ring?.dataset.blockId || null, ringArea: cs ? [cs.gridRowStart, cs.gridColumnStart, cs.gridRowEnd, cs.gridColumnEnd].map(Number) : null,
      phone: b ? (fe.model.sections.flatMap((x) => x.blocks).find((x) => x.id === b) || {}).layout?.mobile.area : null,
      firstInView: !!fq && fq.bottom > 0 && fq.top < H,
      at: q && fr ? [Math.round(fr.left + (q.left + q.width / 2) * k), Math.round(Math.max(br.top + 4, Math.min(br.bottom - 4, fr.top + (q.top + q.height / 2) * k)))] : null }); })()`);
  const ringed = read();
  evalJs(S, `(() => { document.getElementById('site-frame').contentWindow.scrollTo(0, 0); return '1'; })()`); await pause(500);
  const top = read();
  evalJs(S, `(() => { const b = ${JSON.stringify(pick.bid || '')}, el = b && document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + b + '"]'); el?.scrollIntoView({ block: 'center' }); fe.select(null); return '1'; })()`); await pause(500);
  const back = read();
  if (back.at) { mouse(S, 'move', ...back.at); await pause(40); mouse(S, 'down', ...back.at, { buttons: 1 }); await pause(30); mouse(S, 'up', ...back.at); await pause(600); }
  const opened = evalJs(S, `(() => JSON.stringify({ bp: fe.bp, sel: fe.sel ? fe.sel.bid : null }))()`);
  evalJs(S, `(() => { fe.setBp('desktop'); fe.select(null); sessionStorage.removeItem('fluid-editor:phone-peek:v1'); localStorage.clear(); return '1'; })()`);
  const same = (a, b) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
  const steps = [
    ['the peek frame holds every shown section of the demo, in order', ringed.shown.length > 2 && same(ringed.ids, ringed.shown)],
    ["one .peek-ring, on the selected block at its phone area", !!pick.bid && ringed.rings === 1 && ringed.ringId === pick.bid && same(ringed.ringArea, ringed.phone)],
    ["the canvas at its top brings the peek's first section into its view", top.firstInView],
    ["a press on the block's place in the peek opens the Mobile view with that block selected", !!back.at && opened.bp === 'mobile' && opened.sel === pick.bid],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone peek page: ${name}: ${JSON.stringify({ pick, ringed, top, back, opened })}`); results.push({ name: `phone peek page: ${name}`, same: !!ok }); }
}
// The published phone menu (J14, ours): opening it puts the focus on its first link, Tab goes round its links and the
// Close Menu button while open, and Escape gives the focus back to the button.
if (on) { viewport(S, 375, 812); goto(S, `${BASE}/page.html`); await pause(1500);
  const at = () => evalJs(S, `(() => { const a = document.activeElement, r = [...document.querySelectorAll('#header .header-nav a, #header .header-actions a')];
    return JSON.stringify({ open: document.getElementById('header').classList.contains('is-menu-open'), burger: !!a?.matches('.header-burger'), link: r.indexOf(a), last: r.length - 1 }); })()`);
  browser(S, 'click', '.header-burger'); await pause(200);
  const opened = at();
  browser(S, 'press', 'Shift+Tab'); await pause(100);
  const back = at();
  browser(S, 'press', 'Tab'); await pause(100);
  const round = at();
  evalJs(S, `(() => { const r = document.querySelectorAll('#header .header-nav a, #header .header-actions a'); r[r.length - 1].focus(); return '1'; })()`);
  browser(S, 'press', 'Tab'); await pause(100);
  const fromLast = at();
  browser(S, 'press', 'Escape'); await pause(100);
  const esc = at();
  const steps = [
    ['opening puts the focus on the first nav link', opened.open && opened.link === 0 && opened.last > 0],
    ['Shift+Tab from the first link lands on the button', back.open && back.burger],
    ['Tab from the button goes round to the first link', round.open && round.link === 0],
    ['Tab from the last link lands on the button', fromLast.open && fromLast.burger],
    ['Escape closes and gives the focus to the button', !esc.open && esc.burger],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone menu: ${name}: ${JSON.stringify({ opened, back, round, fromLast, esc })}`); results.push({ name: `phone menu: ${name}`, same: !!ok }); }
}
// The phone menu as a panel (header-menu.js, ours): open, the root's overflow is hidden and a wheel leaves scrollY; a real
// press at the bottom of the screen closes it, the focus on the button named Open Menu and the root's overflow as it was;
// closed, the same wheel scrolls. One frame after a press the panel is still sliding, and under reduced motion it is full.
if (on) { viewport(S, 375, 812); goto(S, `${BASE}/page.html`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(800);
  const at = () => evalJs(S, `(() => { const h = document.getElementById('header'), a = document.activeElement, r = document.documentElement;
    return JSON.stringify({ open: h.classList.contains('is-menu-open'), burger: !!a?.matches('.header-burger'), label: a?.getAttribute('aria-label'), overflow: getComputedStyle(r).overflow, inline: r.style.overflow, y: Math.round(scrollY) }); })()`);
  const before = at();
  browser(S, 'click', '.header-burger'); await pause(400);
  const opened = at();
  wheel(S, 187, 600, 300); await pause(500);
  const wheeled = at();
  mouse(S, 'move', 187, 800); await pause(40); mouse(S, 'down', 187, 800, { buttons: 1 }); await pause(30); mouse(S, 'up', 187, 800); await pause(300);
  const outside = at();
  wheel(S, 187, 600, 300); await pause(500);
  const free = at();
  evalJs(S, `(() => { scrollTo({ top: 0, behavior: 'instant' }); return '1'; })()`); await pause(200);
  const frame = `(async () => { const h = document.getElementById('header'), b = h.querySelector('.header-burger'); b.click(); await new Promise((res) => requestAnimationFrame(res));
    const out = { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, h: h.getBoundingClientRect().height, full: h.querySelector('.header-inner').getBoundingClientRect().height }; b.click(); return JSON.stringify(out); })()`;
  const moving = (evalJs(S, frame));
  const calm = String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }], js: frame })) : null;
  const steps = [
    ['open, the header has is-menu-open and the root is overflow hidden', !before.open && opened.open && opened.overflow === 'hidden' && before.overflow !== 'hidden'],
    ['a wheel of 300 over the open menu leaves scrollY', wheeled.open && wheeled.y === opened.y],
    ['a press outside closes it, the focus on Open Menu, the root as it was', !outside.open && outside.burger && outside.label === 'Open Menu' && outside.inline === before.inline && outside.overflow === before.overflow],
    ['closed, the same wheel scrolls the page', !free.open && free.y > outside.y],
    ['one frame after a press the panel is still sliding', !moving.reduced && moving.h < moving.full - 1],
    ['under reduced motion the panel is at its full height one frame after the press (headless Chrome only)', !!calm?.reduced && Math.abs(calm.h - calm.full) < 1],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone menu panel: ${name}: ${JSON.stringify({ before, opened, wheeled, outside, free, moving, calm })}`); results.push({ name: `phone menu panel: ${name}`, same: !!ok }); }
}
// The published header collapses when its row does not fit (header-fit.js, ours): the demo header stays open at 1000 and
// collapses at 816 (the read floor, 817); a saved page whose header has eight nav links stays open at 1000 with the
// links that do not fit, the last one among them, under More (header-more.js) and no nav link past the window's right
// edge, shows all eight with no More at 1900, and collapses at 816 with every link back in the nav.
if (on) { const KEY = 'fluid-editor:model:v2';
  const read = () => evalJs(S, `(() => { const h = document.getElementById('header'), b = h.querySelector('.header-burger');
    return JSON.stringify({ collapsed: h.classList.contains('is-collapsed'), burger: getComputedStyle(b).display !== 'none', w: innerWidth,
      right: Math.max(0, ...[...h.querySelectorAll('.header-nav a')].map((a) => a.getBoundingClientRect().right)), links: h.querySelectorAll('.header-nav a').length,
      more: [...h.querySelectorAll('.header-more-menu a')].map((a) => a.textContent), moreShown: !!h.querySelector('.header-more:not([hidden])') && getComputedStyle(h.querySelector('.header-more')).display !== 'none' }); })()`);
  const open = async (url, w) => { viewport(S, w, 900); goto(S, url); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(800); return read(); };
  const demoWide = await open(`${BASE}/page.html`, 1000);
  const demoFloor = await open(`${BASE}/page.html`, 816);
  const labels = ['Our Services', 'About Us', 'Contact Us', 'Selected Work', 'Studio Journal', 'Online Shop', 'Upcoming Events', 'Press and Media Kit'];
  const page = { version: 1, title: 'Long Header', header: { title: 'Long Header', nav: labels.map((label) => ({ label, href: `/${label.toLowerCase().replace(/ /g, '-')}` })), actions: [{ label: 'Login' }] },
    sections: [{ id: 's0', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 },
      blocks: [{ id: 't0', type: 'text', html: '<h2>Eight links</h2>', layout: { desktop: { area: [3, 2, 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] };
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  const eightNarrow = await open(`${BASE}/page.html?saved`, 1000);
  viewport(S, 1900, 900); await pause(800);
  const eightWide = read();
  viewport(S, 816, 900); await pause(800);
  const eightFloor = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the demo header at 1000 wide is not collapsed', !demoWide.collapsed],
    ['the demo header at 816 wide is collapsed (the read floor)', demoFloor.collapsed && demoFloor.burger],
    ['eight nav links at 1000 wide: not collapsed, More shown holding the last links, no nav link past the right edge', eightNarrow.links === 8 && !eightNarrow.collapsed && !eightNarrow.burger && eightNarrow.moreShown && eightNarrow.more.length > 0 && eightNarrow.more.length < 8 && eightNarrow.more.at(-1) === 'Press and Media Kit' && eightNarrow.right <= eightNarrow.w],
    ['widened to 1900 it is not collapsed and More is gone', eightWide.links === 8 && !eightWide.collapsed && !eightWide.burger && !eightWide.moreShown && eightWide.more.length === 0 && eightWide.right <= eightWide.w],
    ['narrowed to 816 it is collapsed with every link back in the nav', eightFloor.links === 8 && eightFloor.collapsed && eightFloor.burger && eightFloor.more.length === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF header fit: ${name}: ${JSON.stringify({ demoWide, demoFloor, eightNarrow, eightWide, eightFloor })}`); results.push({ name: `header fit: ${name}`, same: !!ok }); }
}
// The page name opens the Pages menu and Rename Page renames the page: scripts/cases/chrome-check/title-rename.mjs.
// Page Settings (page-settings.js, ours): the Pages menu's last row opens a dialog named Page Settings; its Description's
// placeholder is the description the page uses today; typing counts against 160 and shows in the search preview; Save keeps
// the text as the model's description, and the saved page.html carries it as its meta description; one undo takes it away.
// A second open with Escape keeps nothing.
if (part('page-settings')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const TEXT = 'A short page about Fluid Engine.';
  const open = async () => { browser(S, 'click', '#pages-toggle'); await pause(200); browser(S, 'click', '#page-list [data-settings]'); await pause(300); };
  const read = () => evalJs(S, `(async () => { const { pageDescription } = await import('./src/render.js'); const g = [...document.querySelectorAll('[role=dialog][aria-labelledby]')].find((x) => !x.hidden && x.getClientRects().length), d = g?.querySelector('textarea');
    const name = g ? document.getElementById(g.getAttribute('aria-labelledby'))?.textContent.trim() : null;
    return JSON.stringify({ dialog: !!g, name, placeholder: d ? d.placeholder : null, auto: pageDescription({ ...fe.model, description: '' }), count: g?.querySelector('.ps-count')?.textContent ?? null,
      preview: g?.querySelector('.ps-p-desc')?.textContent ?? null, description: fe.model.description ?? null, title: fe.model.title }); })()`);
  await open();
  const opened = read();
  evalJs(S, `(() => { const d = document.querySelector('.page-settings .ps-desc'); if (!d) return '0'; d.value = ${JSON.stringify(TEXT)}; d.dispatchEvent(new Event('input', { bubbles: true })); return '1'; })()`); await pause(100);
  const typed = read();
  browser(S, 'click', '.page-settings .ps-save'); await pause(300);
  const saved = read();
  browser(S, 'click', '#save'); await pause(300);
  const meta = evalJs(S, `(async () => { const f = document.createElement('iframe'); f.src = 'page.html?saved'; document.body.append(f);
    for (let i = 0; i < 100 && !f.contentDocument?.querySelector('meta[name=description]'); i++) await new Promise((r) => setTimeout(r, 100));
    const c = f.contentDocument?.querySelector('meta[name=description]')?.content ?? null; f.remove(); return JSON.stringify(c); })()`);
  evalJs(S, `(() => { fe.undo(); return '1'; })()`); await pause(300);
  const undone = read();
  await open();
  evalJs(S, `(() => { const d = document.querySelector('.page-settings .ps-desc'); if (!d) return '0'; d.value = 'Not kept'; d.dispatchEvent(new Event('input', { bubbles: true })); return '1'; })()`);
  browser(S, 'press', 'Escape'); await pause(300);
  const escaped = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['Page Settings opens a dialog named Page Settings', opened.dialog && opened.name === 'Page Settings'],
    ['its Description placeholder is the page\'s description today', !!opened.auto && opened.placeholder === opened.auto && opened.count === '0 / 160'],
    ['typing counts 32 / 160 and shows in the search preview', typed.count === '32 / 160' && typed.preview === TEXT],
    ['Save keeps the text as the page\'s description', !saved.dialog && saved.description === TEXT && saved.title === opened.title],
    ['page.html?saved carries it as its meta description', meta === TEXT],
    ['one undo takes it away', undone.description === null],
    ['Escape keeps nothing', !escaped.dialog && escaped.description === null],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF page settings: ${name}: ${JSON.stringify({ opened, typed, saved, meta, undone, escaped })}`); results.push({ name: `page settings: ${name}`, same: !!ok }); }
}
// Page Settings' Social Image (page-settings.js, page-icon.js; ours): with two Image blocks b1 and b2 holding address
// pictures, the row shows 4 tiles (Automatic, None, b1, b2); ArrowRight from Automatic to b2 and Save make the model's
// socialImage 'b2' in one undo step; the head tags then carry b2's picture as og:image, and with 'none', or with b2's
// picture an uploaded data: one, no og:image.
if (part('page-settings-2')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const B1 = 'https://example.com/one.jpg', B2 = 'https://example.com/two.jpg';
  evalJs(S, `(async () => { fe.setBp('desktop');
    const lay = (r0, r1) => ({ desktop: { area: [r0, 2, r1, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [r0, 2, r1, 10], z: 1, justify: 'flex-start', align: 'flex-start' } });
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 16, mobile: 16 }, blocks: [
      { id: 'b1', type: 'image', alt: '', src: ${JSON.stringify(B1)}, layout: lay(1, 6) },
      { id: 'b2', type: 'image', alt: '', src: ${JSON.stringify(B2)}, layout: lay(8, 14) }] }] }); await new Promise((r) => setTimeout(r, 300)); fe.select(null); return 1; })()`);
  browser(S, 'click', '#pages-toggle'); await pause(200); browser(S, 'click', '#page-list [data-settings]'); await pause(300);
  const opened = evalJs(S, `(() => { const t = [...document.querySelectorAll('.ps-social .ps-tile')], on = t.find((x) => x.getAttribute('aria-checked') === 'true');
    on?.focus(); return JSON.stringify({ tiles: t.map((x) => x.dataset.pick), on: on?.dataset.pick ?? null, depth: fe.undoDepth }); })()`);
  for (let i = 0; i < 3; i++) { browser(S, 'press', 'ArrowRight'); await pause(80); }
  const moved = evalJs(S, `(() => JSON.stringify({ on: document.querySelector('.ps-tile[aria-checked="true"]')?.dataset.pick ?? null, focus: document.activeElement?.dataset.pick ?? null }))()`);
  browser(S, 'click', '.page-settings .ps-save'); await pause(300);
  const saved = evalJs(S, `(async () => { const { pageIconHtml } = await import('./src/page-icon.js'); const m = fe.model;
    return JSON.stringify({ dialog: !!document.querySelector('.page-settings'), social: m.socialImage ?? null, depth: fe.undoDepth,
      picked: pageIconHtml(m), none: pageIconHtml({ ...m, socialImage: 'none' }), gone: pageIconHtml({ ...m, socialImage: 'b9' }),
      upload: pageIconHtml({ ...m, sections: m.sections.map((s) => ({ ...s, blocks: s.blocks.map((b) => (b.id === 'b2' ? { ...b, src: 'data:image/png;base64,iVBORw0KGgo=' } : b)) })) }) }); })()`);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the Social Image row shows Automatic, None, b1 and b2, Automatic in use', JSON.stringify(opened.tiles) === JSON.stringify(['', 'none', 'b1', 'b2']) && opened.on === ''],
    ['ArrowRight three times moves the pick and the focus to b2', moved.on === 'b2' && moved.focus === 'b2'],
    ["Save makes the model's socialImage 'b2' in one undo step", !saved.dialog && saved.social === 'b2' && saved.depth === opened.depth + 1],
    ["the head tags carry b2's picture as og:image", saved.picked.includes(`<meta property="og:image" content="${B2}">`) && saved.picked.includes('twitter:card')],
    ["with 'none' they hold no og:image and no large card", !saved.none.includes('og:image') && !saved.none.includes('summary_large_image')],
    ['a picked block since removed falls back to the first picture', saved.gone.includes(`<meta property="og:image" content="${B1}">`)],
    ['a picked uploaded (data:) picture gives no og:image, never another picture', !saved.upload.includes('og:image') && !saved.upload.includes('summary_large_image')],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF social image: ${name}: ${JSON.stringify({ opened, moved, saved })}`); results.push({ name: `social image: ${name}`, same: !!ok }); }
}
// Save Section asks for the name first (save-section-name.js, ours): on the demo's first section, hovered, a press opens a
// dialog named Save Section, its box holding the section's first words; 'Hero band' and Enter keep the section under that
// name; a second press and Escape save nothing and give the focus back to the button.
if (part('save-section-name')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const hoverAndPress = () => evalJs(S, `(async () => { const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow; const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const sec = d.querySelectorAll('section.page-section')[0]; W.scrollTo(0, 0); await sleep(200);
    const q = sec.getBoundingClientRect(); sec.dispatchEvent(new W.PointerEvent('pointermove', { bubbles: true, clientX: q.left + 500, clientY: q.bottom - 40 })); await sleep(200);
    const b = document.querySelector('#section-chrome [data-sc="save"]'); if (!b) return 0; b.click(); await sleep(200); return 1; })()`);
  const read = () => evalJs(S, `(() => { const g = document.querySelector('[role=dialog][aria-label="Save Section"]'), i = g?.querySelector('input'), a = document.activeElement;
    const sec = document.getElementById('site-frame').contentDocument.querySelectorAll('section.page-section')[0];
    const words = (sec?.textContent || '').replace(/[ \\t\\n\\r\\f]+/g, ' ');
    const list = JSON.parse(localStorage.getItem('fe-saved-sections') || '[]');
    return JSON.stringify({ dialog: !!g, value: i ? i.value : null, selected: !!i && a === i && i.selectionStart === 0 && i.selectionEnd === i.value.length, fromSection: !!i && i.value.split(' ').every((w) => words.includes(w)),
      count: list.length, last: list.length ? list[list.length - 1].name : null, focus: a?.dataset?.sc || a?.tagName }); })()`);
  const before = read();
  const pressed = hoverAndPress(); const opened = read();
  evalJs(S, `(() => { const i = document.querySelector('[role=dialog][aria-label="Save Section"] input'); if (!i) return '0'; i.value = 'Hero band'; i.dispatchEvent(new Event('input', { bubbles: true })); return '1'; })()`);
  browser(S, 'press', 'Enter'); await pause(300); const saved = read();
  hoverAndPress(); const again = read();
  browser(S, 'press', 'Escape'); await pause(300); const escaped = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['Save Section opens a dialog named Save Section', !!pressed && !before.dialog && opened.dialog],
    ['its box holds the section\'s first five words, selected', !!opened.value && opened.value !== 'Blank section' && opened.value.split(' ').length <= 5 && opened.fromSection && opened.selected],
    ['Hero band and Enter keep the section under that name', !saved.dialog && saved.count === before.count + 1 && saved.last === 'Hero band'],
    ['Escape saves nothing and gives the focus back to Save Section', again.dialog && !escaped.dialog && escaped.count === saved.count && escaped.focus === 'save'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF save section name: ${name}: ${JSON.stringify({ before, opened, saved, again, escaped })}`); results.push({ name: `save section name: ${name}`, same: !!ok }); }
}
// Save Blocks as Section (group-save.js, ours): one section with Shapes a on 4/3/6/9 and b on 7/12/9/18 and a Text on
// 2/2/3/8; a and b selected, the block menu's Save Blocks as Section, 'Pair' and Enter keep a saved section holding only
// copies of a and b, moved up to 1/3/3/9 and 4/12/6/18 with new ids, stacked from row 1 on the phone. The page keeps its
// 3 blocks and no undo step is made; Add a Section > Saved shows a Pair tile.
if (part('group-save')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const L = (d, m) => ({ desktop: { area: d, z: 1, justify: 'center', align: 'center' }, mobile: { area: m, z: 1, justify: 'center', align: 'center' } });
  const page = { version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 20, mobile: 20 }, blocks: [
    { id: 'a', type: 'shape', label: 'a', fill: '#ccc', layout: L([4, 3, 6, 9], [3, 2, 6, 10]) },
    { id: 'b', type: 'shape', label: 'b', fill: '#ccc', layout: L([7, 12, 9, 18], [7, 2, 9, 10]) },
    { id: 't', type: 'text', html: '<p>words</p>', layout: L([2, 2, 3, 8], [1, 2, 2, 10]) }] }] };
  const opened = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); localStorage.removeItem('fe-saved-sections');
    fe.setBp('desktop'); fe.load(${JSON.stringify(page)}); await sleep(300);
    const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, depth = fe.undoDepth; window.pairDepth = depth;
    const at = (id) => { const e = d.querySelector('.fe-block[data-block-id="' + id + '"]'); e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { e, o: { bubbles: true, cancelable: true, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2, pointerId: 1, isPrimary: true } }; };
    fe.select('s', 'a'); await sleep(150);
    const b = at('b'); b.e.dispatchEvent(new W.PointerEvent('pointerdown', { ...b.o, button: 0, buttons: 1, shiftKey: true })); d.documentElement.dispatchEvent(new W.PointerEvent('pointerup', { ...b.o, button: 0, buttons: 0, shiftKey: true })); await sleep(200);
    const c = at('b'); c.e.dispatchEvent(new W.MouseEvent('contextmenu', { ...c.o, button: 2 })); await sleep(150);
    const row = document.querySelector('#context-menu [data-cm="save-blocks"]'); if (!row) return JSON.stringify({ row: false });
    row.click(); await sleep(200);
    const i = document.querySelector('[role=dialog][aria-label="Save Section"] input');
    return JSON.stringify({ row: true, dialog: !!i, focus: !!i && document.activeElement === i }); })()`);
  evalJs(S, `(() => { const i = document.querySelector('[role=dialog][aria-label="Save Section"] input'); if (!i) return '0'; i.value = 'Pair'; i.dispatchEvent(new Event('input', { bubbles: true })); return '1'; })()`);
  browser(S, 'press', 'Enter'); await pause(300);
  const saved = evalJs(S, `(() => { const list = JSON.parse(localStorage.getItem('fe-saved-sections') || '[]'), x = list[list.length - 1], bl = x?.section?.blocks || [];
    return JSON.stringify({ name: x?.name, n: bl.length, areas: bl.map((b) => b.layout.desktop.area.join('/')), phone: bl.map((b) => b.layout.mobile.area.join('/')), ids: bl.map((b) => b.id),
      page: fe.model.sections[0].blocks.length, same: fe.undoDepth === window.pairDepth, dialog: !!document.querySelector('[role=dialog][aria-label="Save Section"]') }); })()`);
  const tile = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.select(null); await sleep(100);
    const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('section.page-section')[0]; f.contentWindow.scrollTo(0, 0); await sleep(200);
    const q = sec.getBoundingClientRect(); sec.dispatchEvent(new f.contentWindow.PointerEvent('pointermove', { bubbles: true, clientX: q.left + 500, clientY: q.bottom - 40 })); await sleep(200);
    ([...document.querySelectorAll('#section-chrome [data-sc="add-section-below"]')].find((b) => b.getBoundingClientRect().width > 0) || document.querySelector('#section-chrome [data-sc="add-section-below"]'))?.click(); await sleep(250);
    const P = document.getElementById('add-section-panel'); P.querySelector('[data-as-cat="Saved"]')?.click(); await sleep(250);
    return JSON.stringify([...P.querySelectorAll('.as-saved-tile')].map((t) => t.textContent)); })()`);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the block menu of a group has Save Blocks as Section, which opens the name box', !!opened?.row && opened.dialog && opened.focus],
    ['Pair and Enter keep a saved section holding only the two blocks, moved up to 1/3/3/9 and 4/12/6/18', !saved.dialog && saved.name === 'Pair' && saved.n === 2 && saved.areas.join() === '1/3/3/9,4/12/6/18'],
    ['on the phone they stack from row 1 in their order', saved.phone.join() === '1/2/4/10,4/2/6/10'],
    ['the copies have new ids', saved.ids.length === 2 && !saved.ids.includes('a') && !saved.ids.includes('b') && saved.ids[0] !== saved.ids[1]],
    ['the page keeps its 3 blocks and no undo step is made', saved.page === 3 && saved.same],
    ['Add a Section > Saved shows a Pair tile', Array.isArray(tile) && tile.some((t) => t.includes('Pair'))],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF save blocks as section: ${name}: ${JSON.stringify({ opened, saved, tile })}`); results.push({ name: `save blocks as section: ${name}`, same: !!ok }); }
}
// The Pages menu (page-list.js, ours): the chevron lists the five pages, Home first, the demo current; a page stored in this
// browser is tagged Edited; About opens ?page=about; with a change Save has not kept, a pick asks the Exit question and stays.
if (part('page-list')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const list = () => evalJs(S, `(() => JSON.stringify({ open: !document.getElementById('page-list').hidden, pages: [...document.querySelectorAll('#page-list [role=option]')].map((o) => ({ title: o.querySelector('.pl-title').textContent, current: o.getAttribute('aria-current'), edited: !!o.querySelector('.pl-edited') })), focus: document.activeElement?.id || document.activeElement?.className, search: location.search, exit: !document.getElementById('exit-dialog').hidden, name: document.querySelector('.page-name').textContent.trim() }))()`);
  browser(S, 'click', '#pages-toggle'); await pause(200);
  const first = list();
  browser(S, 'press', 'Escape'); await pause(200);
  const escaped = list();
  evalJs(S, `(() => { localStorage.setItem('fluid-editor:model:v2:about', JSON.stringify({ version: 1, title: 'About', sections: [] })); return '1'; })()`);
  browser(S, 'click', '#pages-toggle'); await pause(200);
  const stored = list();
  evalJs(S, `(() => { localStorage.removeItem('fluid-editor:model:v2:about'); return '1'; })()`);
  browser(S, 'click', '#page-list [data-page="about"]'); await pause(1500); waitFor(S, '(() => !!window.fe && !!document.querySelector(".page-name"))()', 20); await pause(800);
  const about = list();
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); const s = fe.model.sections[0], b0 = s.blocks[0];
    fe.select(s.id, b0.id); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="' + b0.id + '"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  browser(S, 'press', 'ArrowDown'); await pause(300);
  browser(S, 'click', '#pages-toggle'); await pause(200);
  browser(S, 'click', '#page-list [data-page="home"]'); await pause(800);
  const dirty = list();
  browser(S, 'press', 'Escape'); await pause(200);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const titles = ['Home', 'How Fluid Engine works', 'About', 'Contact', 'Services'], row = (l, t) => l.pages.find((p) => p.title === t);
  const steps = [
    ['the button lists the five pages in order', first.open && JSON.stringify(first.pages.map((p) => p.title)) === JSON.stringify(titles)],
    ['the demo is current', row(first, titles[1])?.current === 'page' && first.pages.filter((p) => p.title !== titles[1]).every((p) => !p.current)],
    ['Escape closes and gives the focus to the button', !escaped.open && escaped.focus === 'pages-toggle'],
    ['a page stored here is tagged Edited', row(stored, 'About')?.edited && !row(stored, 'Contact')?.edited],
    ['About opens the editor on ?page=about', about.search === '?page=about' && about.name === 'About'],
    ['a pick with unsaved changes asks the Exit question and stays', dirty.exit && dirty.search === ''],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF pages menu: ${name}: ${JSON.stringify({ first, escaped, stored, about, dirty })}`); results.push({ name: `pages menu: ${name}`, same: !!ok }); }
}
// New Page (page-list.js, ours): Pages > New Page, 'Studio' and Enter open the editor on ?page=studio with one blank
// section; the list then shows Studio tagged Made here, and its Remove, once confirmed, deletes the stored page.
if (part('page-list-2')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => JSON.stringify({ search: location.search, name: document.querySelector('.page-name')?.textContent.trim(), sections: fe.model.sections.map((s) => s.blocks.length), rows: [...document.querySelectorAll('#page-list [role=option]')].map((o) => ({ title: o.querySelector('.pl-title')?.textContent, made: o.querySelector('.pl-made')?.textContent || '' })), stored: localStorage.getItem('fluid-editor:model:v2:studio') != null }))()`);
  browser(S, 'click', '#pages-toggle'); await pause(200);
  browser(S, 'click', '#page-list [data-new]'); await pause(200);
  // Since #1243 New Page lists its starters first (page-starters.js); Blank is the page this case makes.
  const starters = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#page-list [data-starter]')].map((e) => e.dataset.starter)))()`);
  browser(S, 'click', '#page-list [data-starter="blank"]'); await pause(200);
  const box = evalJs(S, `(() => JSON.stringify({ focus: document.activeElement?.className }))()`);
  browser(S, 'fill', '.pl-name', 'Studio'); await pause(150);
  browser(S, 'press', 'Enter'); await pause(1500); waitFor(S, '(() => !!window.fe && !!document.querySelector(".page-name") && location.search === "?page=studio")()', 20); await pause(800);
  const made = read();
  browser(S, 'click', '#pages-toggle'); await pause(200);
  const listed = read();
  browser(S, 'click', '#page-list [data-page="studio"] [data-remove]'); await pause(200);
  browser(S, 'click', '#page-list [data-page="studio"] [data-remove-yes]'); await pause(1500); waitFor(S, '(() => !!window.fe && !!document.querySelector(".page-name"))()', 20); await pause(800);
  browser(S, 'click', '#pages-toggle'); await pause(200);
  const removed = read();
  browser(S, 'press', 'Escape'); await pause(150);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['New Page lists the starters, Blank first, and Blank opens a name box with the focus in it', starters[0] === 'blank' && box.focus === 'pl-name'],
    ['Studio and Enter open the editor on ?page=studio named Studio', made.search === '?page=studio' && made.name === 'Studio'],
    ['the new page has one blank section', made.sections.length === 1 && made.sections[0] === 0],
    ['the list shows Studio tagged Made here', listed.rows.some((r) => r.title === 'Studio' && r.made === 'Made here')],
    ['Remove, confirmed, takes the row away and the stored page with it', !removed.rows.some((r) => r.title === 'Studio') && !removed.stored],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF new page: ${name}: ${JSON.stringify({ starters, box, made, listed, removed })}`); results.push({ name: `new page: ${name}`, same: !!ok }); }
}
// The page map (page-map.js, ours): on the demo one band per section; a press on the last band puts that section's top at
// the canvas's top (or the canvas at its end when the page is too short for that); the selected block's section has the
// selected band; fe.addSection() adds a band; Preview hides the strip.
if (part('page-map')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); fe.select(null); await sleep(300);
    const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow; W.scrollTo(0, 0); await sleep(150);
    const strip = document.getElementById('page-map'), list = () => [...document.querySelectorAll('#page-map .pm-band')];
    const n = fe.model.sections.length, ids = fe.model.sections.map((s) => s.id), first = list().length, named = list().every((b) => !!b.title), hidden = strip?.getAttribute('aria-hidden');
    list().at(-1)?.click(); await sleep(250);
    const top = d.querySelector('section[data-section-id="' + ids.at(-1) + '"]').getBoundingClientRect().top, max = d.documentElement.scrollHeight - W.innerHeight;
    const pressed = { top, scrollY: W.scrollY, max };
    const second = fe.model.sections[1], bid = second?.blocks[0]?.id; if (bid) fe.select(second.id, bid); await sleep(200);
    const picked = list().map((b) => b.classList.contains('is-selected'));
    fe.select(null); fe.addSection(); await sleep(400); const added = list().length, more = fe.model.sections.length;
    document.getElementById('preview').click(); await sleep(400); const inPreview = getComputedStyle(strip).display;
    document.getElementById('preview').click(); await sleep(300); const back = getComputedStyle(strip).display;
    return JSON.stringify({ n, first, named, hidden, pressed, bid: !!bid, picked, added, more, inPreview, back }); })()`);
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r, p = v.pressed || {};
  const steps = [
    ['the demo has two or more sections and the strip one band for each, each named, aria-hidden', v.n >= 2 && v.first === v.n && v.named && v.hidden === 'true'],
    ["a press on the last band puts that section's top within 2 px of the canvas top", p.scrollY > 0 && (Math.abs(p.top) <= 2 || Math.abs(p.scrollY - p.max) <= 2)],
    ['a block selected in the second section: the second band alone is selected', v.bid && v.picked.length === v.n && v.picked.filter(Boolean).length === 1 && v.picked[1]],
    ['fe.addSection(): one band more', v.more === v.n + 1 && v.added === v.n + 1],
    ['Preview hides the strip; leaving Preview shows it again', v.inPreview === 'none' && v.back !== 'none'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF page map: ${name}: ${JSON.stringify(v)}`); results.push({ name: `page map: ${name}`, same: !!ok }); }
}
// The Sections list (section-outline.js, ours): three sections named by their words; Alt+ArrowUp twice takes the last one
// to the top with the focus on its row; one undo is one step back, and the list follows it.
if (part('section-outline')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { fe.setBp('desktop');
    const text = (id, w) => ({ id, type: 'text', html: '<p>' + w + '</p>', layout: { desktop: { area: [1, 2, 3, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
    const sec = (id, w) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 6, mobile: 6 }, blocks: [text('t' + id, w)] });
    fe.load({ version: 1, title: 't', sections: [sec('a', 'Alpha'), sec('b', 'Beta'), sec('c', 'Gamma')] }); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
  const read = () => evalJs(S, `(() => JSON.stringify({ open: !document.getElementById('section-outline').hidden, rows: [...document.querySelectorAll('#section-outline .so-name')].map((n) => n.textContent), ids: fe.model.sections.map((s) => s.id).join(','), focus: document.activeElement?.dataset?.sid || document.activeElement?.id }))()`);
  browser(S, 'click', '#sections-toggle'); await pause(200);
  const opened = read();
  evalJs(S, `(() => { document.querySelector('#section-outline [data-sid="c"]').focus(); return 1; })()`);
  browser(S, 'press', 'Alt+ArrowUp'); await pause(250);
  browser(S, 'press', 'Alt+ArrowUp'); await pause(250);
  const moved = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(250);
  const undone = read();
  browser(S, 'press', 'Escape'); await pause(150);
  const escaped = read();
  const steps = [
    ['the button lists three rows named Alpha, Beta, Gamma', opened.open && JSON.stringify(opened.rows) === JSON.stringify(['Alpha', 'Beta', 'Gamma'])],
    ['Alt+ArrowUp twice on Gamma reads c,a,b with the focus still on Gamma', moved.ids === 'c,a,b' && moved.focus === 'c' && JSON.stringify(moved.rows) === JSON.stringify(['Gamma', 'Alpha', 'Beta'])],
    ['one undo gives a,c,b and the list follows', undone.ids === 'a,c,b' && JSON.stringify(undone.rows) === JSON.stringify(['Alpha', 'Gamma', 'Beta'])],
    ['Escape closes and gives the focus to the button', !escaped.open && escaped.focus === 'sections-toggle'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF sections list: ${name}: ${JSON.stringify({ opened, moved, undone, escaped })}`); results.push({ name: `sections list: ${name}`, same: !!ok }); }
}
// A hidden section's row in the Sections list is tagged Hidden and says so; its eye shows the section again in one
// undo step, the canvas unfading at once, the focus kept on that eye (section-outline.js, ours).
if (part('section-outline-2')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { fe.setBp('desktop');
    const text = (id, w) => ({ id, type: 'text', html: '<p>' + w + '</p>', layout: { desktop: { area: [1, 2, 3, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
    const sec = (id, w, more) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 6, mobile: 6 }, blocks: [text('t' + id, w)], ...more });
    fe.load({ version: 1, title: 't', sections: [sec('a', 'Alpha'), sec('b', 'Beta', { hidden: true }), sec('c', 'Gamma')] }); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
  const read = () => evalJs(S, `(() => { const row = document.querySelector('#section-outline .so-row[data-sid="b"]'), a = document.activeElement;
    return JSON.stringify({ tag: row?.querySelector('.so-tag')?.textContent || '', label: row?.getAttribute('aria-label') || '', flag: fe.model.sections.find((s) => s.id === 'b')?.hidden ?? null,
      canvas: document.getElementById('site-frame').contentDocument.querySelector('[data-section-id="b"]')?.hasAttribute('data-fe-hidden') ?? null,
      eyeFocus: !!a?.classList?.contains('so-eye') && a.closest('.so-row')?.dataset.sid === 'b' }); })()`);
  browser(S, 'click', '#sections-toggle'); await pause(200);
  const opened = read();
  browser(S, 'click', '#section-outline .so-row[data-sid="b"] .so-eye'); await pause(300);
  const shown = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(300);
  const undone = read();
  const steps = [
    ["b's row is tagged Hidden and its label says hidden", opened.tag === 'Hidden' && /hidden on the published page/.test(opened.label) && opened.canvas === true],
    ["b's eye shows b: no flag, no data-fe-hidden on the canvas, focus on b's eye", shown.flag === null && shown.canvas === false && shown.tag === '' && shown.eyeFocus],
    ['one undo hides b again', undone.flag === true && undone.canvas === true && undone.tag === 'Hidden'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF sections list hidden: ${name}: ${JSON.stringify({ opened, shown, undone })}`); results.push({ name: `sections list hidden: ${name}`, same: !!ok }); }
}
// Each row of the Sections list holds one aria-hidden picture of its section, a grey box drawn in within 2 s as a
// 96-wide canvas; a block moved in the first section draws again only the first row's picture (section-thumbs.js, ours).
if (part('section-thumbs')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { fe.setBp('desktop'); fe.select(null); return 1; })()`); await pause(200);
  const pics = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)), t0 = performance.now();
    const rows = () => [...document.querySelectorAll('#section-outline .so-row')];
    while (performance.now() - t0 < 2000 && !(rows().length && rows().every((r) => r.querySelector('.so-thumb canvas, .so-thumb img')?.width === 96))) await sleep(50);
    return JSON.stringify({ ms: Math.round(performance.now() - t0), n: fe.model.sections.length, rows: rows().map((r) => { const t = r.querySelectorAll('.so-thumb'), p = t[0]?.querySelector('canvas, img');
      return { sid: r.dataset.sid, thumbs: t.length, hidden: t[0]?.getAttribute('aria-hidden'), width: p?.width ?? null, at: p?.dataset.at ?? null }; }) }); })()`);
  browser(S, 'click', '#sections-toggle'); await pause(100);
  const first = pics();
  browser(S, 'click', '#sections-toggle'); await pause(150);
  const json = () => evalJs(S, `(() => JSON.stringify(fe.model.sections.map((s) => JSON.stringify(s))))()`);
  const before = json();
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const s = fe.model.sections[0], b0 = s.blocks[0];
    fe.select(s.id, b0.id); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="' + b0.id + '"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  browser(S, 'press', 'ArrowRight'); await pause(300);
  const after = json();
  evalJs(S, `(() => { fe.select(null); return 1; })()`); await pause(200);
  browser(S, 'click', '#sections-toggle'); await pause(100);
  const second = pics();
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const a = typeof first === 'string' ? JSON.parse(first) : first, b = typeof second === 'string' ? JSON.parse(second) : second;
  const was = typeof before === 'string' ? JSON.parse(before) : before, now = typeof after === 'string' ? JSON.parse(after) : after;
  const drawn = (v) => v.rows.length === v.n && v.n >= 2 && v.rows.every((r) => r.thumbs === 1 && r.hidden === 'true' && r.width === 96 && r.at) && v.ms < 2000;
  const steps = [
    ['on the demo every row holds one aria-hidden .so-thumb, each a 96-wide picture within 2 s', drawn(a)],
    ['ArrowRight moved a block of the first section and changed no other section', was[0] !== now[0] && was.slice(1).every((x, i) => x === now[i + 1])],
    ['reopened, every row has its picture again within 2 s', drawn(b) && b.rows.map((r) => r.sid).join() === a.rows.map((r) => r.sid).join()],
    ["only the first row's picture was drawn again", b.rows[0]?.at !== a.rows[0]?.at && b.rows.slice(1).every((r, i) => r.at === a.rows[i + 1].at)],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF sections list pictures: ${name}: ${JSON.stringify({ a, b, changed: was.map((x, i) => x !== now[i]) })}`); results.push({ name: `sections list pictures: ${name}`, same: !!ok }); }
}
// The browser tab reads '<page name> - Editor' and starts with '* ' while Save has changes to keep (page-rename.js, ours).
if (part('page-rename')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const tab = () => evalJs(S, '(() => JSON.stringify(document.title))()');
  const fresh = tab();
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); const s = fe.model.sections[0], b0 = s.blocks[0];
    fe.select(s.id, b0.id); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="' + b0.id + '"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  browser(S, 'press', 'ArrowDown'); await pause(300); const moved = tab();
  browser(S, 'click', '#save'); await pause(300); const saved = tab();
  browser(S, 'click', '.page-name'); await pause(200); browser(S, 'click', '#page-list [data-rename-page]'); await pause(200);
  browser(S, 'fill', '#page-list .pl-name', 'Studio');
  browser(S, 'press', 'Enter'); await pause(300); const renamed = tab();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['a fresh load names the page', fresh === 'How Fluid Engine works - Editor'],
    ['a moved block marks the tab', moved === '* How Fluid Engine works - Editor'],
    ['Save takes the mark away', saved === 'How Fluid Engine works - Editor'],
    ['a rename shows at once, marked', renamed === '* Studio - Editor'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF tab title: ${name}: ${JSON.stringify({ fresh, moved, saved, renamed })}`); results.push({ name: `tab title: ${name}`, same: !!ok }); }
}
// A page.html?saved tab draws the editor's next Save of that page without a reload, at the same scroll place (ours). The
// second tab is a same-origin frame: its localStorage write fires the storage event here, as a Save in another tab does.
if (on) { const KEY = 'fluid-editor:model:v2';
  const page = (heading) => ({ version: 1, title: 'Live Save', header: { title: 'Live Save', nav: [{ label: 'About', href: '/about' }], actions: [] }, sections: [0, 1, 2].map((i) => ({ id: `s${i}`, theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 },
    blocks: [{ id: `t${i}`, type: 'text', html: `<h2>${i ? `Part ${i}` : heading}</h2>`, layout: { desktop: { area: [3, 2, 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] })) });
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page('Old heading')))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500);
  const read = () => evalJs(S, `(() => JSON.stringify({ heading: document.querySelector('#page .fe-block[data-block-id="t0"]')?.textContent.trim(), y: Math.round(scrollY), headers: document.querySelectorAll('#header').length }))()`);
  // write(key, value) stores from the other browsing context, then waits 1 s.
  const write = (key, value) => evalJs(S, `(async () => { let f = document.getElementById('other-tab');
    if (!f) { f = document.createElement('iframe'); f.id = 'other-tab'; f.hidden = true; document.body.append(f); await new Promise((r) => setTimeout(r, 100)); }
    f.contentWindow.localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)}); await new Promise((r) => setTimeout(r, 1000)); return '1'; })()`);
  evalJs(S, `(async () => { scrollTo({ top: 400, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 200)); return '1'; })()`);
  const before = read();
  write(KEY, JSON.stringify(page('New heading'))); const after = read();
  write(`${KEY}:about`, JSON.stringify(page('About heading'))); const other = read();
  write(KEY, '{not json'); const bad = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the tab opens with the stored heading, scrolled', before.heading === 'Old heading' && before.y === 400],
    ['a Save of this page shows the new heading within 1 s at the same scroll place', after.heading === 'New heading' && after.y === before.y && after.headers === 1],
    ["a Save of another page's key changes nothing", other.heading === 'New heading' && other.y === before.y],
    ['a stored value that is not a page changes nothing', bad.heading === 'New heading' && bad.y === before.y],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF live save: ${name}: ${JSON.stringify({ before, after, other, bad })}`); results.push({ name: `live save: ${name}`, same: !!ok }); }
}
if (on) await (await import('./j13-preview-published.mjs')).run({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail}`); results.push({ name, same: !!ok }); } }); // J13: Preview equals page.html?saved
// Published-page access (app/src/page-a11y.js, ours): an Embed block's untitled <iframe> takes a title from its address's site,
// and a Code block's source wider than its 4-column block becomes a named region the Tab key reaches and ArrowRight scrolls;
// a short one takes nothing. The editor's canvas never runs this.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const sec = (i, blocks) => ({ id: `pa${i}`, theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
  const page = { version: 1, title: 'Reach', header: { title: 'Reach', nav: [], actions: [] }, sections: [
    sec(0, [{ id: 'pal', type: 'code', html: `const line = '${'x'.repeat(300)}';`, codeMode: 'plain', showSource: true, layout: at([3, 2, 7, 5]) },
      { id: 'pas', type: 'code', html: 'x = 1', codeMode: 'plain', showSource: true, layout: at([3, 7, 7, 9]) }]),
    sec(1, [{ id: 'pae', type: 'embed', embedAs: 'code', html: '<iframe src="https://codepen.io/x"></iframe>', layout: at([3, 2, 11, 10]) }])] };
  viewport(S, 1280, 800);
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500);
  const r = evalJs(S, `(() => { const f = document.querySelector('#block-pae iframe'), l = document.querySelector('#block-pal pre'), s = document.querySelector('#block-pas pre');
    return JSON.stringify({ title: f?.getAttribute('title') ?? null, tab: l?.getAttribute('tabindex') ?? null, role: l?.getAttribute('role') ?? null, name: l?.getAttribute('aria-label') ?? null,
      wide: !!l && l.scrollWidth > l.clientWidth, short: s ? s.getAttribute('tabindex') : 'missing', shortRole: s ? s.getAttribute('role') : 'missing' }); })()`);
  // Tab from the top of the page until the long code is focused (at most 30 presses).
  evalJs(S, `(() => { document.activeElement?.blur(); scrollTo({ top: 0, behavior: 'instant' }); return '1'; })()`);
  const onIt = () => evalJs(S, `(() => document.activeElement === document.querySelector('#block-pal pre') ? 'yes' : 'no')()`) === 'yes';
  let reached = false;
  for (let i = 0; i < 30 && !reached; i++) { browser(S, 'press', 'Tab'); await pause(60); reached = onIt(); }
  const x0 = evalJs(S, `(() => String(document.querySelector('#block-pal pre')?.scrollLeft ?? -1))()`);
  if (reached) { for (let i = 0; i < 5; i++) { browser(S, 'press', 'ArrowRight'); await pause(60); } await pause(300); }
  const x1 = evalJs(S, `(() => String(document.querySelector('#block-pal pre')?.scrollLeft ?? -1))()`);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ["the embed's untitled iframe is titled from its site", r.title === 'Embedded content from codepen.io'],
    ['the long code is wider than its block and is a named region with tabindex 0', r.wide && r.tab === '0' && r.role === 'region' && !!r.name],
    ['Tab reaches the long code', reached],
    ['ArrowRight scrolls it sideways', reached && Number(x0) === 0 && Number(x1) > 0],
    ['the short code takes no tabindex or role', r.short === null && r.shortRole === null],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF page a11y: ${name}: ${JSON.stringify({ r, reached, x0, x1 })}`); results.push({ name: `page a11y: ${name}`, same: !!ok }); }
}
// Named sections (app/src/page-regions.js, ours): on page.html each main section is a region named by its first heading,
// or 'Section 3' by its place when it has none. Tab shows the Skip to content link, Tab again its Sections button; Enter
// lists the sections in order, ArrowDown twice and Enter focus the third section and scroll it into view.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const sec = (i, blocks) => ({ id: `rg${i}`, theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
  const page = { version: 1, title: 'Regions', header: { title: 'Regions', nav: [], actions: [] }, sections: [
    sec(0, [{ id: 'rgh0', type: 'text', html: '<h1>First part</h1>', layout: at([3, 2, 7, 4]) }]),
    sec(1, [{ id: 'rgh1', type: 'text', html: '<h2>Second  part</h2><p>Words.</p>', layout: at([3, 2, 7, 6]) }]),
    sec(2, [{ id: 'rgp2', type: 'text', html: '<p>No heading here.</p>', layout: at([3, 2, 7, 4]) }])] };
  viewport(S, 1280, 800);
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500);
  const r = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#page .page-section')].map((s) => [s.getAttribute('role'), s.getAttribute('aria-label')])))()`);
  evalJs(S, `(() => { document.activeElement?.blur(); scrollTo({ top: 0, behavior: 'instant' }); return '1'; })()`);
  const active = () => evalJs(S, `(() => { const a = document.activeElement; return a?.matches('.skip-link') ? 'skip' : a?.matches('.fe-skip-sections') ? 'button' : a?.getAttribute('role') === 'menuitem' ? 'item:' + a.textContent : a?.matches('.page-section') ? 'section:' + a.dataset.sectionId : String(a?.tagName); })()`);
  browser(S, 'press', 'Tab'); await pause(100); const first = active();
  browser(S, 'press', 'Tab'); await pause(100); const second = active();
  browser(S, 'press', 'Enter'); await pause(200);
  const listed = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('.fe-skip-menu [role="menuitem"]')].map((e) => e.textContent)))()`);
  browser(S, 'press', 'ArrowDown'); await pause(80); browser(S, 'press', 'ArrowDown'); await pause(80);
  const onThird = active();
  browser(S, 'press', 'Enter'); await pause(400);
  const end = evalJs(S, `(() => { const s = document.querySelector('[data-section-id="rg2"]').getBoundingClientRect(); return JSON.stringify({ at: document.activeElement?.dataset?.sectionId ?? null, y: window.scrollY, top: s.top, inView: s.top >= -1 && s.top < innerHeight, menu: !!document.querySelector('.fe-skip-menu:not([hidden])') }); })()`);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['each main section is a region named by its first heading, or Section 3', JSON.stringify(r) === JSON.stringify([['region', 'First part'], ['region', 'Second part'], ['region', 'Section 3']])],
    ['the first Tab reaches Skip to content, the next its Sections button', first === 'skip' && second === 'button'],
    ['Enter on Sections lists the sections in order', JSON.stringify(listed) === JSON.stringify(['First part', 'Second part', 'Section 3'])],
    ['ArrowDown twice reaches the third name', onThird === 'item:Section 3'],
    ['Enter focuses the third section, scrolled into view, and closes the list', end.at === 'rg2' && end.y > 0 && end.inView && !end.menu],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF page regions: ${name}: ${JSON.stringify({ r, first, second, listed, onThird, end })}`); results.push({ name: `page regions: ${name}`, same: !!ok }); }
}
// Print (site.css @media print, ours): under print media the published page drops the phone menu button, the skip link and
// a Video block's play button and control bar, and still shows its first heading. Only a headless Chrome can emulate print.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const page = { version: 1, title: 'Print', header: { title: 'Print', nav: [{ label: 'About', href: '/about' }], actions: [] }, sections: [{ id: 'p0', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 },
    blocks: [{ id: 'ph', type: 'text', html: '<h1>Printed heading</h1>', layout: at([3, 2, 7, 4]) },
      { id: 'pv', type: 'video', video: { src: 'clip.mp4', controls: 'full', autoPlay: false }, layout: at([3, 5, 7, 11]) }] }] };
  viewport(S, 375, 812);
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500);
  const js = `(() => { const shown = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).display : 'missing'; };
    return JSON.stringify({ print: matchMedia('print').matches, burger: shown('.header-burger'), skip: shown('.skip-link'), play: shown('.vp-play'), bar: shown('.vp-bar'),
      heading: (() => { const h = document.querySelector('#page h1, #page h2, #page h3'); return h ? [h.textContent.trim(), getComputedStyle(h).display, h.getBoundingClientRect().height > 0] : null; })() }); })()`;
  const before = (evalJs(S, js));
  const r = String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'print', js })) : null;
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the page has the menu button, skip link and video controls on screen', !before.print && before.burger !== 'missing' && before.burger !== 'none' && before.skip !== 'missing' && before.play !== 'none' && before.play !== 'missing' && before.bar !== 'none' && before.bar !== 'missing'],
    ['print media is emulated (headless Chrome only)', !!r?.print],
    ['the menu button, skip link, play button and control bar print as display none', !!r && [r.burger, r.skip, r.play, r.bar].every((d) => d === 'none')],
    ['the first heading still prints', !!r?.heading && r.heading[0] === 'Printed heading' && r.heading[1] !== 'none' && r.heading[2]],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF print: ${name}: ${JSON.stringify({ before, r })}`); results.push({ name: `print: ${name}`, same: !!ok }); }
}
// Cookie Banner (cookie-banner.js, ours): a saved page with it on and a Vimeo Embed (a YouTube one draws its still and
// no frame until pressed, 9089abcc) opens with the banner shown and the
// frame waiting (data-src, no src, a placeholder over it); Accept gives the frame its src and hides the banner, and a reload
// shows no banner and the frame loaded.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const page = { version: 1, title: 'Cookies', header: { title: 'Cookies', nav: [], actions: [] }, cookieBanner: { on: true }, sections: [{ id: 'ck0', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 },
    blocks: [{ id: 'ckv', type: 'embed', embedUrl: 'https://vimeo.com/76979871', layout: at([2, 2, 10, 10]) }] }] };
  viewport(S, 1280, 800);
  evalJs(S, `(() => { localStorage.clear(); localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  const look = () => { const r = evalJs(S, `(() => { const f = document.querySelector('#block-ckv iframe'), b = document.querySelector('.fe-cookie-banner');
    return JSON.stringify({ src: f ? f.getAttribute('src') : null, data: f ? f.getAttribute('data-src') : null, wait: !!document.querySelector('#block-ckv .fe-cookie-wait'), banner: !!b && !b.hidden && getComputedStyle(b).display !== 'none' }); })()`);
    return typeof r === 'string' ? JSON.parse(r) : r; };
  const open = async () => { goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500); };
  await open(); const first = look();
  browser(S, 'click', '.fe-cookie-banner [data-cookie="accept"]'); await pause(300); const accepted = look();
  await open(); const again = look();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['a first visit shows the banner and the frame waits behind a placeholder', first.banner && !first.src && /vimeo/.test(first.data || '') && first.wait],
    ['Accept gives the frame its src and hides the banner', !accepted.banner && /vimeo/.test(accepted.src || '') && !accepted.data && !accepted.wait],
    ['a reload shows no banner and the frame loaded', !again.banner && /vimeo/.test(again.src || '')],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF cookie banner: ${name}: ${JSON.stringify({ first, accepted, again })}`); results.push({ name: `cookie banner: ${name}`, same: !!ok }); }
}
// Listen (page-listen.js, ours): on page.html?saved with listen: true and a stubbed speechSynthesis that records what it is
// given, pressing Listen speaks the first heading first and marks it; Next marks and speaks the next sentence; Escape on
// the bar stops and unmarks. With listen off the page has no Listen button.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const page = (listen) => ({ version: 1, title: 'Listen', ...(listen ? { listen: true } : {}), header: { title: 'Listen', nav: [], actions: [] }, sections: [
    { id: 'ls0', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 20, mobile: 20 }, blocks: [
      { id: 'lst', type: 'text', html: '<h2>Hear this page</h2><p>One sentence here. Two sentence there.</p>', layout: at([1, 2, 10, 12]) }] }] });
  const open = async (listen) => { viewport(S, 1280, 800); evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page(listen)))}); return '1'; })()`);
    goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500); };
  await open(true);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)), said = [];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: (u) => said.push(u.text), cancel() {}, pause() {}, resume() {}, getVoices: () => [] } });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    const b = document.querySelector('#page .page-section .fe-listen-start'), button = !!b;
    b?.click(); await sleep(100);
    const marks = () => [...document.querySelectorAll('mark.fe-listen')].map((m) => m.textContent).join('|');
    const first = { said: said[0], mark: marks(), inH2: !!document.querySelector('h2 mark.fe-listen'), bar: !!document.querySelector('.fe-listen-bar') };
    document.querySelector('.fe-listen-bar [data-listen="next"]')?.click(); await sleep(100);
    const next = { said: said[1], mark: marks() };
    document.querySelector('.fe-listen-bar [data-listen="pause"]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(100);
    const stopped = { bar: !!document.querySelector('.fe-listen-bar'), mark: marks(), h2: document.querySelector('h2')?.textContent };
    return JSON.stringify({ button, first, next, stopped }); })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  await open(false);
  const off = evalJs(S, `(() => String(!!document.querySelector('.fe-listen-start')))()`);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['with listen on, the first section has a Listen button', v.button],
    ["a press speaks the first heading's text first", v.first.said === 'Hear this page' && v.first.bar],
    ["the first mark covers that heading's text", v.first.mark === 'Hear this page' && v.first.inH2],
    ['Next marks and speaks the next sentence', v.next.said === 'One sentence here.' && v.next.mark === 'One sentence here.'],
    ['Escape on the bar stops: no bar, no mark, the words as they were', !v.stopped.bar && v.stopped.mark === '' && v.stopped.h2 === 'Hear this page'],
    ['with listen off there is no Listen button', String(off) === 'false'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF listen: ${name}: ${JSON.stringify({ v, off })}`); results.push({ name: `listen: ${name}`, same: !!ok }); }
}
// ? shows the page's keys (page-keys.js, ours): on page.html?saved with a Video, a Lightbox Image and a Form but no Audio,
// a real Shift+? press opens role=dialog 'Keyboard shortcuts' with groups Page, Video and Lightbox and no Audio; Escape
// closes it and the focus is on body again; Shift+? in the form's text field types '?' and opens nothing.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const PIC = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#48c"/></svg>');
  const page = { version: 1, title: 'Keys', header: { title: 'Keys', nav: [], actions: [] }, sections: [{ id: 'pk0', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 30 }, blocks: [
    { id: 'pkv', type: 'video', video: { src: 'clip.mp4', controls: 'full', autoPlay: false }, layout: at([1, 2, 8, 12]) },
    { id: 'pki', type: 'image', alt: 'Blue', src: PIC, lightbox: true, layout: at([9, 2, 16, 12]) },
    { id: 'pkf', type: 'form', button: 'Send', formName: 'Keys Form', fields: [{ kind: 'text', label: 'Name' }], layout: at([17, 2, 28, 12]) }] }] };
  viewport(S, 1280, 800);
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500);
  const read = () => { const r = evalJs(S, `(() => { const d = [...document.querySelectorAll('[role="dialog"]')].find((x) => x.closest('.fe-page-keys')), t = d && document.getElementById(d.getAttribute('aria-labelledby'));
    const f = document.querySelector('#block-pkf input[type="text"]');
    return JSON.stringify({ open: !!d, name: t ? t.textContent : null, groups: d ? [...d.querySelectorAll('[data-group]')].map((g) => g.dataset.group) : [], body: document.activeElement === document.body, field: f ? f.value : null }); })()`);
    return typeof r === 'string' ? JSON.parse(r) : r; };
  evalJs(S, `(() => { document.activeElement?.blur(); return '1'; })()`);
  browser(S, 'press', 'Shift+?'); await pause(200); const opened = read();
  browser(S, 'press', 'Escape'); await pause(200); const closed = read();
  evalJs(S, `(() => { document.querySelector('#block-pkf input[type="text"]').focus(); return '1'; })()`);
  browser(S, 'press', 'Shift+?'); await pause(200); const typed = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ["Shift+? opens a dialog named 'Keyboard shortcuts'", opened.open && opened.name === 'Keyboard shortcuts'],
    ['it lists Page, Video and Lightbox and no Audio', ['Page', 'Video', 'Lightbox'].every((g) => opened.groups.includes(g)) && !opened.groups.includes('Audio')],
    ['Escape closes it and the focus is on body', !closed.open && closed.body],
    ["Shift+? in the form's text field types '?' and opens nothing", !typed.open && typed.field === '?'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF page keys: ${name}: ${JSON.stringify({ opened, closed, typed })}`); results.push({ name: `page keys: ${name}`, same: !!ok }); }
}
// Print shows what was not scrolled to or opened (site.css @media print, ours): a Bar Chart in the third section, not scrolled
// to, prints drawn (first bar none or scale 1); a three-item accordion, all closed, prints every description; a two-menu Menu
// prints both menus. With print off again the chart still waits and the items are closed. Headless Chrome only.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const sec = (i, blocks) => ({ id: `pf${i}`, theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 30 }, blocks });
  const page = { version: 1, title: 'Print all', header: { title: 'Print all', nav: [], actions: [] }, sections: [
    sec(0, [{ id: 'pfa', type: 'accordion', items: [1, 2, 3].map((n) => ({ title: `Item ${n}`, description: `Answer ${n}` })), layout: at([1, 2, 12, 12]) }]),
    sec(1, [{ id: 'pfm', type: 'shape', label: 'Menu', layout: at([1, 2, 30, 12]) }]),
    sec(2, [{ id: 'pfc', type: 'shape', standin: 'chart', label: 'Chart', chartData: [['', 'A'], ['One', '100'], ['Two', '150']], layout: at([1, 2, 20, 12]) }])] };
  viewport(S, 1280, 800);
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(800);
  const js = `(() => { const p = document.querySelector('#block-pfc .fe-chart-plot'), bar = p && p.querySelector('.fe-chart-bar'), t = bar ? getComputedStyle(bar).transform : null, m = t && /^matrix\\((.*)\\)$/.exec(t);
    return JSON.stringify({ print: matchMedia('print').matches, top: p ? Math.round(p.getBoundingClientRect().top) : null, h: innerHeight, sy: !bar ? null : t === 'none' ? 1 : m ? +m[1].split(',')[3] : null,
      desc: [...document.querySelectorAll('#page .accordion-item__description')].map((d) => Math.round(d.getBoundingClientRect().height)),
      menus: [...document.querySelectorAll('#page .menu-block .menus > .menu')].map((x) => { const e = x.querySelector('.menu-item-title'); return !!e && e.getBoundingClientRect().height > 0; }) }); })()`;
  const before = (evalJs(S, js));
  const r = String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'print', js })) : null;
  const after = (evalJs(S, js));
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['on screen the chart is below the fold and waits, the items are closed, one menu shows', !before.print && before.top > before.h && before.sy !== null && before.sy < 1 && before.desc.length === 3 && before.desc.every((x) => x === 0) && before.menus.join() === 'true,false'],
    ['print media is emulated (headless Chrome only)', !!r?.print],
    ["the chart's first bar prints at full height", r?.sy === 1],
    ['every accordion description prints', !!r && r.desc.length === 3 && r.desc.every((x) => x > 0)],
    ['both menus print', !!r && r.menus.join() === 'true,true'],
    ['with print off again the chart still waits and the items are closed', !after.print && after.sy !== null && after.sy < 1 && after.desc.every((x) => x === 0) && after.menus.join() === 'true,false'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF print all: ${name}: ${JSON.stringify({ before, r, after })}`); results.push({ name: `print all: ${name}`, same: !!ok }); }
}
// Scripts off (noscript.js, ours): Export HTML of a page with a three-item accordion, a two-menu Menu, an On Appear shape below
// the fold and a video, opened with scripts off, shows every description, both menus, the shape at opacity 1 and the video
// with the browser's controls and without its own Play button. Opened with scripts on, the items are closed, one menu shows
// and the video's browser controls are off. Headless Chrome only.
if (on) { const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const sec = (i, blocks) => ({ id: `ns${i}`, theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 30 }, blocks });
  const REST = ['100%', '0°', '100%', '100%', '0px', '0px', '0°', '0°'], START = ['0%', '0°', '100%', '100%', '0px', '40px', '0°', '0°'];
  const appear = { trigger: 'appear', preset: 'custom', ease: 'Out', duration: '0.4s', delay: '0s', when: 'Block', screen: '0%', edge: 'Top', start: START, end: REST };
  const page = { version: 1, title: 'No scripts', header: { title: 'No scripts', nav: [], actions: [] }, sections: [
    sec(0, [{ id: 'nsa', type: 'accordion', items: [1, 2, 3].map((n) => ({ title: `Item ${n}`, description: `Answer ${n}` })), layout: at([1, 2, 12, 12]) }]),
    sec(1, [{ id: 'nsm', type: 'shape', label: 'Menu', layout: at([1, 2, 30, 12]) }, { id: 'nsv', type: 'video', video: { src: 'https://example.com/v.mp4', autoPlay: false }, layout: at([1, 14, 12, 24]) }]),
    sec(2, [{ id: 'nsp', type: 'shape', label: 'Appear', fill: '#ccc', layout: at([1, 2, 6, 8]), animations: [appear] }])] };
  viewport(S, 1280, 800);
  goto(S, `${BASE}/index.html`); waitFor(S, `(() => document.readyState === 'complete')()`, 20);
  const made = evalJs(S, `(async () => { const { exportHtml } = await import('./src/render.js'), css = await (await fetch('src/site.css')).text();
    return JSON.stringify({ html: exportHtml(${JSON.stringify(page)}, css) }); })()`);
  // The page is served from app/ as a file: as a data: address (site.css in it) it was over Linux's 128 KB for one argument
  // to cdp-run (spawnSync E2BIG), which ended the whole check.
  writeFileSync(new URL('../app/noscript-check.html', import.meta.url), made?.html || '');
  const url = `${BASE}/noscript-check.html`;
  const js = `(() => { const v = document.querySelector('#page video'), play = document.querySelector('#page .vp-play'), p = document.querySelector('.fe-block[data-block-id="nsp"]');
    return JSON.stringify({ tabs: !!document.querySelector('.menu-block [role="tablist"]'),
      desc: [...document.querySelectorAll('#page .accordion-item__description')].map((d) => Math.round(d.getBoundingClientRect().height)),
      menus: [...document.querySelectorAll('#page .menu-block .menus > .menu')].map((x) => { const e = x.querySelector('.menu-item-title'); return !!e && e.getBoundingClientRect().height > 0; }),
      op: p ? getComputedStyle(p).opacity : null, controls: v ? v.controls : null, play: play ? getComputedStyle(play).display : null }); })()`;
  const off = String(S).startsWith('cdp:') && made?.html ? JSON.parse(cdp(S, { op: 'noscript', url, js })) : null;
  goto(S, url); await pause(500);
  const on = evalJs(S, js);
  goto(S, `${BASE}/index.html`); // back to the editor for the next case
  const steps = [
    ['the page opened with scripts off (the Menu tabs were not upgraded; headless Chrome only)', !!off && off.tabs === false],
    ['all 3 accordion descriptions show', !!off && off.desc.length === 3 && off.desc.every((x) => x > 0)],
    ['both menus show', !!off && off.menus.join() === 'true,true'],
    ['the On Appear block shows at opacity 1', off?.op === '1'],
    ["the video shows the browser's controls and not its own Play button", off?.controls === true && off.play === 'none'],
    ['with scripts on the items are closed, one menu shows and the browser controls are off', !!on && on.desc.length === 3 && on.desc.every((x) => x === 0) && on.menus.join() === 'true,false' && on.controls === false && on.play !== 'none'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF scripts off: ${name}: ${JSON.stringify({ off, on })}`); results.push({ name: `scripts off: ${name}`, same: !!ok }); }
}
// Y5 (scripts/y5-noscript-boxes.mjs): the demo's Export HTML lays out every block the same with scripts off and on, at the 5 Gate B widths.
if (on) await (await import('./y5-noscript-boxes.mjs')).run({ S, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail || ''}`); results.push({ name, same: !!ok }); } });
// A pasted frame fits its block (embed-fit.js, site.css; ours): on page.html?saved at 375 wide an Embed block's
// <iframe width="560" height="315"> is no wider than its block, 315/560 as tall as it is wide (±1), and the page has no sideways scroll.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const page = { version: 1, title: 'Fit', header: { title: 'Fit', nav: [], actions: [] }, sections: [{ id: 'ef0', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 },
    blocks: [{ id: 'efe', type: 'embed', html: '<iframe src="https://example.com/x" width="560" height="315"></iframe>', layout: at([3, 2, 7, 11]) }] }] };
  viewport(S, 375, 812);
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500);
  const r = evalJs(S, `(() => { const b = document.getElementById('block-efe'), f = b && b.querySelector('iframe'); if (!f) return JSON.stringify(null);
    const br = b.getBoundingClientRect(), fr = f.getBoundingClientRect();
    return JSON.stringify({ bw: br.width, bl: br.left, br: br.right, fw: fr.width, fh: fr.height, fl: fr.left, fr: fr.right, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }); })()`);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the iframe is no wider than its block and inside it', !!r && r.fw > 0 && r.fw <= r.bw + 0.5 && r.fl >= r.bl - 0.5 && r.fr <= r.br + 0.5],
    ['the iframe keeps its 560 by 315 shape', !!r && Math.abs(r.fh - r.fw * 315 / 560) <= 1],
    ['the page has no horizontal scroll', !!r && r.sw <= r.cw],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF embed fit: ${name}: ${JSON.stringify(r)}`); results.push({ name: `embed fit: ${name}`, same: !!ok }); }
}
// Reduced motion (site.css, ours): at desktop width a section's Video background with a Mobile Fallback Image shows the
// picture instead of the video when the visitor asks for less motion, and hides the video's Pause button; without the emulation
// the video and its button show. Headless Chrome only.
if (on) { const KEY = 'fluid-editor:model:v2';
  const page = { version: 1, title: 'Calm', header: { title: 'Calm', nav: [], actions: [] }, sections: [{ id: 'rm0', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 },
    bgKind: 'Video', bgVideo: 'clip.mp4', bgFallback: 'still.jpg', blocks: [] }] };
  viewport(S, 1280, 800);
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500);
  const js = `(() => { const shown = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).display : 'missing'; };
    return JSON.stringify({ reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, width: innerWidth, video: shown('.section-background-video'), fallback: shown('.section-background-fallback'), toggle: shown('.section-background-video-toggle') }); })()`;
  const before = (evalJs(S, js));
  const r = String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }], js })) : null;
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['without reduced motion the video shows and the fallback is hidden', !before.reduced && before.width >= 768 && before.video !== 'none' && before.video !== 'missing' && before.fallback === 'none'],
    ['reduced motion is emulated at desktop width (headless Chrome only)', !!r?.reduced && r.width >= 768],
    ['under reduced motion the fallback picture shows and the video is display none', !!r && r.fallback !== 'none' && r.fallback !== 'missing' && r.video === 'none'],
    ['the Pause button shows with motion allowed and is display none under reduced motion', before.toggle !== 'none' && before.toggle !== 'missing' && !!r && r.toggle === 'none'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF reduced motion: ${name}: ${JSON.stringify({ before, r })}`); results.push({ name: `reduced motion: ${name}`, same: !!ok }); }
}
// Mobile Information Bar (info-bar.js, ours): on page.html?saved at 390 wide the bar is fixed along the bottom with Call and
// Email; at 1280 wide it is not shown.
if (on) { const KEY = 'fluid-editor:model:v2';
  const page = { version: 1, title: 'Info', header: { title: 'Info', nav: [], actions: [] }, infoBar: { on: true, phone: '+47 1234', email: 'a@b.co', hours: ['Mon 9-17', '', '', '', '', '', ''] },
    sections: [{ id: 'ib0', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [] }] };
  const read = async (w) => { viewport(S, w, 844);
    evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
    goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(500);
    return evalJs(S, `(() => { const b = document.querySelector('.fe-info-bar'); if (!b) return JSON.stringify(null); const r = b.getBoundingClientRect();
      return JSON.stringify({ display: getComputedStyle(b).display, position: getComputedStyle(b).position, bottom: r.bottom, h: innerHeight, links: [...b.querySelectorAll('a')].map((a) => a.getAttribute('href')) }); })()`); };
  const phone = await read(390), desk = await read(1280);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['at 390 wide the bar shows, fixed along the bottom', !!phone && phone.display === 'flex' && phone.position === 'fixed' && Math.abs(phone.bottom - phone.h) <= 1],
    ['it holds Call and Email links', !!phone && phone.links.includes('tel:+471234') && phone.links.includes('mailto:a@b.co')],
    ['at 1280 wide it does not show', !!desk && desk.display === 'none'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF info bar: ${name}: ${JSON.stringify({ phone, desk })}`); results.push({ name: `info bar: ${name}`, same: !!ok }); }
}
// In-page links glide (site.css, ours, inferred): the published page's root scrolls smoothly, a visitor asking for less
// motion gets the jump, and the editor's frame keeps the jump (editor-frame.css). Headless Chrome only for the emulation.
if (on) { viewport(S, 1280, 800);
  goto(S, `${BASE}/page.html`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(300);
  const js = `(() => JSON.stringify({ reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, scroll: getComputedStyle(document.documentElement).scrollBehavior }))()`;
  const page = (evalJs(S, js));
  const r = String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }], js })) : null;
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe && !!document.getElementById(\'site-frame\')?.contentDocument?.querySelector(\'.page-section\'))()', 20); await pause(300);
  const frame = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument; return d.defaultView.getComputedStyle(d.documentElement).scrollBehavior; })()`);
  const steps = [
    ['on the published page the root scrolls smooth', !page.reduced && page.scroll === 'smooth'],
    ['under reduced motion it is auto (headless Chrome only)', !!r?.reduced && r.scroll === 'auto'],
    ["in the editor's frame it is auto", frame === 'auto'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF in-page glide: ${name}: ${JSON.stringify({ page, r, frame })}`); results.push({ name: `in-page glide: ${name}`, same: !!ok }); }
}
// page.html opened with #id lands on that element once drawn (page.html): the third section's id, or its first block's
// when the demo gives the section none. A ?query makes each a full load; #nope stays at the top.
if (on) { viewport(S, 1280, 800);
  const ready = `(() => document.documentElement.dataset.rendered === 'true')()`;
  goto(S, `${BASE}/page.html`); waitFor(S, ready, 20);
  const id = evalJs(S, `(() => { const s = document.querySelectorAll('main#page .page-section')[2]; return s ? (s.id || s.querySelector('[id]')?.id || '') : ''; })()`);
  const at = () => (evalJs(S, `(() => { const el = document.getElementById(${JSON.stringify(id)}), end = document.documentElement.scrollHeight - innerHeight;
    return JSON.stringify({ top: el ? el.getBoundingClientRect().top : null, y: scrollY, atEnd: scrollY >= end - 2 }); })()`));
  goto(S, `${BASE}/page.html?hash=1#${encodeURIComponent(id)}`); waitFor(S, ready, 20); await pause(300);
  const hit = id ? at() : null;
  goto(S, `${BASE}/page.html?hash=2#nope`); waitFor(S, ready, 20); await pause(300);
  const miss = (evalJs(S, `(() => JSON.stringify({ y: scrollY }))()`));
  const steps = [
    ['#<third section> opens scrolled to it', !!hit && hit.y > 0 && (Math.abs(hit.top) <= 2 || hit.atEnd)],
    ['#nope stays at the top', miss.y === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF hash on load: ${name}: ${JSON.stringify({ id, hit, miss })}`); results.push({ name: `hash on load: ${name}`, same: !!ok }); }
}
// Continue where you left off (resume-place.js, ours): on page.html?saved with a page five screens tall, scrolling to the
// fourth section and opening the page afresh shows the bar; Continue puts that section's top at the window's top. An
// address with #s1 shows no bar, and neither does a page two screens tall.
if (on) { const KEY = 'fluid-editor:model:v2';
  const at = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const page = (n) => ({ version: 1, title: 'Resume', header: { title: 'Resume', nav: [], actions: [] }, sections: [...Array(n).keys()].map((i) => ({ id: `rp${i}`, anchor: `s${i}`, theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 },
    blocks: [{ id: `rpt${i}`, type: 'text', html: `<h2>Part ${i}</h2>`, layout: at([3, 2, 7, 8]) }] })) });
  const ready = `(() => document.documentElement.dataset.rendered === 'true')()`;
  const open = async (q) => { goto(S, `${BASE}/page.html?saved&${q}`); waitFor(S, ready, 20); await pause(400); };
  const bar = () => evalJs(S, `(() => document.querySelector('.fe-resume')?.textContent.includes('Continue where you left off') ? 'yes' : 'no')()`) === 'yes';
  viewport(S, 1280, 800);
  evalJs(S, `(() => { localStorage.clear(); localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page(5)))}); return '1'; })()`);
  await open('rp=1');
  const tall = evalJs(S, `(async () => { const s = document.querySelector('#page section[data-section-id="rp3"]');
    scrollTo({ top: s.getBoundingClientRect().top + scrollY, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 600));
    return JSON.stringify({ screens: document.documentElement.scrollHeight / innerHeight, y: scrollY }); })()`);
  await open('rp=2');
  const offered = bar();
  evalJs(S, `(() => { document.querySelector('.fe-resume .fe-resume-go')?.click(); return '1'; })()`);
  await pause(1500);
  const landed = evalJs(S, `(() => { const s = document.querySelector('#page section[data-section-id="rp3"]');
    return JSON.stringify({ top: Math.round(s.getBoundingClientRect().top), focus: document.activeElement === s, bar: !!document.querySelector('.fe-resume') }); })()`);
  await open('rp=3#s1');
  const hashBar = bar();
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page(2)))}); return '1'; })()`);
  await open('rp=4');
  const shortBar = bar();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the page is five screens tall and was left at its fourth section', tall.screens >= 4.5 && tall.y > 2 * 800],
    ["a fresh visit shows 'Continue where you left off'", offered],
    ["Continue puts the fourth section's top within 10 px of the window's top and focuses it", offered && Math.abs(landed.top) <= 10 && landed.focus && !landed.bar],
    ['an address with #s1 shows no bar', !hashBar],
    ['a page two screens tall shows no bar', !shortBar],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF resume place: ${name}: ${JSON.stringify({ tall, offered, landed, hashBar, shortBar })}`); results.push({ name: `resume place: ${name}`, same: !!ok }); }
}
// A link to another page of the site shows that page's card (link-peek.js, ours): on page.html (the demo) a Text link to
// /about held 600 ms shows a .fe-link-peek with the About page's title and pageDescription; leaving takes it away, Escape
// too; links to https://example.com and #s2 show none.
if (on) { viewport(S, 1280, 800);
  goto(S, `${BASE}/page.html`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(300);
  const r = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const { pageDescription } = await import('./src/render.js'); const about = (await import('./src/pages/about.js')).PAGE;
    const host = document.querySelector('main#page .fe-block .sqs-html-content, main#page .fe-block') || document.querySelector('main#page');
    const mk = (href, text) => { const a = document.createElement('a'); a.href = href; a.textContent = text; host.append(' ', a); return a; };
    const about1 = mk('/about', 'About us'), ext = mk('https://example.com', 'Elsewhere'), sec = mk('#s2', 'Below');
    const over = (a) => a.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    const out = (a) => a.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: document.body }));
    const card = () => document.querySelector('.fe-link-peek');
    over(about1); await sleep(600);
    const c = card(), shown = c ? { title: c.querySelector('.fe-link-peek-title')?.textContent, text: c.querySelector('.fe-link-peek-text')?.textContent || '', tied: about1.getAttribute('aria-describedby') === c.id, focus: document.activeElement === document.body } : null;
    out(about1); await sleep(50); const gone = !card() && !about1.hasAttribute('aria-describedby');
    over(ext); await sleep(600); const extNone = !card(); out(ext);
    over(sec); await sleep(600); const secNone = !card(); out(sec);
    over(about1); await sleep(600); const again = !!card();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(50); const esc = !card(); out(about1);
    return JSON.stringify({ shown, want: { title: about.title, text: pageDescription(about) }, gone, extNone, secNone, again, esc }); })()`);
  const steps = [
    ['/about held 600 ms shows the About title and description, tied by aria-describedby', !!r.shown && r.shown.title === r.want.title && !!r.want.text && r.shown.text === r.want.text && r.shown.tied],
    ['moving the pointer off removes it', r.gone === true],
    ['https://example.com shows none', r.extNone === true],
    ['#s2 shows none', r.secNone === true],
    ['Escape closes it while hovering', r.again === true && r.esc === true],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF link peek: ${name}: ${JSON.stringify(r)}`); results.push({ name: `link peek: ${name}`, same: !!ok }); }
}
// Copy link to highlight (quote-link.js, ours): on page.html selecting 'Fluid Engine' in a Text block shows .fe-quote-link;
// a press puts an address ending #:~:text=Fluid%20Engine on a stubbed clipboard and reads Copied; a 40-word selection
// gives its first and last three words as start,end; a selection inside an input shows no button.
if (on) { viewport(S, 1280, 800);
  goto(S, `${BASE}/page.html`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(300);
  const r = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const { textFragment } = await import('./src/quote-link.js');
    let put = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { put = t; return Promise.resolve(); } } });
    const btn = () => document.querySelector('.fe-quote-link');
    const walk = document.createTreeWalker(document.querySelector('main#page') || document.body, NodeFilter.SHOW_TEXT);
    let node = null; for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.nodeValue.includes('Fluid Engine') && n.parentElement.closest('.fe-block .sqs-html-content')) { node = n; break; }
    if (!node) return JSON.stringify({ node: false });
    const k = node.nodeValue.indexOf('Fluid Engine'), sel = getSelection();
    sel.removeAllRanges(); const range = document.createRange(); range.setStart(node, k); range.setEnd(node, k + 12); sel.addRange(range);
    await sleep(150); const shown = !!btn(), label = btn()?.textContent;
    btn()?.click(); await sleep(50); const copied = btn()?.textContent;
    sel.removeAllRanges(); await sleep(150); const gone = !btn();
    const input = document.createElement('input'); input.value = 'Fluid Engine words'; document.querySelector('main#page .fe-block')?.append(input);
    input.focus(); input.setSelectionRange(0, 12); await sleep(150); const inInput = !!btn(); input.remove();
    const forty = Array.from({ length: 40 }, (_, i) => 'w' + i).join(' ');
    return JSON.stringify({ node: true, shown, label, put, copied, gone, inInput, one: textFragment('Fluid Engine'), long: textFragment(forty) }); })()`);
  const steps = [
    ["selecting 'Fluid Engine' in a Text block shows Copy link to highlight", r.node && r.shown && r.label === 'Copy link to highlight'],
    ["pressing it puts an address ending '#:~:text=Fluid%20Engine' on the clipboard and reads Copied", typeof r.put === 'string' && r.put.endsWith('#:~:text=Fluid%20Engine') && r.copied === 'Copied'],
    ['clearing the selection takes the button away', r.gone === true],
    ["textFragment('Fluid Engine') is 'Fluid%20Engine'", r.one === 'Fluid%20Engine'],
    ['a 40-word selection gives its first and last three words as start,end', r.long === 'w0%20w1%20w2,w37%20w38%20w39'],
    ['a selection inside an input shows no button', r.inInput === false],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF quote link: ${name}: ${JSON.stringify(r)}`); results.push({ name: `quote link: ${name}`, same: !!ok }); }
}
// Plain-text addresses become links (text-autolink.js, ours): on page.html a Text 'Mail a@b.co' gets one
// a[href="mailto:a@b.co"]; a Text already linking it gets no second link.
if (on) { viewport(S, 1280, 800);
  goto(S, `${BASE}/page.html`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(300);
  const r = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const host = document.querySelector('main#page .sqs-block-html .sqs-html-content');
    if (!host) return JSON.stringify({ host: false });
    const plain = document.createElement('p'); plain.textContent = 'Mail a@b.co';
    const linked = document.createElement('p'); linked.innerHTML = 'Mail <a href="mailto:a@b.co">a@b.co</a>';
    host.append(plain, linked); await sleep(200);
    const a = plain.querySelectorAll('a[href="mailto:a@b.co"]');
    return JSON.stringify({ host: true, plain: a.length, text: plain.textContent, linked: linked.querySelectorAll('a').length, blank: a[0]?.target || '' }); })()`);
  const steps = [
    ["a Text 'Mail a@b.co' gets one a[href=\"mailto:a@b.co\"] and keeps its words", r.host && r.plain === 1 && r.text === 'Mail a@b.co' && r.blank === ''],
    ['a Text already linking it gets no second link', r.linked === 1],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF text autolink: ${name}: ${JSON.stringify(r)}`); results.push({ name: `text autolink: ${name}`, same: !!ok }); }
}
// The Undo history (step-labels.js, ours): three named steps (a keyboard move, Cmd+D, Cmd+Shift+H); a right press on Undo
// lists them newest first, the keys move and Escape gives the focus back; the third row undoes all three, and three Redos
// walk forward to the hidden block again.
if (part('step-labels')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const start = (evalJs(S, `(() => { const s = fe.model.sections.find((x) => x.blocks.some((b) => b.type === 'text')), b = s.blocks.find((x) => x.type === 'text');
    fe.normalize(s.id); fe.select(s.id, b.id); return JSON.stringify({ json: JSON.stringify(fe.model), depth: fe.undoDepth, bid: b.id }); })()`));
  evalJs(S, `(async () => { const key = (o) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...o })); return new Promise((r) => setTimeout(r, 200)); };
    await key({ key: 'ArrowDown', code: 'ArrowDown' }); await key({ key: 'd', code: 'KeyD', metaKey: true }); await key({ key: 'H', code: 'KeyH', metaKey: true, shiftKey: true }); return '1'; })()`);
  const read = () => (evalJs(S, `(() => { const m = document.getElementById('undo-history');
    return JSON.stringify({ open: !!m && !m.hidden, rows: m ? [...m.querySelectorAll('[role=menuitem]')].map((r) => r.textContent.trim()) : [], at: m ? [...m.querySelectorAll('[role=menuitem]')].indexOf(document.activeElement) : -1,
      onUndo: document.activeElement?.id === 'undo', depth: fe.undoDepth, json: JSON.stringify(fe.model) }); })()`));
  const press = (key) => evalJs(S, `(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true, cancelable: true })); return '1'; })()`);
  const right = () => evalJs(S, `(() => { document.getElementById('undo').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return '1'; })()`);
  const stepped = read();
  right(); await pause(150); const opened = read();
  press('ArrowDown'); await pause(50); const down = read();
  press('Escape'); await pause(100); const closed = read();
  right(); await pause(150);
  evalJs(S, `(() => { document.querySelectorAll('#undo-history [role=menuitem]')[2].click(); return '1'; })()`); await pause(600);
  const picked = read();
  for (let i = 0; i < 3; i++) { evalJs(S, `(() => { document.getElementById('redo').click(); return '1'; })()`); await pause(300); }
  const redone = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['three named steps were taken', stepped.depth === start.depth + 3 && stepped.json !== start.json],
    ['a right press lists the three newest first', opened.open && opened.rows.length === Math.min(15, stepped.depth) && opened.rows[0] === 'Hid on desktop with Cmd+Shift+H' && opened.rows[1] === 'Duplicated a block' && opened.rows[2].startsWith('Moved the Text') && opened.at === 0],
    ['ArrowDown moves to the next row', down.open && down.at === 1],
    ['Escape closes and gives the focus to Undo', !closed.open && closed.onUndo && closed.depth === stepped.depth],
    ['the third row undoes back to before the move', !picked.open && picked.depth === stepped.depth - 3 && picked.json === start.json],
    ['three Redos bring the hidden block back', redone.depth === stepped.depth && redone.json === stepped.json],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF undo history: ${name}: ${JSON.stringify({ start: start.depth, stepped: { ...stepped, json: 0 }, opened: { ...opened, json: 0 }, down: { ...down, json: 0 }, closed: { ...closed, json: 0 }, picked: { ...picked, json: picked.json === start.json }, redone: { ...redone, json: redone.json === stepped.json } })}`); results.push({ name: `undo history: ${name}`, same: !!ok }); }
}
// An Undo history row pointed at (step-preview.js, ours): a real ArrowRight three times moves a block three columns; the
// pointer on the history's third row draws the block at its first area under 'Showing before', the model and Undo's depth
// unchanged; the pointer off the menu draws it moved again; a pick of the third row puts the first area in the model.
if (part('step-preview')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [{ id: 'sp', type: 'text', html: '<p>step</p>', layout: { desktop: { area: [3, 2, 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [3, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] }); await sleep(250);
    fe.select('s', 'sp'); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="sp"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const at = () => (evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, m = document.getElementById('undo-history'), n = document.getElementById('step-preview-banner');
    const el = d.querySelector('.fe-block[data-block-id="sp"]'), q = el && el.getBoundingClientRect();
    return JSON.stringify({ place: q ? [q.left, q.top].map(Math.round).join(',') : null, area: fe.model.sections[0].blocks[0].layout.desktop.area.join('/'),
      depth: fe.undoDepth, open: !!m && !m.hidden, banner: n && !n.hidden ? n.textContent : '' }); })()`));
  const first = at();
  for (let i = 0; i < 3; i++) { browser(S, 'press', 'ArrowRight'); await pause(300); }
  const moved = at();
  evalJs(S, `(() => { document.getElementById('undo').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return '1'; })()`); await pause(150);
  evalJs(S, `(() => { document.querySelectorAll('#undo-history [role=menuitem]')[2]?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); return '1'; })()`); await pause(400);
  const pointed = at();
  evalJs(S, `(() => { document.querySelectorAll('#undo-history [role=menuitem]')[2]?.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body })); return '1'; })()`); await pause(400);
  const left = at();
  evalJs(S, `(() => { document.querySelectorAll('#undo-history [role=menuitem]')[2]?.click(); return '1'; })()`); await pause(600);
  const picked = at();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['three real ArrowRights move the block three columns in three steps', first.area === '3/2/7/8' && moved.area === '3/5/7/11' && moved.depth === first.depth + 3 && moved.place !== first.place],
    ['the third row pointed at draws the block at its first area, the model and the depth unchanged', pointed.open && pointed.place === first.place && pointed.area === moved.area && pointed.depth === moved.depth && pointed.banner.startsWith('Showing before ')],
    ['the pointer off the menu draws the block moved again', left.open && !left.banner && left.place === moved.place && left.area === moved.area && left.depth === moved.depth],
    ['a pick of the third row puts the first area in the model', !picked.open && !picked.banner && picked.area === first.area && picked.place === first.place && picked.depth === first.depth],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF undo step preview: ${name}: ${JSON.stringify({ first, moved, pointed, left, picked })}`); results.push({ name: `undo step preview: ${name}`, same: !!ok }); }
}
// Marks in the Undo history (history-marks.js, ours): a keyboard move, Cmd+Alt+S opens the name box filled with the time,
// 'Good' and Enter mark that step; three more moves; the Undo history shows a 'Mark: Good' divider above its fourth row, and
// Marks > Good undoes the three later moves in one pick; three Redos and the divider is back above the fourth row.
if (part('history-marks')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const s = fe.model.sections.find((x) => x.blocks.some((b) => b.type === 'text')), b = s.blocks.find((x) => x.type === 'text');
    fe.normalize(s.id); fe.select(s.id, b.id); await sleep(200);
    const start = fe.undoDepth;
    const key = (o, at = document.body) => { at.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...o })); return sleep(200); };
    const down = { key: 'ArrowDown', code: 'ArrowDown' };
    await key(down);
    const first = { json: JSON.stringify(fe.model), depth: fe.undoDepth };
    await key({ key: 'ß', code: 'KeyS', metaKey: true, altKey: true });
    const box = document.getElementById('history-mark'), input = box && box.querySelector('input');
    const asked = { open: !!box && !box.hidden, value: input ? input.value : null, focus: !!input && document.activeElement === input };
    if (input) { input.value = 'Good'; await key({ key: 'Enter', code: 'Enter' }, input); }
    const kept = !!box && box.hidden;
    fe.select(s.id, b.id); await sleep(100);
    for (let i = 0; i < 3; i++) await key(down);
    const moved = fe.undoDepth;
    const open = async () => { document.getElementById('undo').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); await sleep(150); return document.getElementById('undo-history'); };
    const above = (m) => { const row = m && m.querySelector('[data-steps="4"]:not([data-mark])'), d = row && row.previousElementSibling; return d && d.matches('[role=separator]') ? d.textContent.trim() : null; };
    let m = await open();
    const divider = above(m), others = m ? m.querySelectorAll('.undo-mark').length : 0;
    m.querySelector('[data-marks]')?.click(); await sleep(50);
    const good = [...m.querySelectorAll('[data-mark]')].find((x) => x.textContent.trim() === 'Good');
    const shown = !!good && !good.parentElement.hidden;
    good?.click(); await sleep(600);
    const picked = { json: JSON.stringify(fe.model), depth: fe.undoDepth, open: !m.hidden };
    for (let i = 0; i < 3; i++) { document.getElementById('redo').click(); await sleep(300); }
    m = await open(); const again = above(m); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    localStorage.clear();
    return JSON.stringify({ start, first: first.depth, asked, kept, moved, divider, others, shown, picked: { depth: picked.depth, open: picked.open, same: picked.json === first.json }, again }); })()`);
  const steps = [
    ['Cmd+Alt+S opens the name box filled with the time, its field focused', r.asked.open && /^\d\d:\d\d$/.test(r.asked.value || '') && r.asked.focus],
    ['Enter keeps the mark and closes the box', r.kept === true],
    ['four moves are four steps', r.first === r.start + 1 && r.moved === r.start + 4],
    ["a 'Mark: Good' divider sits above the fourth row, the only mark", r.divider === 'Mark: Good' && r.others === 1],
    ['Marks lists Good', r.shown === true],
    ['picking Marks > Good undoes back to the first move in one go', !r.picked.open && r.picked.same && r.picked.depth === r.moved - 3],
    ['three Redos bring the mark back above the fourth row', r.again === 'Mark: Good'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF history marks: ${name}: ${JSON.stringify(r)}`); results.push({ name: `history marks: ${name}`, same: !!ok }); }
}
// The Redo history (step-labels.js, ours): the same three named steps, then Cmd+Z three times; a right press on Redo lists
// them nearest first, the move on top; Escape gives the focus back to Redo; the third row redoes all three, the block hidden again.
if (part('step-labels-2')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const start = (evalJs(S, `(() => { const s = fe.model.sections.find((x) => x.blocks.some((b) => b.type === 'text')), b = s.blocks.find((x) => x.type === 'text');
    fe.normalize(s.id); fe.select(s.id, b.id); return JSON.stringify({ json: JSON.stringify(fe.model), depth: fe.undoDepth, bid: b.id }); })()`));
  const keys = (list) => evalJs(S, `(async () => { const key = (o) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...o })); return new Promise((r) => setTimeout(r, 200)); };
    for (const o of ${JSON.stringify(list)}) await key(o); return '1'; })()`);
  keys([{ key: 'ArrowDown', code: 'ArrowDown' }, { key: 'd', code: 'KeyD', metaKey: true }, { key: 'H', code: 'KeyH', metaKey: true, shiftKey: true }]);
  const read = () => (evalJs(S, `(() => { const m = document.getElementById('redo-history');
    return JSON.stringify({ open: !!m && !m.hidden, rows: m ? [...m.querySelectorAll('[role=menuitem]')].map((r) => r.textContent.trim()) : [], at: m ? [...m.querySelectorAll('[role=menuitem]')].indexOf(document.activeElement) : -1,
      onRedo: document.activeElement?.id === 'redo', depth: fe.undoDepth, json: JSON.stringify(fe.model) }); })()`));
  const stepped = read();
  const z = { key: 'z', code: 'KeyZ', metaKey: true }; keys([z, z, z]); await pause(200);
  const undone = read();
  const right = () => evalJs(S, `(() => { document.getElementById('redo').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return '1'; })()`);
  right(); await pause(150); const opened = read();
  evalJs(S, `(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); return '1'; })()`); await pause(100);
  const closed = read();
  right(); await pause(150);
  evalJs(S, `(() => { document.querySelectorAll('#redo-history [role=menuitem]')[2].click(); return '1'; })()`); await pause(600);
  const picked = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['three Cmd+Z undo the three named steps', stepped.depth === start.depth + 3 && undone.depth === start.depth && undone.json === start.json],
    ['a right press on Redo lists the three, the move first', opened.open && opened.rows.length === 3 && opened.rows[0].startsWith('Moved the Text') && opened.rows[1] === 'Duplicated a block' && opened.rows[2] === 'Hid on desktop with Cmd+Shift+H' && opened.at === 0],
    ['Escape closes and gives the focus to Redo', !closed.open && closed.onRedo && closed.depth === undone.depth],
    ['the third row redoes all three, the block hidden on desktop again', !picked.open && picked.depth === stepped.depth && picked.json === stepped.json],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF redo history: ${name}: ${JSON.stringify({ start: start.depth, stepped: { ...stepped, json: 0 }, undone: { ...undone, json: undone.json === start.json }, opened: { ...opened, json: 0 }, closed: { ...closed, json: 0 }, picked: { ...picked, json: picked.json === stepped.json } })}`); results.push({ name: `redo history: ${name}`, same: !!ok }); }
}
// Earlier saves (save-versions.js, ours): a real ArrowDown, Save, another ArrowDown, Save; a right press on Save lists the two
// saves newest first; the second row puts the first save's page back as one undo step with Save on; one Undo gives the
// twice-moved block back. At 720×450 with 10 saves the list ends inside the window and scrolls the 10th row into view.
if (part('save-versions')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const start = (evalJs(S, `(() => { const s = fe.model.sections[0], b = s.blocks[0]; fe.normalize(s.id); document.activeElement?.blur?.();
    fe.select(s.id, b.id); return JSON.stringify({ sid: s.id, bid: b.id }); })()`));
  const at = () => (evalJs(S, `(() => { const m = document.getElementById('save-versions'), b = fe.model.sections.find((x) => x.id === '${start.sid}').blocks.find((x) => x.id === '${start.bid}');
    return JSON.stringify({ area: b ? b.layout.desktop.area.join('/') : null, depth: fe.undoDepth, save: !document.getElementById('save').disabled,
      open: !!m && !m.hidden, rows: m ? [...m.querySelectorAll('[role=menuitem]')].map((r) => r.firstElementChild.textContent.trim()) : [] }); })()`));
  const save = () => evalJs(S, `(() => { document.getElementById('save').click(); return '1'; })()`);
  browser(S, 'press', 'ArrowDown'); await pause(300); save(); await pause(300);
  const first = at();
  evalJs(S, `(() => { fe.select('${start.sid}', '${start.bid}'); return '1'; })()`); await pause(100);
  browser(S, 'press', 'ArrowDown'); await pause(300); save(); await pause(300);
  const second = at();
  evalJs(S, `(() => { document.getElementById('save').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return '1'; })()`); await pause(150);
  const opened = at();
  evalJs(S, `(() => { document.querySelectorAll('#save-versions [role=menuitem]')[1]?.click(); return '1'; })()`); await pause(600);
  const picked = at();
  evalJs(S, `(() => { fe.undo(); return '1'; })()`); await pause(300);
  const undone = at();
  // A short window (1440 at 200 % zoom stands 720×450) with SAVES_KEPT = 10 saves: the list ends inside the window, and
  // nine real ArrowDowns reach the 10th row, scrolled into view with its focus ring whole (inside the window and the menu).
  evalJs(S, `(() => { const k = Object.keys(localStorage).find((x) => x.endsWith(':saves')), list = JSON.parse(localStorage.getItem(k) || '[]');
    if (list[0]) localStorage.setItem(k, JSON.stringify(Array.from({ length: 10 }, (_, i) => ({ ...list[0], at: list[0].at - i * 60000, id: list[0].at - i * 60000, name: undefined, pin: undefined }))));
    document.getElementById('save-versions').hidden = true; return '1'; })()`);
  viewport(S, 720, 450); await pause(500);
  evalJs(S, `(() => { document.getElementById('save').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return '1'; })()`); await pause(200);
  for (let n = 0; n < 9; n++) { browser(S, 'press', 'ArrowDown'); await pause(150); }
  const short = (evalJs(S, `(() => { const m = document.getElementById('save-versions'), a = document.activeElement, q = m.getBoundingClientRect(), r = a.getBoundingClientRect(), c = getComputedStyle(a);
    const ext = c.outlineStyle === 'none' ? 0 : Math.max(0, parseFloat(c.outlineOffset) + Math.max(parseFloat(c.outlineWidth), c.outlineStyle === 'auto' ? 2 : 0));
    const ring = [r.left - ext, r.top - ext, r.right + ext, r.bottom + ext], clips = getComputedStyle(m).overflowY !== 'visible';
    const port = [q.left + m.clientLeft, q.top + m.clientTop, q.left + m.clientLeft + m.clientWidth, q.top + m.clientTop + m.clientHeight];
    const inside = (b, o) => b[0] >= o[0] - 0.5 && b[1] >= o[1] - 0.5 && b[2] <= o[2] + 0.5 && b[3] <= o[3] + 0.5;
    return JSON.stringify({ open: !m.hidden, rows: m.querySelectorAll('[role=menuitem][data-save]').length, at: a.dataset?.save ?? null, ring: c.outlineStyle !== 'none' && a.matches(':focus-visible'),
      menu: [q.top, q.bottom].map(Math.round), win: [innerWidth, innerHeight], row: [r.top, r.bottom].map(Math.round), ext,
      ringIn: inside(ring, [0, 0, innerWidth, innerHeight]) && (!clips || inside(ring, port)) }); })()`));
  viewport(S, 1600, 1000); await pause(300);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['two saves of two different areas', !!first.area && !!second.area && first.area !== second.area && !second.save],
    ['a right press on Save lists 2 rows, newest first', opened.open && opened.rows.length === 2 && opened.rows.every((r) => /^Today \d\d:\d\d, \d+ sections?$/.test(r))],
    ['the second row brings the first save back as one step, Save on', !picked.open && picked.area === first.area && picked.depth === second.depth + 1 && picked.save],
    ['one Undo gives the moved area back', undone.area === second.area && undone.depth === second.depth],
    ['at 720×450 with 10 saves, the list ends inside the window and ArrowDown shows the 10th row', short.open && short.rows === 10 && short.at === '9' && short.ring && short.ringIn
      && short.menu[0] >= 0 && short.menu[1] <= short.win[1]],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF save versions: ${name}: ${JSON.stringify({ start, first, second, opened, picked, undone, short })}`); results.push({ name: `save versions: ${name}`, same: !!ok }); }
}
// A save pointed at in Save's menu (save-versions.js, ours): a real ArrowDown, Save, another ArrowDown, Save, Cmd+D; a right press on Save and
// the pointer on the second row draw the first save on the canvas, the block back at its first place and the copy gone,
// under 'Showing the save of'; the model keeps the copy. Escape draws the page as it is again, no undo step taken.
if (part('save-versions-2')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const start = (evalJs(S, `(() => { const s = fe.model.sections[0], b = s.blocks[0]; fe.normalize(s.id); document.activeElement?.blur?.();
    fe.select(s.id, b.id); return JSON.stringify({ sid: s.id, bid: b.id }); })()`));
  const at = () => (evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, m = document.getElementById('save-versions'), n = document.getElementById('save-preview-banner');
    const el = d.querySelector('.fe-block[data-block-id="${start.bid}"]'), q = el && el.getBoundingClientRect();
    return JSON.stringify({ place: q ? [q.left, q.top].map(Math.round).join(',') : null, drawn: d.querySelectorAll('.fe-block').length,
      blocks: fe.model.sections.reduce((t, s) => t + s.blocks.length, 0), depth: fe.undoDepth, open: !!m && !m.hidden,
      banner: n && !n.hidden ? n.textContent : '', diff: m ? [...m.querySelectorAll('.save-diff')].map((r) => r.textContent) : [] }); })()`));
  const save = () => evalJs(S, `(() => { document.getElementById('save').click(); return '1'; })()`);
  browser(S, 'press', 'ArrowDown'); await pause(300); save(); await pause(300);
  const first = at();
  evalJs(S, `(() => { fe.select('${start.sid}', '${start.bid}'); return '1'; })()`); await pause(100);
  browser(S, 'press', 'ArrowDown'); await pause(300); save(); await pause(300);
  evalJs(S, `(async () => { fe.select('${start.sid}', '${start.bid}'); await new Promise((r) => setTimeout(r, 100));
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', code: 'KeyD', metaKey: true, bubbles: true, cancelable: true })); return '1'; })()`); await pause(400);
  const now = at();
  evalJs(S, `(() => { document.getElementById('save').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return '1'; })()`); await pause(150);
  evalJs(S, `(() => { const r = document.querySelectorAll('#save-versions [role=menuitem]')[1]; r?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); return '1'; })()`); await pause(400);
  const pointed = at();
  evalJs(S, `(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); return '1'; })()`); await pause(400);
  const back = at();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the move and the copy are on the canvas', !!first.place && now.place !== first.place && now.drawn === first.drawn + 1 && now.blocks === first.blocks + 1],
    ['each row says what differs from the page now', pointed.diff.length === 2 && pointed.diff.every((t) => /^\d+ sections?, \d+ blocks? changed$/.test(t))],
    ['the second row pointed at draws the first save, the model keeps the copy', pointed.open && pointed.place === first.place && pointed.drawn === first.drawn && pointed.blocks === now.blocks && pointed.banner.startsWith('Showing the save of ')],
    ['Escape draws the page as it is again, no undo step', !back.open && !back.banner && back.place === now.place && back.drawn === now.drawn && back.depth === now.depth && pointed.depth === now.depth],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF save preview: ${name}: ${JSON.stringify({ start, first, now, pointed, back })}`); results.push({ name: `save preview: ${name}`, same: !!ok }); }
}
// Undo and Redo bring a change made off screen back into view and flash the blocks it touched (undo-reveal.js, ours): a real
// ArrowDown moves a block of the first section, the frame goes to the page's bottom, Cmd+Z scrolls the section back and the
// block flashes; a Cmd+Shift+Z with the section already in view leaves the scroll where it was.
if (part('undo-reveal')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const start = (evalJs(S, `(() => { const s = fe.model.sections[0], b = s.blocks[0]; fe.normalize(s.id); document.activeElement?.blur?.();
    fe.select(s.id, b.id); const now = fe.model.sections[0].blocks.find((x) => x.id === b.id);
    return JSON.stringify({ sid: s.id, bid: b.id, json: JSON.stringify(now), depth: fe.undoDepth }); })()`));
  browser(S, 'press', 'ArrowDown'); await pause(300);
  const at = () => (evalJs(S, `(() => { const w = document.getElementById('site-frame').contentWindow, d = w.document;
    const s = d.querySelector('section[data-section-id="${start.sid}"]'), b = fe.model.sections.flatMap((x) => x.blocks).find((x) => x.id === '${start.bid}');
    return JSON.stringify({ top: s ? s.getBoundingClientRect().top : null, y: w.scrollY, depth: fe.undoDepth, same: !!b && JSON.stringify(b) === ${JSON.stringify(start.json)}, flashed: [...(w.__flashed || [])] }); })()`));
  const moved = at();
  evalJs(S, `(() => { const w = document.getElementById('site-frame').contentWindow, d = w.document; w.scrollTo({ top: d.documentElement.scrollHeight, behavior: 'instant' });
    w.__flashed = new Set(); new w.MutationObserver((list) => { for (const m of list) if (m.target.classList?.contains('is-undo-flash')) w.__flashed.add(m.target.dataset.blockId || m.target.dataset.kid); })
      .observe(d.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] }); return '1'; })()`); await pause(200);
  const away = at();
  browser(S, 'press', 'Meta+z'); await pause(300);
  const undone = at();
  browser(S, 'press', 'Meta+Shift+z'); await pause(300);
  const redone = at();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['a real ArrowDown moves the block one step', moved.depth === start.depth + 1 && !moved.same],
    ['the frame at the page\'s bottom leaves the first section out of view', away.y > 0 && away.top < -1],
    ['Cmd+Z puts the block back and brings the first section into view', undone.same && undone.depth === start.depth && undone.top >= -1],
    ['the moved block carries the flash', undone.flashed.includes(start.bid)],
    ['Cmd+Shift+Z with the section in view leaves the scroll as it was', !redone.same && redone.depth === start.depth + 1 && redone.y === undone.y],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF undo reveal: ${name}: ${JSON.stringify({ start: { ...start, json: 0 }, moved, away, undone, redone })}`); results.push({ name: `undo reveal: ${name}`, same: !!ok }); }
}
// Find on the canvas (find-blocks.js, ours): Cmd+F with nothing selected opens a search bar with its box focused; 'apple'
// reads 1 of 2 with a's Text selected; Enter steps to c's Text, its section in view; Escape shuts the bar, c still selected.
if (part('find-blocks')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { fe.setBp('desktop');
    const text = (id, w) => ({ id, type: 'text', html: '<p>' + w + '</p>', layout: { desktop: { area: [1, 2, 3, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
    const sec = (id, w) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 24 }, blocks: [text('t' + id, w)] });
    fe.load({ version: 1, title: 't', sections: [sec('a', 'apple pie'), sec('b', 'pear'), sec('c', 'Apple tart')] }); await new Promise((r) => setTimeout(r, 300));
    fe.select(null); const f = document.getElementById('site-frame'); f.contentWindow.scrollTo(0, 0); f.focus(); f.contentDocument.body.focus(); await new Promise((r) => setTimeout(r, 150)); return 1; })()`);
  const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, bar = document.querySelector('[role=search]');
    const q = d.querySelector('section[data-section-id="c"]')?.getBoundingClientRect();
    return JSON.stringify({ bar: !!bar, focused: !!bar && bar.contains(document.activeElement) && document.activeElement.tagName === 'INPUT', count: bar?.querySelector('.find-blocks-count')?.textContent ?? null,
      picked: [...d.querySelectorAll('.fe-block[data-is-selected="true"]')].map((e) => e.dataset.blockId).join(','), cInView: !!q && q.top < W.innerHeight && q.bottom > 0 }); })()`);
  const before = read();
  browser(S, 'press', 'Meta+f'); await pause(250); const opened = read();
  evalJs(S, `(() => { const i = document.querySelector('[role=search] input'); if (!i) return 0; i.value = 'apple'; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`); await pause(300);
  const typed = read();
  browser(S, 'press', 'Enter'); await pause(300); const next = read();
  browser(S, 'press', 'Escape'); await pause(250); const closed = read();
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const steps = [
    ['nothing selected and no bar before', !before.bar && !before.picked],
    ['Meta+F opens a search bar with its box focused', opened.bar && opened.focused],
    ['apple reads 1 of 2 with a\'s Text selected', typed.count === '1 of 2' && typed.picked === 'ta'],
    ['Enter reads 2 of 2 with c\'s Text selected and in view', next.count === '2 of 2' && next.picked === 'tc' && next.cInView],
    ['Escape shuts the bar and c\'s Text stays selected', !closed.bar && closed.picked === 'tc'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF find blocks: ${name}: ${JSON.stringify({ before, opened, typed, next, closed })}`); results.push({ name: `find blocks: ${name}`, same: !!ok }); }
}
// Find skips what cannot be reached (find-blocks.js, ours): of two Texts with 'apple', the second hidden on desktop, the
// Desktop view reads 1 of 1 with the first selected and Enter keeps it; the Mobile view reads 1 of 2.
if (part('find-blocks-2')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { fe.setBp('desktop');
    const lay = (r, dh) => ({ desktop: { area: [r, 2, r + 2, 8], z: 1, justify: 'flex-start', align: 'flex-start', ...(dh ? { hidden: true } : {}) }, mobile: { area: [r, 2, r + 2, 10], z: 1, justify: 'flex-start', align: 'flex-start' } });
    fe.load({ version: 1, title: 't', sections: [{ id: 'a', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 24 }, blocks: [
      { id: 't1', type: 'text', html: '<p>apple one</p>', layout: lay(1) }, { id: 't2', type: 'text', html: '<p>apple two</p>', layout: lay(4, true) }] }] }); await new Promise((r) => setTimeout(r, 300));
    fe.select(null); const f = document.getElementById('site-frame'); f.contentWindow.scrollTo(0, 0); f.focus(); f.contentDocument.body.focus(); await new Promise((r) => setTimeout(r, 150)); return 1; })()`);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, bar = document.querySelector('.find-blocks');
    return JSON.stringify({ count: bar?.querySelector('.find-blocks-count')?.textContent ?? null, picked: [...d.querySelectorAll('.fe-block[data-is-selected="true"]')].map((e) => e.dataset.blockId).join(',') }); })()`);
  const type = () => evalJs(S, `(() => { const i = document.querySelector('.find-blocks-q'); if (!i) return 0; i.value = 'apple'; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); return 1; })()`);
  browser(S, 'press', 'Meta+f'); await pause(250);
  type(); await pause(300); const typed = read();
  browser(S, 'press', 'Enter'); await pause(300); const next = read();
  evalJs(S, `(() => { fe.setBp('mobile'); return 1; })()`); await pause(500);
  type(); await pause(300); const mobile = read();
  browser(S, 'press', 'Escape'); await pause(200);
  evalJs(S, `(() => { fe.select(null); fe.setBp('desktop'); return 1; })()`);
  const steps = [
    ['the Desktop view reads 1 of 1 with the shown Text selected', typed.count === '1 of 1' && typed.picked === 't1'],
    ['Enter keeps the shown Text', next.count === '1 of 1' && next.picked === 't1'],
    ['the Mobile view reads 1 of 2', mobile.count === '1 of 2'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF find hidden: ${name}: ${JSON.stringify({ typed, next, mobile })}`); results.push({ name: `find hidden: ${name}`, same: !!ok }); }
}
// Every match at once (find-marks.js, ours): 'apple' rings both matching Texts, the first also as the current one, and the
// strip by the canvas's edge holds 2 marks; a press on the second mark reads 2 of 2 with that Text selected; Escape clears all.
if (part('find-marks')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { fe.setBp('desktop');
    const text = (id, w) => ({ id, type: 'text', html: '<p>' + w + '</p>', layout: { desktop: { area: [1, 2, 3, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
    const sec = (id, w) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 24 }, blocks: [text('t' + id, w)] });
    fe.load({ version: 1, title: 't', sections: [sec('a', 'apple pie'), sec('b', 'apple tart'), sec('c', 'pear')] }); await new Promise((r) => setTimeout(r, 300));
    fe.select(null); const f = document.getElementById('site-frame'); f.contentWindow.scrollTo(0, 0); f.focus(); f.contentDocument.body.focus(); await new Promise((r) => setTimeout(r, 150)); return 1; })()`);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, bar = document.querySelector('.find-blocks');
    return JSON.stringify({ count: bar?.querySelector('.find-blocks-count')?.textContent ?? null, rings: document.querySelectorAll('.find-ring').length,
      current: [...document.querySelectorAll('.find-ring.is-current')].map((e) => e.dataset.findHit).join(','), marks: document.querySelectorAll('.find-marks-strip .find-mark').length,
      picked: [...d.querySelectorAll('.fe-block[data-is-selected="true"]')].map((e) => e.dataset.blockId).join(',') }); })()`);
  browser(S, 'press', 'Meta+f'); await pause(250);
  evalJs(S, `(() => { const i = document.querySelector('.find-blocks-q'); if (!i) return 0; i.value = 'apple'; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`); await pause(300);
  const typed = read();
  evalJs(S, `(() => { const m = document.querySelectorAll('.find-marks-strip .find-mark')[1]; if (!m) return 0; m.click(); return 1; })()`); await pause(300);
  const pressed = read();
  browser(S, 'press', 'Escape'); await pause(250); const closed = read();
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const steps = [
    ['apple rings 2 blocks, the first as the current one', typed.count === '1 of 2' && typed.rings === 2 && typed.current === '0' && typed.picked === 'ta'],
    ['the edge strip holds 2 marks', typed.marks === 2],
    ['a press on the second mark reads 2 of 2 with the second Text selected', pressed.count === '2 of 2' && pressed.picked === 'tb' && pressed.current === '1'],
    ['Escape leaves no rings and no marks', closed.count === null && closed.rings === 0 && closed.marks === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF find marks: ${name}: ${JSON.stringify({ typed, pressed, closed })}`); results.push({ name: `find marks: ${name}`, same: !!ok }); }
}
// Replace in the canvas find bar (find-blocks.js, ours): 'apple' to 'pear' with Replace All swaps it in two Texts, keeping
// the bold, and a Button label, in any case; the bar reads No results; one undo gives all three back.
if (part('find-blocks-3')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { fe.setBp('desktop');
    const lay = (r) => ({ desktop: { area: [r, 2, r + 2, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [r, 2, r + 2, 10], z: 1, justify: 'flex-start', align: 'flex-start' } });
    fe.load({ version: 1, title: 't', sections: [{ id: 'a', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 24 }, blocks: [
      { id: 't1', type: 'text', html: '<p>apple <b>pie</b></p>', layout: lay(1) }, { id: 't2', type: 'text', html: '<p>Apple tart</p>', layout: lay(4) },
      { id: 'b1', type: 'button', label: 'Buy apple', href: '/shop', layout: lay(7) }] }] }); await new Promise((r) => setTimeout(r, 300));
    fe.select(null); const f = document.getElementById('site-frame'); f.contentWindow.scrollTo(0, 0); f.focus(); f.contentDocument.body.focus(); await new Promise((r) => setTimeout(r, 150)); return 1; })()`);
  const read = () => evalJs(S, `(() => { const m = fe.model.sections[0].blocks, bar = document.querySelector('.find-blocks');
    return JSON.stringify({ t1: m[0].html, t2: m[1].html, b1: m[2].label, count: bar?.querySelector('.find-blocks-count')?.textContent ?? null, row: !!bar && !bar.querySelector('.find-blocks-row').hidden, depth: fe.undoDepth }); })()`);
  browser(S, 'press', 'Meta+f'); await pause(250);
  evalJs(S, `(() => { const i = document.querySelector('.find-blocks-q'); if (!i) return 0; i.value = 'apple'; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`); await pause(300);
  const typed = read();
  evalJs(S, `(() => { document.querySelector('.find-blocks-toggle')?.click(); const w = document.querySelector('.find-blocks-with'); if (!w) return 0; w.value = 'pear'; return 1; })()`); await pause(200);
  const opened = read();
  evalJs(S, `(() => { document.querySelector('[data-find-replace="all"]')?.click(); return 1; })()`); await pause(400);
  const all = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(300);
  const undone = read();
  browser(S, 'press', 'Escape'); await pause(200);
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const steps = [
    ['apple reads 1 of 3', typed.count === '1 of 3'],
    ['the Replace toggle opens the Replace row', !typed.row && opened.row],
    ['Replace All swaps the Texts keeping the bold', all.t1 === '<p>pear <b>pie</b></p>' && all.t2 === '<p>pear tart</p>'],
    ['Replace All swaps the Button label', all.b1 === 'Buy pear'],
    ['the bar reads No results', all.count === 'No results'],
    ['Replace All is one undo step', all.depth === typed.depth + 1],
    ['one undo gives all three back', undone.t1 === '<p>apple <b>pie</b></p>' && undone.t2 === '<p>Apple tart</p>' && undone.b1 === 'Buy apple'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF find replace: ${name}: ${JSON.stringify({ typed, opened, all, undone })}`); results.push({ name: `find replace: ${name}`, same: !!ok }); }
}
// The Find bar's Look in menu from the keyboard (find-lookin.js lookInKey, ours): real presses of ArrowDown on Look in open
// it on Words, ArrowDown moves to Link addresses, Space turns that on with the focus kept in the menu, Tab shuts it.
if (part('find-lookin')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { fe.setBp('desktop'); localStorage.removeItem('fluid-editor:find-lookin:v1');
    fe.load({ version: 1, title: 't', sections: [{ id: 'a', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 24 }, blocks: [
      { id: 't1', type: 'text', html: '<p>apple</p>', layout: { desktop: { area: [1, 2, 3, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] }); await new Promise((r) => setTimeout(r, 300));
    fe.select(null); const f = document.getElementById('site-frame'); f.focus(); f.contentDocument.body.focus(); await new Promise((r) => setTimeout(r, 150)); return 1; })()`);
  const read = () => evalJs(S, `(() => { const bar = document.querySelector('.find-blocks'), menu = bar?.querySelector('.find-lookin-menu'), a = document.activeElement;
    return JSON.stringify({ bar: !!bar, shut: menu ? menu.hidden : null, expanded: bar?.querySelector('.find-lookin-btn')?.getAttribute('aria-expanded') ?? null, on: a?.dataset?.findLook || (a?.matches?.('.find-lookin-btn') ? 'btn' : a?.className || a?.tagName),
      checked: bar ? [...bar.querySelectorAll('[data-find-look]')].filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => b.dataset.findLook).join() : null }); })()`);
  browser(S, 'press', 'Meta+f'); await pause(250);
  evalJs(S, `(() => { document.querySelector('.find-lookin-btn')?.focus(); return 1; })()`); await pause(100);
  const start = read();
  browser(S, 'press', 'ArrowDown'); await pause(200); const opened = read();
  browser(S, 'press', 'ArrowDown'); await pause(200); const moved = read();
  browser(S, 'press', 'Space'); await pause(300); const flipped = read();
  browser(S, 'press', 'Tab'); await pause(200); const tabbed = read();
  browser(S, 'press', 'Escape'); await pause(200);
  evalJs(S, `(() => { localStorage.removeItem('fluid-editor:find-lookin:v1'); fe.select(null); return 1; })()`);
  const steps = [
    ['the bar opens with Look in shut and Words alone on', start.bar && start.shut === true && start.expanded === 'false' && start.on === 'btn' && start.checked === 'words'],
    ['ArrowDown on Look in opens the menu on Words', opened.shut === false && opened.expanded === 'true' && opened.on === 'words'],
    ['ArrowDown moves to Link addresses', moved.shut === false && moved.on === 'links'],
    ['Space turns Link addresses on with the focus kept in the menu', flipped.checked === 'words,links' && flipped.shut === false && flipped.on === 'links'],
    ['Tab shuts the menu', tabbed.shut === true && tabbed.expanded === 'false' && !['words', 'links', 'alt', 'labels'].includes(tabbed.on)],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF find look in keys: ${name}: ${JSON.stringify({ start, opened, moved, flipped, tabbed })}`); results.push({ name: `find look in keys: ${name}`, same: !!ok }); }
}
// Keyboard focus shows on the Image focal point and the link pill (ours): a real Tab lands on each with a 2px solid ring,
// and a mouse press on the focal point shows none.
if (on) { const obj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  const ring = (sel) => obj(evalJs(S, `(() => { const e = document.querySelector('${sel}'), c = e && getComputedStyle(e);
    return JSON.stringify({ on: !!e && document.activeElement === e, style: c ? c.outlineStyle : 'missing', width: c ? c.outlineWidth : 'missing', at: e ? (() => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; })() : null }); })()`));
  const lay = { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } };
  const open = (block) => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 60, 40);
    const b = { ...${JSON.stringify({ layout: lay })}, ...${JSON.stringify(block)} }; if (b.type === 'image') b.src = c.toDataURL('image/png');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [b] }] }); await sleep(250);
    fe.select('s', b.id); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300);
    document.querySelector('#block-panel [data-btab="Content"]')?.click(); await sleep(200); return 1; })()`);
  // The focal point: focus it, then Shift+Tab off it and Tab back by real keys.
  open({ id: 'i', type: 'image', alt: '' });
  evalJs(S, `(() => { document.querySelector('#block-panel .bp-focal')?.focus(); return 1; })()`);
  browser(S, 'press', 'Shift+Tab'); await pause(100); browser(S, 'press', 'Tab'); await pause(150);
  const focalKey = ring('#block-panel .bp-focal');
  evalJs(S, `(() => { document.activeElement?.blur(); return 1; })()`); await pause(60);
  const p = ring('#block-panel .bp-focal').at;
  if (p) { mouse(S, 'move', p[0], p[1]); await pause(40); mouse(S, 'down', p[0], p[1], { buttons: 1 }); await pause(30); mouse(S, 'up', p[0], p[1]); await pause(300); }
  const focalMouse = ring('#block-panel .bp-focal');
  // The link pill: Attach link opens the URL editor with the field in focus; a real Shift+Tab goes to the pill.
  open({ id: 'b', type: 'button', label: 'b' });
  evalJs(S, `(() => { document.querySelector('#block-panel [data-link="open"]').click(); return 1; })()`); await pause(300);
  browser(S, 'press', 'Shift+Tab'); await pause(150);
  const pillKey = ring('#link-popover .lk-pill');
  evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`); await pause(200);
  const steps = [
    ['Tab to the focal point shows a 2px solid ring', focalKey.on && focalKey.style === 'solid' && focalKey.width === '2px'],
    ['a mouse press on the focal point shows none', !!p && focalMouse.style === 'none'],
    ['Shift+Tab to the link pill shows a 2px solid ring', pillKey.on && pillKey.style === 'solid' && pillKey.width === '2px'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF focus rings: ${name}: ${JSON.stringify({ focalKey, focalMouse, pillKey })}`); results.push({ name: `focus rings: ${name}`, same: !!ok }); }
}
// Check Page (page-check.js, ours): an Image with no alt text, a Text with an H1 then an H3 and a Button with no words list
// three rows; a press on the first selects the Image with its alt field focused; alt 'Cat' leaves two rows, Undo three.
if (part('page-check')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(async () => { fe.setBp('desktop');
    const lay = (r0, r1) => ({ desktop: { area: [r0, 2, r1, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [r0, 2, r1, 10], z: 1, justify: 'flex-start', align: 'flex-start' } });
    const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 60, 40);
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 16, mobile: 16 }, blocks: [
      { id: 'i', type: 'image', src: c.toDataURL('image/png'), layout: lay(1, 6) },
      { id: 't', type: 'text', html: '<h1>A</h1><h3>B</h3>', layout: lay(7, 11) },
      { id: 'b', type: 'button', label: '', href: '/about', layout: lay(12, 14) }] }] }); await new Promise((r) => setTimeout(r, 300));
    fe.select(null); document.getElementById('dev-toggle').click(); await new Promise((r) => setTimeout(r, 100));
    document.getElementById('page-check-open').click(); await new Promise((r) => setTimeout(r, 200)); return 1; })()`);
  const read = () => (evalJs(S, `(() => { const p = document.getElementById('page-check'), f = document.activeElement;
    return JSON.stringify({ open: !!p && !p.hidden, rows: p ? [...p.querySelectorAll('.page-check-row .page-check-what')].map((e) => e.textContent) : [], count: p?.querySelector('.page-check-count')?.textContent ?? null,
      sel: fe.sel ? fe.sel.bid : null, alt: !!f && f.matches('#block-panel input[data-content="alt"]') }); })()`));
  const opened = read();
  evalJs(S, `(() => { document.querySelector('#page-check .page-check-row')?.click(); return 1; })()`); await pause(400);
  const pressed = read();
  evalJs(S, `(() => { const i = document.querySelector('#block-panel input[data-content="alt"]'); if (!i) return 0; i.value = 'Cat'; i.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`); await pause(300);
  const fixed = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(300);
  const undone = read();
  evalJs(S, `(() => { const p = document.getElementById('page-check'); p?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`); await pause(200);
  const closed = read();
  const three = (r) => r.length === 3 && r[0] === 'Picture without alt text' && r[1].startsWith('Skipped heading level') && r[2] === 'Button with no words';
  const steps = [
    ['Check Page lists three rows: alt text, a skipped heading level, an empty button', opened.open && three(opened.rows)],
    ['a press on the first selects the Image with its alt field focused', pressed.sel === 'i' && pressed.alt],
    ['alt \'Cat\' leaves two rows', fixed.rows.length === 2 && !fixed.rows.includes('Picture without alt text')],
    ['Undo brings the alt row back', three(undone.rows)],
    ['Escape closes it', !closed.open],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF check page: ${name}: ${JSON.stringify({ opened, pressed, fixed, undone, closed })}`); results.push({ name: `check page: ${name}`, same: !!ok }); }
}
// Saved tiles from the keyboard (saved-sections.js, ours): three saved sections A, B, C; on A's tile ArrowRight goes to B,
// End to C; F2 opens C's rename box holding C, Escape gives the focus back to C's tile; Delete removes C with the Removed
// note and the focus on B's tile.
if (part('saved-sections')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const opened = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const entry = (k) => ({ id: 'saved' + k, name: k, section: { id: 'x' + k, theme: '', height: 'small', valign: 'top', gap: 11, rows: { desktop: 8, mobile: 2 }, blocks: [] } });
    localStorage.setItem('fe-saved-sections', JSON.stringify(['A', 'B', 'C'].map(entry)));
    const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('section.page-section')[0]; f.contentWindow.scrollTo(0, 0); await sleep(200);
    const q = sec.getBoundingClientRect(); sec.dispatchEvent(new f.contentWindow.PointerEvent('pointermove', { bubbles: true, clientX: q.left + 500, clientY: q.bottom - 40 })); await sleep(200);
    ([...document.querySelectorAll('#section-chrome [data-sc="add-section-below"]')].find((b) => b.getBoundingClientRect().width > 0) || document.querySelector('#section-chrome [data-sc="add-section-below"]'))?.click(); await sleep(250);
    const P = document.getElementById('add-section-panel'); P.querySelector('[data-as-cat="Saved"]')?.click(); await sleep(250);
    P.querySelector('[data-as-saved="savedA"]')?.focus(); await sleep(100); return JSON.stringify(!P.hidden); })()`);
  const read = () => evalJs(S, `(() => { const P = document.getElementById('add-section-panel'), a = document.activeElement, box = P.querySelector('[data-as-rename-input]');
    return JSON.stringify({ focus: a?.dataset?.asSaved || (a?.dataset?.asRenameInput != null ? 'box:' + a.dataset.asRenameInput : a?.tagName), box: box ? box.value : null,
      tiles: P.querySelectorAll('.as-saved-tile').length, note: P.querySelector('.as-saved-undo span')?.textContent || null }); })()`);
  const start = read();
  browser(S, 'press', 'ArrowRight'); await pause(150); const right = read();
  browser(S, 'press', 'End'); await pause(150); const end = read();
  browser(S, 'press', 'F2'); await pause(200); const f2 = read();
  browser(S, 'press', 'Escape'); await pause(200); const escaped = read();
  browser(S, 'press', 'Delete'); await pause(300); const removed = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['Saved opens with the focus on A\'s tile', !!opened && start.focus === 'savedA' && start.tiles === 3],
    ['ArrowRight puts the focus on B', right.focus === 'savedB'],
    ['End puts the focus on C', end.focus === 'savedC'],
    ['F2 opens C\'s rename box holding C, with the focus', f2.focus === 'box:savedC' && f2.box === 'C'],
    ['Escape gives the focus back to C\'s tile', escaped.focus === 'savedC' && escaped.box === null],
    ['Delete leaves two tiles, the Removed note and the focus on B', removed.tiles === 2 && removed.note === 'Removed C' && removed.focus === 'savedB'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF saved tile keys: ${name}: ${JSON.stringify({ start, right, end, f2, escaped, removed })}`); results.push({ name: `saved tile keys: ${name}`, same: !!ok }); }
}
// Show Grid (grid-toggle.js; ours): on the demo with nothing selected, a real Cmd+' draws every section's grid at rest, one
// .fe-grid-row a row; a block moved by a real ArrowDown leaves it drawn; Cmd+' again takes it away. In Preview the key draws
// nothing, and a grid that is on is gone there and back after it.
if (part('grid-toggle')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { sessionStorage.removeItem('fe-show-grid'); fe.setBp('desktop'); fe.select(null); return 1; })()`); await pause(300);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument;
    return JSON.stringify({ all: d.querySelectorAll('.fe-grid-row').length, sections: fe.model.sections.map((s) => { const e = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine');
      return { on: e?.dataset.gridIsVisible, rows: e ? e.querySelectorAll(':scope > .fe-grid-row').length : -1, want: s.rows.desktop }; }) }); })()`);
  const drawn = (r) => r.sections.length > 0 && r.sections.every((x) => x.on === 'true' && x.rows === x.want);
  const none = (r) => r.all === 0 && r.sections.every((x) => x.on !== 'true');
  const preview = () => { evalJs(S, `(() => { document.getElementById('preview').click(); return 1; })()`); };
  const fresh = read();
  browser(S, 'press', 'Meta+Quote'); await pause(300); const shown = read();
  const area0 = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const s = fe.model.sections[0], b = s.blocks.find((o) => o.layout?.desktop && !o.layout.desktop.hidden);
    fe.select(s.id, b.id); await sleep(200); const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[data-block-id="' + b.id + '"]'); if (!el.hasAttribute('tabindex')) el.tabIndex = -1; f.focus(); el.focus(); await sleep(100);
    return JSON.stringify({ id: b.id, area: b.layout.desktop.area.join('/') }); })()`);
  browser(S, 'press', 'ArrowDown'); await pause(400); const moved = read();
  const area1 = evalJs(S, `(() => JSON.stringify(fe.model.sections[0].blocks.find((o) => o.id === ${JSON.stringify(area0.id)}).layout.desktop.area.join('/')))()`);
  browser(S, 'press', 'Meta+Quote'); await pause(300); const hidden = read();
  evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`); await pause(200);
  preview(); await pause(400); browser(S, 'press', 'Meta+Quote'); await pause(300); const inPreview = read();
  preview(); await pause(400); const afterPreview = read();
  browser(S, 'press', 'Meta+Quote'); await pause(300); preview(); await pause(400); const onInPreview = read();
  preview(); await pause(400); const back = read();
  browser(S, 'press', 'Meta+Quote'); await pause(300); evalJs(S, `(() => { sessionStorage.removeItem('fe-show-grid'); return 1; })()`);
  const steps = [
    ['a fresh page shows no grid', none(fresh)],
    ["Cmd+' draws every section's grid, one row each of its rows", drawn(shown)],
    ['a real ArrowDown moves the selected block and the grid stays drawn', area1 !== area0.area && drawn(moved)],
    ["Cmd+' again leaves no grid row", none(hidden)],
    ["in Preview Cmd+' draws nothing, and nothing after it", none(inPreview) && none(afterPreview)],
    ['a grid that is on is gone in Preview and back after it', none(onInPreview) && drawn(back)],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF show grid: ${name}: ${JSON.stringify({ fresh, shown, area0, area1, moved, hidden, inPreview, afterPreview, onInPreview, back })}`); results.push({ name: `show grid: ${name}`, same: !!ok }); }
}
// Show Grid numbers (grid-numbers.js; ours): with Show Grid on, the demo's first section numbers its 24 columns along the top,
// '1' over the first column's left edge, and its rows down the left; Mobile view numbers 8 columns. A Shape on 2/3/5/9 held
// in a drag has columns 2 to 7 and rows 2 to 4 in bold. Cmd+' again leaves no number on the page.
if (part('grid-numbers')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { sessionStorage.removeItem('fe-show-grid'); fe.setBp('desktop'); fe.select(null); return 1; })()`); await pause(300);
  const read = (bp) => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, W = d.defaultView, s = fe.model.sections[0];
    const e = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine'), cs = W.getComputedStyle(e);
    const nums = (axis) => [...e.querySelectorAll(':scope > .fe-grid-num[data-axis="' + axis + '"]')];
    const one = nums('col').find((x) => x.textContent === '1'), left = e.getBoundingClientRect().left + parseFloat(cs.gridTemplateColumns) + parseFloat(cs.columnGap);
    return JSON.stringify({ all: d.querySelectorAll('.fe-grid-num').length, cols: nums('col').length, rows: nums('row').length, want: s.rows['${bp}'],
      dx: one ? Math.abs(one.getBoundingClientRect().left - left) : null, above: one ? one.getBoundingClientRect().bottom <= e.getBoundingClientRect().top + 1 : false }); })()`);
  browser(S, 'press', 'Meta+Quote'); await pause(300); const desk = read('desktop');
  evalJs(S, `(() => { fe.setBp('mobile'); return 1; })()`); await pause(600); const phone = read('mobile');
  evalJs(S, `(() => { fe.setBp('desktop'); return 1; })()`); await pause(600);
  const L = (d, m) => ({ desktop: { area: d, z: 1, justify: 'center', align: 'center' }, mobile: { area: m, z: 1, justify: 'center', align: 'center' } });
  const page = { version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks: [
    { id: 'a', type: 'shape', label: 'a', fill: '#ccc', layout: L([2, 3, 5, 9], [2, 2, 5, 10]) }] }] };
  const held = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.load(${JSON.stringify(page)}); await sleep(400);
    const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, e = d.querySelector('.fe-block[data-block-id="a"]');
    e.scrollIntoView({ block: 'center' }); await sleep(100); const q = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2, pointerId: 1, isPrimary: true };
    e.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, button: 0, buttons: 1 })); await sleep(50);
    d.documentElement.dispatchEvent(new W.PointerEvent('pointermove', { ...o, buttons: 1, clientX: o.clientX + 12 })); await sleep(50);
    d.documentElement.dispatchEvent(new W.PointerEvent('pointermove', { ...o, buttons: 1, clientX: o.clientX + 13 })); await sleep(200);
    const bold = (axis) => [...d.querySelectorAll('.fe-grid-num.is-held[data-axis="' + axis + '"]')].map((x) => x.textContent).join();
    const out = { cols: bold('col'), rows: bold('row'), area: fe.model.sections[0].blocks[0].layout.desktop.area.join('/') };
    d.documentElement.dispatchEvent(new W.PointerEvent('pointerup', { ...o, button: 0, buttons: 0, clientX: o.clientX + 13 })); await sleep(200);
    out.after = d.querySelectorAll('.fe-grid-num.is-held').length; out.left = d.querySelectorAll('.fe-grid-num').length;
    return JSON.stringify(out); })()`);
  browser(S, 'press', 'Meta+Quote'); await pause(300); const off = read('desktop');
  evalJs(S, `(() => { sessionStorage.removeItem('fe-show-grid'); return 1; })()`);
  const steps = [
    ["Cmd+' numbers the first section's 24 columns and each of its desktop rows", desk.cols === 24 && desk.rows === desk.want],
    ["the number 1 sits above the first row, over the first column's left edge within 2 px", desk.dx !== null && desk.dx <= 2 && desk.above],
    ['Mobile view numbers 8 columns and each of its phone rows', phone.cols === 8 && phone.rows === phone.want],
    ['a Shape on 2/3/5/9 held in a drag has columns 2 to 7 and rows 2 to 4 bold', held.area === '2/3/5/9' && held.cols === '2,3,4,5,6,7' && held.rows === '2,3,4'],
    ['let go, no number is bold and the numbers stay', held.after === 0 && held.left > 0],
    ["Cmd+' again leaves no number on the page", off.all === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF show grid numbers: ${name}: ${JSON.stringify({ desk, phone, held, off })}`); results.push({ name: `show grid numbers: ${name}`, same: !!ok }); }
}
// Show Grid guides (grid-guides.js; ours): on the demo with Show Grid on, a real press on the first section's column number 7
// pins one vertical guide and the section's model holds { axis: 'col', n: 7 }; a real drag of a narrow block whose left edge
// lands on column 7's line turns the guide solid while held, and not after; the saved page.html holds no guide element; a
// press on 7 again leaves no guide; Alt+press on a number clears the section's guides.
if (part('grid-guides')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { sessionStorage.removeItem('fe-show-grid'); fe.setBp('desktop'); fe.select(null); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); return 1; })()`); await pause(300);
  browser(S, 'press', 'Meta+Quote'); await pause(300);
  // Where column number 7 (or row number 2) of the first section is, in the page's coordinates, and whether a press there reaches it.
  const num = (axis, n) => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, fr = f.getBoundingClientRect(), s = fe.model.sections[0];
    const el = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine > .fe-grid-num[data-axis="${axis}"][data-n="${n}"]'); if (!el) return JSON.stringify(null);
    const q = el.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
    return JSON.stringify({ at: [Math.round(fr.left + x), Math.round(fr.top + y)], hit: d.elementFromPoint(x, y) === el && document.elementFromPoint(fr.left + x, fr.top + y) === f }); })()`);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, s = fe.model.sections[0], e = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine');
    return JSON.stringify({ guides: JSON.stringify(s.guides || []), cols: e.querySelectorAll(':scope > .fe-grid-guide.is-col').length, all: d.querySelectorAll('.fe-grid-guide').length,
      solid: d.querySelectorAll('.fe-grid-guide.is-touched').length, sel: !!d.querySelector('.fe-indicator') }); })()`);
  const press = async (p, mods = []) => { if (!p) return; mouse(S, 'move', ...p.at, { mods }); await pause(60); mouse(S, 'down', ...p.at, { buttons: 1, mods }); await pause(40); mouse(S, 'up', ...p.at, { mods }); await pause(300); };
  const seven = num('col', 7); await press(seven); const pinned = read();
  // A block at most 6 columns wide, not on line 8 yet, whose middle a press reaches; dx: the pointer move that puts its left edge on line 8.
  const blk = evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, fr = f.getBoundingClientRect(), s = fe.model.sections[0];
    const e = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine'), cs = W.getComputedStyle(e), pitch = parseFloat(cs.gridTemplateColumns.split(' ')[1]) + parseFloat(cs.columnGap);
    for (const b of s.blocks) { const a = b.layout?.desktop?.area, el = d.querySelector('.fe-block[data-block-id="' + b.id + '"]'); if (!a || b.layout.desktop.hidden || b.locked || !el || a[3] - a[1] > 6 || a[1] === 8) continue;
      const q = el.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; if (y < 0 || y > W.innerHeight || !el.contains(d.elementFromPoint(x, y))) continue;
      return JSON.stringify({ id: b.id, area: a.join('/'), at: [Math.round(fr.left + x), Math.round(fr.top + y)], dx: Math.round((8 - a[1]) * pitch) }); }
    return JSON.stringify(null); })()`);
  let held = null, dropped = null;
  if (blk) {
    const [x, y] = blk.at, sign = Math.sign(blk.dx);
    mouse(S, 'move', x, y); await pause(60); mouse(S, 'down', x, y, { buttons: 1 }); await pause(60);
    for (const dx of [4 * sign, 12 * sign, Math.round(blk.dx / 3), Math.round((2 * blk.dx) / 3), blk.dx]) { mouse(S, 'move', x + dx, y, { buttons: 1 }); await pause(60); }
    await pause(200); held = read();
    mouse(S, 'up', x + blk.dx, y); await pause(400);
    dropped = { ...read(), area: evalJs(S, `(() => JSON.stringify(fe.model.sections[0].blocks.find((o) => o.id === ${JSON.stringify(blk.id)}).layout.desktop.area.join('/')))()`) };
    evalJs(S, `(() => { fe.undo(); return '1'; })()`); await pause(300);
  }
  browser(S, 'click', '#save'); await pause(400);
  const published = evalJs(S, `(async () => { const f = document.createElement('iframe'); f.src = 'page.html?saved'; document.body.append(f);
    for (let i = 0; i < 100 && f.contentDocument?.documentElement.dataset.rendered !== 'true'; i++) await new Promise((r) => setTimeout(r, 100));
    const d = f.contentDocument, out = { sections: d?.querySelectorAll('section').length || 0, guides: d?.querySelectorAll('.fe-grid-guide, [data-guide]').length ?? -1 }; f.remove(); return JSON.stringify(out); })()`);
  const again = num('col', 7); await press(again); const unpinned = read();
  await press(num('col', 7)); await press(num('row', 2)); const two = read();
  await press(num('col', 3), ['Alt']); const cleared = read();
  browser(S, 'press', 'Meta+Quote'); await pause(300); evalJs(S, `(() => { sessionStorage.removeItem('fe-show-grid'); localStorage.clear(); return 1; })()`);
  const steps = [
    ['a real press reaches the first section\'s column number 7', !!seven && seven.hit],
    ['the press pins one vertical guide and the model holds column 7', pinned.cols === 1 && pinned.all === 1 && pinned.guides === '[{"axis":"col","n":7}]' && !pinned.sel],
    ['the guide is dashed at rest', pinned.solid === 0],
    ['the first section has a block up to 6 columns wide off line 8', !!blk],
    ['a real drag of it with its left edge on column 7\'s line marks the guide solid while held', !!held && held.solid === 1 && held.all === 1],
    ['let go on 8, the guide is dashed again and stays', !!dropped && dropped.area.split('/')[1] === '8' && dropped.solid === 0 && dropped.all === 1],
    ['the saved page.html draws its sections and holds no guide element', published.sections > 0 && published.guides === 0],
    ['a press on 7 again leaves no guide, in the canvas or the model', !!again && unpinned.all === 0 && unpinned.guides === '[]'],
    ['Alt+press on a number clears the section\'s two guides', two.all === 2 && cleared.all === 0 && cleared.guides === '[]'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF show grid guides: ${name}: ${JSON.stringify({ seven, pinned, blk, held, dropped, published, again, unpinned, two, cleared })}`); results.push({ name: `show grid guides: ${name}`, same: !!ok }); }
}
// Gutter drag (gap-drag.js; ours): on the demo with Show Grid on, a real mouse over the gutter between columns 4 and 5 of the
// first section, off its blocks, shows the handle and the resize cursor; a drag 6 px right grows the section's gap by 6 px and
// the canvas gutters with it. Escape mid-drag on a second try leaves that gap; one fe.undo() gives the first gap back.
if (part('gap-drag')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { sessionStorage.removeItem('fe-show-grid'); fe.setBp('desktop'); fe.select(null); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); return 1; })()`); await pause(300);
  browser(S, 'press', 'Meta+Quote'); await pause(300);
  // The middle of that gutter at a height no block covers, in the page's coordinates, with what the canvas shows.
  const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, fr = f.getBoundingClientRect(), s = fe.model.sections[0];
    const e = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine'), cs = W.getComputedStyle(e), r = e.getBoundingClientRect(), cg = parseFloat(cs.columnGap);
    const cols = cs.gridTemplateColumns.split(' ').map(parseFloat); let x = r.left; for (let i = 0; i < 5; i++) x += cols[i] + cg; x -= cg / 2;
    const ys = []; for (let y = Math.max(r.top, 0) + 2; y < Math.min(r.bottom, W.innerHeight) - 2; y += 3) { const t = d.elementFromPoint(x, y); if (t && e.contains(t) && !t.closest('.fe-block') && document.elementFromPoint(fr.left + x, fr.top + y) === f) ys.push(y); }
    const y = ys[Math.floor(ys.length / 2)];
    return JSON.stringify({ gap: s.gap, css: cg, at: y === undefined ? null : [Math.round(fr.left + x), Math.round(fr.top + y)], handle: !!d.querySelector('.fe-gap-handle'),
      cursor: d.documentElement.classList.contains('fe-gap-col'), label: d.querySelector('.fe-gap-label')?.textContent || null }); })()`);
  const start = read(); let hover = null, mid = null, dropped = null, esc = null, undone = null;
  if (start.at) {
    const [x, y] = start.at;
    mouse(S, 'move', x - 40, y); await pause(60); mouse(S, 'move', x, y); await pause(200); hover = read();
    mouse(S, 'down', x, y, { buttons: 1 }); await pause(60);
    for (const dx of [2, 4, 6]) { mouse(S, 'move', x + dx, y, { buttons: 1 }); await pause(60); }
    await pause(150); mid = read();
    mouse(S, 'up', x + 6, y); await pause(300); dropped = read();
    if (dropped.at) {
      const [x2, y2] = dropped.at;
      mouse(S, 'move', x2, y2); await pause(200); mouse(S, 'down', x2, y2, { buttons: 1 }); await pause(60);
      for (const dx of [3, 6, 9]) { mouse(S, 'move', x2 + dx, y2, { buttons: 1 }); await pause(60); }
      browser(S, 'press', 'Escape'); await pause(200); mouse(S, 'up', x2 + 9, y2); await pause(300); esc = read();
    }
    evalJs(S, `(() => { fe.undo(); return '1'; })()`); await pause(300); undone = read();
  }
  browser(S, 'press', 'Meta+Quote'); await pause(300); evalJs(S, `(() => { sessionStorage.removeItem('fe-show-grid'); return 1; })()`);
  const g0 = start.gap;
  const steps = [
    ['the first section has a gutter between columns 4 and 5 off its blocks', !!start.at && !start.handle],
    ['pointing at it shows the handle and the column resize cursor', !!hover && hover.handle && hover.cursor],
    ['mid-drag the value shows beside the handle', !!mid && mid.label === `${g0 + 6} px`],
    ['a drag 6 px right grows the gap by 6 px, the canvas gutters that wide, the handle gone', !!dropped && dropped.gap === g0 + 6 && dropped.css === g0 + 6 && !dropped.handle],
    ['Escape mid-drag on a second try leaves that gap', !!esc && esc.gap === g0 + 6 && esc.css === g0 + 6 && !esc.handle],
    ['one fe.undo() gives the first gap', !!undone && undone.gap === g0 && undone.css === g0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF gutter drag: ${name}: ${JSON.stringify({ start, hover, mid, dropped, esc, undone })}`); results.push({ name: `gutter drag: ${name}`, same: !!ok }); }
}
// Show Hidden Blocks (hidden-show.js; ours): section s1 has a Shape 'a' on 2/2/4/6 hidden on desktop, s2 a Text 't' hidden
// on mobile. A real press on the switch draws one faded box in s1 on a's area and none in s2; in Mobile view one in s2 and none
// in s1. Back on desktop a click on the box's Display Block shows a there again and the box goes; one undo hides it again.
if (part('hidden-show')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const L = (d, m, dh, mh) => ({ desktop: { area: d, z: 1, justify: 'center', align: 'center', ...(dh ? { hidden: true } : {}) }, mobile: { area: m, z: 1, justify: 'center', align: 'center', ...(mh ? { hidden: true } : {}) } });
  const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks });
  const page = { version: 1, title: 't', sections: [sec('s1', [{ id: 'a', type: 'shape', label: 'a', fill: '#ccc', layout: L([2, 2, 4, 6], [1, 1, 3, 9], true, false) }]),
    sec('s2', [{ id: 't', type: 'text', html: '<p>hidden on phones</p>', layout: L([1, 2, 3, 8], [1, 1, 3, 9], false, true) }])] };
  evalJs(S, `(async () => { sessionStorage.removeItem('fe-show-hidden'); fe.setBp('desktop'); fe.load(${JSON.stringify(page)}); await new Promise((res) => setTimeout(res, 400)); return 1; })()`);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument;
    const boxes = (sid) => [...d.querySelectorAll('section[data-section-id="' + sid + '"] .fluid-engine > .fe-hidden-box')].map((e) => ({ for: e.dataset.for, area: e.style.gridArea.replace(/ /g, '') }));
    const a = fe.model.sections[0].blocks[0];
    return JSON.stringify({ s1: boxes('s1'), s2: boxes('s2'), on: document.getElementById('hidden-toggle').getAttribute('aria-checked'), hidden: !!a.layout.desktop.hidden }); })()`);
  const off = read();
  // The switch is in the View menu (view-menu.js): open it, press the switch, close it, all by real clicks.
  browser(S, 'click', '#view-toggle'); await pause(150); browser(S, 'click', '#hidden-toggle'); await pause(300); browser(S, 'click', '#view-toggle'); await pause(100); const desk = read();
  evalJs(S, `(() => { fe.setBp('mobile'); return 1; })()`); await pause(600); const phone = read();
  evalJs(S, `(() => { fe.setBp('desktop'); return 1; })()`); await pause(600); const back = read();
  const at = evalJs(S, `(() => { const btn = document.getElementById('site-frame').contentDocument.querySelector('.fe-hidden-box[data-for="a"] .fe-hidden-display'); if (!btn) return JSON.stringify(null); btn.click(); return JSON.stringify(btn.textContent); })()`); await pause(400); const shown = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(400); const undone = read();
  browser(S, 'click', '#view-toggle'); await pause(150); browser(S, 'click', '#hidden-toggle'); await pause(300); browser(S, 'click', '#view-toggle'); await pause(100); const offAgain = read();
  evalJs(S, `(() => { sessionStorage.removeItem('fe-show-hidden'); return 1; })()`);
  const steps = [
    ['off at first: no box', off.on === 'false' && !off.s1.length && !off.s2.length],
    ["the switch draws one box in s1 on a's area and none in s2", desk.on === 'true' && desk.s1.length === 1 && desk.s1[0].for === 'a' && desk.s1[0].area === '2/2/4/6' && !desk.s2.length],
    ['in Mobile view one box in s2 and none in s1', phone.s2.length === 1 && phone.s2[0].for === 't' && !phone.s1.length],
    ['back on desktop the box in s1 again', back.s1.length === 1 && !back.s2.length],
    ['Display Block shows a on desktop and the box is gone', at === 'Display Block' && !shown.hidden && !shown.s1.length],
    ['one undo hides it again, its box back', undone.hidden && undone.s1.length === 1],
    ['the switch again leaves no box', offAgain.on === 'false' && !offAgain.s1.length && !offAgain.s2.length],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF show hidden blocks: ${name}: ${JSON.stringify({ off, desk, phone, back, at, shown, undone, offAgain })}`); results.push({ name: `show hidden blocks: ${name}`, same: !!ok }); }
}
// Animations (anim-badges.js; ours): Shapes 'a' with one On Appear row (switched off on the phone only), 'b' with On Hover
// and Loop rows, 'c' with none. The switch marks a 'On Appear' and b '2', c not; a press on a's mark selects a with its
// Edit panel on the Animation tab; in Mobile view a has no mark and b keeps its '2'.
if (part('anim-badges')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const L = (d, m) => ({ desktop: { area: d, z: 1, justify: 'center', align: 'center' }, mobile: { area: m, z: 1, justify: 'center', align: 'center' } });
  const REST = ['100%', '0°', '100%', '100%', '0px', '0px', '0°', '0°'];
  const appear = { trigger: 'appear', preset: 'custom', ease: 'Out', duration: '0.4s', delay: '0s', when: 'Block', screen: '0%', edge: 'Top', start: REST, end: REST, phone: { off: true } };
  const hover = { trigger: 'hover', preset: 'custom', ease: 'Out', duration: '0.4s', delay: '0s', end: REST };
  const loop = { trigger: 'loop', preset: 'custom', type: 'Continuous', ease: 'Out', duration: '0.4s', delay: '0s', end: REST };
  const shape = (id, d, m, animations) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: L(d, m), ...(animations ? { animations } : {}) });
  const page = { version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 12 }, blocks: [
    shape('a', [2, 2, 5, 8], [1, 1, 4, 9], [appear]), shape('b', [2, 9, 5, 15], [5, 1, 8, 9], [hover, loop]), shape('c', [2, 16, 5, 22], [9, 1, 12, 9])] }] };
  evalJs(S, `(async () => { sessionStorage.removeItem('fe-anim-marks'); fe.setBp('desktop'); fe.load(${JSON.stringify(page)}); await new Promise((res) => setTimeout(res, 400)); return 1; })()`);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument;
    const marks = Object.fromEntries([...d.querySelectorAll('.fluid-engine > .fe-anim-mark-box')].map((e) => [e.dataset.for, e.querySelector('.fe-anim-mark')?.textContent ?? null]));
    const p = document.getElementById('block-panel'), t = p.querySelector('[data-btab="Animation"]');
    return JSON.stringify({ marks, on: document.getElementById('anim-marks-toggle').getAttribute('aria-checked'), sel: fe.sel?.bid ?? null, panel: !p.hidden, tab: t?.getAttribute('aria-selected') ?? null }); })()`);
  const off = read();
  evalJs(S, `(() => { document.getElementById('anim-marks-toggle').click(); return 1; })()`); await pause(300); const desk = read();
  const pressed = evalJs(S, `(() => { const btn = document.getElementById('site-frame').contentDocument.querySelector('.fe-anim-mark-box[data-for="a"] .fe-anim-mark'); if (!btn) return JSON.stringify(null); btn.click(); return JSON.stringify(btn.textContent); })()`); await pause(500); const opened = read();
  evalJs(S, `(() => { fe.select(null); fe.setBp('mobile'); return 1; })()`); await pause(600); const phone = read();
  evalJs(S, `(() => { fe.setBp('desktop'); sessionStorage.removeItem('fe-anim-marks'); localStorage.removeItem('fluid-editor:view:v1'); return 1; })()`); await pause(400);
  const steps = [
    ['off at first: no mark', off.on === 'false' && !Object.keys(off.marks).length],
    ["the switch marks a 'On Appear' and b '2', c not", desk.on === 'true' && desk.marks.a === 'On Appear' && desk.marks.b === '2' && !('c' in desk.marks)],
    ["a press on a's mark selects a with its Edit panel on the Animation tab", pressed === 'On Appear' && opened.sel === 'a' && opened.panel && opened.tab === 'true'],
    ['in Mobile view, its row off on the phone, a has no mark and b keeps its 2', !('a' in phone.marks) && phone.marks.b === '2' && !('c' in phone.marks)],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF animation marks: ${name}: ${JSON.stringify({ off, desk, pressed, opened, phone })}`); results.push({ name: `animation marks: ${name}`, same: !!ok }); }
}
// Phone order (phone-numbers.js; ours): one section with Shapes 'a' (phone 5/2/7/10), 'b' (1/2/3/10) and 'c' (3/2/5/10, hidden
// on mobile). In Mobile view the Phone order switch draws two numbers, b 1 and a 2; a's Move Up turns them round; desktop has none.
if (part('phone-numbers')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const L = (m, mh) => ({ desktop: { area: [1, 2, 3, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: m, z: 1, justify: 'center', align: 'center', ...(mh ? { hidden: true } : {}) } });
  const shape = (id, m, mh) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: L(m, mh) });
  const page = { version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 12 }, blocks: [shape('a', [5, 2, 7, 10]), shape('b', [1, 2, 3, 10]), shape('c', [3, 2, 5, 10], true)] }] };
  evalJs(S, `(async () => { sessionStorage.removeItem('fluid-editor:phone-order:v1'); fe.setBp('desktop'); fe.load(${JSON.stringify(page)}); await new Promise((res) => setTimeout(res, 400)); fe.setBp('mobile'); return 1; })()`); await pause(600);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument;
    const nums = Object.fromEntries([...d.querySelectorAll('.fluid-engine > .fe-phone-num')].map((e) => [e.dataset.for, e.textContent]));
    return JSON.stringify({ nums, on: document.querySelector('.phone-width .pw-order')?.getAttribute('aria-checked') ?? null }); })()`);
  const off = read();
  browser(S, 'click', '.phone-width .pw-order'); await pause(300); const on = read();
  evalJs(S, `(() => { fe.select('s', 'a'); return 1; })()`); await pause(400);
  browser(S, 'click', '#block-toolbar [data-tb="up"]'); await pause(400); const moved = read();
  evalJs(S, `(() => { fe.setBp('desktop'); return 1; })()`); await pause(500); const desk = read();
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-order:v1'); localStorage.removeItem('fluid-editor:view:v1'); return 1; })()`);
  const steps = [
    ['off at first: no number', off.on === 'false' && !Object.keys(off.nums).length],
    ['the switch numbers two blocks: b 1, a 2, hidden c none', on.on === 'true' && Object.keys(on.nums).length === 2 && on.nums.b === '1' && on.nums.a === '2'],
    ["a's Move Up: a 1, b 2", Object.keys(moved.nums).length === 2 && moved.nums.a === '1' && moved.nums.b === '2'],
    ['desktop has no number', !Object.keys(desk.nums).length],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone order: ${name}: ${JSON.stringify({ off, on, moved, desk })}`); results.push({ name: `phone order: ${name}`, same: !!ok }); }
}
// The Removed note (undo-toast.js; ours): on the demo a real Backspace on a selected block shows a [role=status] .undo-toast
// 'Removed 1 block' with an Undo button; a real press on Undo brings the block back and the note goes. Remove Section on the
// first section shows 'Removed a section'; a real ArrowDown on a selected block after it hides the note.
if (part('undo-toast')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { fe.setBp('desktop'); fe.select(null); return 1; })()`); await pause(300);
  const read = (sid) => evalJs(S, `(() => { const t = document.querySelector('#stage .undo-toast'), s = fe.model.sections.find((o) => o.id === ${JSON.stringify(sid || '')});
    return JSON.stringify({ shown: !!t && !t.hidden, role: t?.getAttribute('role'), text: t?.querySelector('span')?.textContent || '', undo: t?.querySelector('button')?.textContent || '',
      blocks: s ? s.blocks.length : -1, sections: fe.model.sections.length, first: fe.model.sections[0]?.id }); })()`);
  // Selects a free block of section k in view and gives it the focus, as a press would.
  const pick = (k) => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const s = fe.model.sections[${k}], b = s.blocks.find((o) => !o.locked && !o.children && o.layout?.desktop && !o.layout.desktop.hidden);
    const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[data-block-id="' + b.id + '"]'); el.scrollIntoView({ block: 'center' }); await sleep(200);
    fe.select(s.id, b.id); await sleep(200); if (!el.hasAttribute('tabindex')) el.tabIndex = -1; f.focus(); el.focus(); await sleep(100);
    return JSON.stringify({ sid: s.id, bid: b.id, area: b.layout.desktop.area.join('/') }); })()`);
  const first = pick(0); const start = read(first.sid);
  browser(S, 'press', 'Backspace'); await pause(400); const removed = read(first.sid);
  const at = evalJs(S, `(() => { const q = document.querySelector('#stage .undo-toast button')?.getBoundingClientRect(); return JSON.stringify(q ? [q.left + q.width / 2, q.top + q.height / 2] : null); })()`);
  if (at) { mouse(S, 'move', at[0], at[1]); await pause(40); mouse(S, 'down', at[0], at[1], { buttons: 1 }); await pause(30); mouse(S, 'up', at[0], at[1]); await pause(400); }
  const undone = read(first.sid);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.select(null); await sleep(100); const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
    const sec = d.querySelectorAll('section.page-section')[0]; sec.scrollIntoView(); await sleep(250); const q = sec.getBoundingClientRect();
    sec.dispatchEvent(new W.PointerEvent('pointermove', { bubbles: true, clientX: q.left + 500, clientY: q.top + Math.min(q.height, 400) / 2 })); await sleep(250);
    document.querySelector('#section-chrome [data-sc="remove"]').click(); await sleep(300); return 1; })()`);
  const sectionGone = read();
  pick(0); browser(S, 'press', 'ArrowDown'); await pause(400); const moved = read();
  const steps = [
    ['a real Backspace shows a [role=status] .undo-toast reading Removed 1 block, with Undo', removed.shown && removed.role === 'status' && removed.text === 'Removed 1 block' && removed.undo === 'Undo' && removed.blocks === start.blocks - 1],
    ['a real press on its Undo brings the block back and the note goes', !!at && undone.blocks === start.blocks && !undone.shown],
    ['Remove Section on the first section shows Removed a section', sectionGone.sections === start.sections - 1 && sectionGone.first !== start.first && sectionGone.shown && sectionGone.text === 'Removed a section'],
    ['a real ArrowDown on a block after it hides the note', !moved.shown],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF removed note: ${name}: ${JSON.stringify({ first, start, removed, at, undone, sectionGone, moved })}`); results.push({ name: `removed note: ${name}`, same: !!ok }); }
}
// The site footer on the canvas (footer-edit.js, ours): on the demo the frame holds #footer-sections after the last page
// section, with an Edit Footer button; a press on it lets the footer's first block be selected, and a real ArrowDown moves it
// one row in model.footer, the page's sections unchanged; one fe.undo() moves it back.
if (part('footer-edit')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => (evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, f = fe.model.footer?.[0], b = f?.blocks[0];
    const foot = d.getElementById('footer-sections'), last = [...d.querySelectorAll('main#page > .page-section')].at(-1);
    return JSON.stringify({ foot: !!foot, after: !!foot && !!last && !!(last.compareDocumentPosition(foot) & Node.DOCUMENT_POSITION_FOLLOWING),
      button: d.querySelector('[data-footer-edit]')?.textContent || '', sid: f?.id, bid: b?.id, area: b?.layout.desktop.area.join('/'), page: JSON.stringify(fe.model.sections), depth: fe.undoDepth }); })()`));
  evalJs(S, `(() => { fe.setBp('desktop'); fe.select(null); return 1; })()`); await pause(200);
  const start = read();
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const d = document.getElementById('site-frame').contentDocument;
    d.querySelector('[data-footer-edit]').click(); await sleep(300); document.activeElement?.blur?.(); fe.normalize(${JSON.stringify(start.sid || '')});
    fe.select(${JSON.stringify(start.sid || '')}, ${JSON.stringify(start.bid || '')}); await sleep(200); return 1; })()`);
  const opened = read();
  browser(S, 'press', 'ArrowDown'); await pause(400);
  const moved = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(300);
  const undone = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const down = (a) => a && a.split('/').map(Number);
  const steps = [
    ['the frame holds #footer-sections after the last page section', start.foot && start.after],
    ['an Edit Footer button shows', start.button === 'Edit Footer'],
    ['a press on it turns it to Done Editing Footer', opened.button === 'Done Editing Footer'],
    ['a real ArrowDown moves the footer\'s first block one row, one undo step', !!start.area && JSON.stringify(down(moved.area)) === JSON.stringify(down(opened.area).map((v, k) => k % 2 ? v : v + 1)) && moved.depth === opened.depth + 1],
    ['the page\'s sections are unchanged', moved.page === start.page],
    ['one fe.undo() moves it back', undone.area === opened.area && undone.depth === opened.depth],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF site footer: ${name}: ${JSON.stringify({ start: { ...start, page: 0 }, opened: { ...opened, page: 0 }, moved: { ...moved, page: 0 }, undone: { ...undone, page: 0 } })}`); results.push({ name: `site footer: ${name}`, same: !!ok }); }
}
// The footer's own sections (footer-sections.js, ours): on the demo, with Edit Footer on, the rule's Add Section adds a blank
// section at the footer's end; a hover on the first marks it 'Footer section 1 of …', and its Duplicate copies it with new ids,
// Move Down takes it one place down, and Remove on the blank takes that off. One undo step each; one fe.undo() brings the
// blank back and Redo takes it again. After Done Editing Footer, Save keeps the n+1 sections for every page.
if (part('footer-sections')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { fe.setBp('desktop'); fe.select(null); return 1; })()`); await pause(200);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const d = document.getElementById('site-frame').contentDocument;
    const press = async (act) => { d.querySelector('[data-footer-sec="' + act + '"]')?.click(); await sleep(250); };
    const hover = async (sid) => { d.querySelector('#footer-sections section[data-section-id="' + sid + '"]')?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); await sleep(100); };
    const ids = () => fe.model.footer.map((s) => s.id), blockIds = (s) => (s?.blocks || []).map((b) => b.id);
    d.querySelector('[data-footer-edit]').click(); await sleep(300);
    const n = fe.model.footer.length, first = fe.model.footer[0]?.id, d0 = fe.undoDepth;
    await press('add'); const blank = fe.model.footer.at(-1);
    const added = { len: fe.model.footer.length, blocks: blank?.blocks.length ?? -1, depth: fe.undoDepth };
    await hover(first); const label = d.querySelector('.fe-footer-sec > span')?.textContent || '';
    await press('duplicate'); const copy = fe.model.footer[1];
    const dup = { len: fe.model.footer.length, depth: fe.undoDepth, newId: !!copy && copy.id !== first && !ids().slice(2).includes(copy.id),
      newBlocks: blockIds(copy).every((id) => !blockIds(fe.model.footer[0]).includes(id)) };
    await press('down'); const down = { at: ids().indexOf(first), copyAt: ids().indexOf(copy?.id), depth: fe.undoDepth };
    await hover(blank?.id); await press('remove'); const removed = { len: fe.model.footer.length, gone: !ids().includes(blank?.id), depth: fe.undoDepth };
    fe.undo(); await sleep(300); const undone = { len: fe.model.footer.length, back: ids().includes(blank?.id) };
    document.getElementById('redo').click(); await sleep(300); const redone = { len: fe.model.footer.length };
    d.querySelector('[data-footer-edit]').click(); await sleep(300); document.getElementById('save').click(); await sleep(600);
    let kept = null; try { kept = JSON.parse(localStorage.getItem('fluid-editor:footer:v1')).length; } catch {}
    return JSON.stringify({ n, d0, label, added, dup, down, removed, undone, redone, kept, page: fe.model.sections.length }); })()`);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const { n, d0 } = r;
  const steps = [
    ['the demo has a footer and Edit Footer is on', n > 0],
    ['Add Section adds a blank section at the footer\'s end, one undo step', r.added.len === n + 1 && r.added.blocks === 0 && r.added.depth === d0 + 1],
    ['a hover on the first marks it on the rule', r.label === `Footer section 1 of ${n + 1}`],
    ['Duplicate copies it with new ids, one undo step', r.dup.len === n + 2 && r.dup.newId && r.dup.newBlocks && r.dup.depth === d0 + 2],
    ['Move Down takes it one place down, one undo step', r.down.at === 1 && r.down.copyAt === 0 && r.down.depth === d0 + 3],
    ['Remove on the blank takes it off, one undo step', r.removed.len === n + 1 && r.removed.gone && r.removed.depth === d0 + 4],
    ['one fe.undo() brings the blank back, Redo takes it again', r.undone.len === n + 2 && r.undone.back && r.redone.len === n + 1],
    ['Save after Done Editing Footer keeps n+1 footer sections', r.kept === n + 1],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF footer sections: ${name}: ${JSON.stringify(r)}`); results.push({ name: `footer sections: ${name}`, same: !!ok }); }
}
// The page's blocks while Edit Footer is on (footer-edit.js, block-keys.js): on the demo, after a press on Edit Footer the
// page's first block holds tabindex -1 and a real Enter on it, focused by element.focus(), selects nothing; after Done
// Editing Footer it holds tabindex 0 again and the same Enter selects it.
if (part('footer-edit-2')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { fe.setBp('desktop'); fe.select(null); return 1; })()`); await pause(200);
  // Presses the footer rule's button, then focuses the page's first block; gives its id, tabindex and the button's words.
  const toggle = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const f = document.getElementById('site-frame'), d = f.contentDocument;
    d.querySelector('[data-footer-edit]').click(); await sleep(300);
    const b = d.querySelector('main#page .fe-block'); f.focus(); b?.focus(); await sleep(100);
    return JSON.stringify({ bid: b?.dataset.blockId ?? null, tab: b?.getAttribute('tabindex') ?? null, focus: d.activeElement === b, button: d.querySelector('[data-footer-edit]')?.textContent || '' }); })()`);
  const selected = () => evalJs(S, `(() => JSON.stringify({ bid: fe.sel?.bid ?? '' }))()`).bid;
  const on = toggle();
  browser(S, 'press', 'Enter'); await pause(300); const onSel = selected();
  const off = toggle();
  browser(S, 'press', 'Enter'); await pause(300); const offSel = selected();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['Edit Footer is on and the page\'s first block has the focus', on.button === 'Done Editing Footer' && !!on.bid && on.focus],
    ['the page\'s first block holds tabindex -1', on.tab === '-1'],
    ['a real Enter on it selects nothing', onSel === ''],
    ['after Done Editing Footer it holds tabindex 0', off.button === 'Edit Footer' && off.bid === on.bid && off.tab === '0' && off.focus],
    ['a real Enter on it then selects it', offSel === on.bid],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF footer page keys: ${name}: ${JSON.stringify({ on, onSel, off, offSel })}`); results.push({ name: `footer page keys: ${name}`, same: !!ok }); }
}
// Links in Preview (preview-links.js, ours): the demo's first Button links to '#services', the third section's anchor. In
// Preview a real press on it glides the canvas so that section's top meets the frame's top; a real press on the header's
// /about link shows a note with Open and Stay and leaves the address alone. Outside Preview the same press moves nothing.
if (part('preview-links')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const set = evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); m.sections[2].anchor = 'services';
    const b = m.sections.flatMap((s) => s.blocks).find((o) => o.type === 'button'); if (b) b.href = '#services';
    fe.load(m); fe.setBp('desktop'); fe.select(null); return JSON.stringify({ bid: b?.id || null, sid: m.sections[2].id, search: location.search }); })()`);
  // Scrolls the frame so the element is in view, then gives its middle in the window's terms.
  const spot = (q) => evalJs(S, `(async () => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow; const el = ${q};
    if (!el) return 'null'; W.scrollTo(0, 0); el.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((res) => setTimeout(res, 300));
    const r = el.getBoundingClientRect(), fr = f.getBoundingClientRect(); return JSON.stringify([fr.left + r.left + r.width / 2, fr.top + r.top + r.height / 2]); })()`);
  const button = `d.querySelector('.fe-block[data-block-id="${set.bid}"] a')`;
  // The glide is over when the canvas has stood still for 10 frames; 5 s at most, and the reading after it judges.
  const still = () => evalJs(S, `(async () => { const W = document.getElementById('site-frame').contentWindow, end = performance.now() + 5000;
    for (let y = NaN, same = 0; same < 10 && performance.now() < end; y = W.scrollY) { await new Promise((res) => requestAnimationFrame(res)); same = W.scrollY === y ? same + 1 : 0; } return 1; })()`);
  const press = async (at) => { if (!at) return; mouse(S, 'move', at[0], at[1]); await pause(40); mouse(S, 'down', at[0], at[1], { buttons: 1 }); await pause(30); mouse(S, 'up', at[0], at[1]); };
  const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, n = document.querySelector('#stage .preview-link-note');
    const top = d.querySelector('section[data-section-id="${set.sid}"]')?.getBoundingClientRect().top;
    return JSON.stringify({ top: top == null ? null : Math.round(top * 10) / 10, scroll: f.contentWindow.scrollY, note: n ? n.textContent : null,
      buttons: n ? [...n.querySelectorAll('button')].map((x) => x.textContent) : [], search: location.search, preview: document.body.classList.contains('is-preview') }); })()`);
  evalJs(S, `(() => { document.getElementById('preview').click(); return 1; })()`); await pause(400);
  await press(spot(button)); await pause(600); still(); const glided = read();
  await press(spot(`d.querySelector('#header a[href="/about"]') || d.querySelector('a[href="/about"]')`)); await pause(300); const asked = read();
  evalJs(S, `(() => { document.querySelector('#stage .preview-link-note [data-stay]')?.click(); document.getElementById('preview').click(); return 1; })()`); await pause(400);
  const at = spot(button), before = read(); await press(at); await pause(600); const editing = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  const steps = [
    ['in Preview a real press on a #services Button puts the third section\'s top within 2 px of the frame\'s top', !!set.bid && glided.preview && glided.top != null && Math.abs(glided.top) <= 2],
    ['a real press on the header\'s /about link shows a note with Open and Stay', asked.note?.startsWith('Open About in the editor?') && JSON.stringify(asked.buttons) === '["Open","Stay"]'],
    ['and leaves location.search unchanged', asked.search === set.search],
    ['outside Preview the same press moves nothing', !!at && !editing.preview && editing.scroll === before.scroll && editing.top === before.top && editing.note === null],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF preview links: ${name}: ${JSON.stringify({ set, glided, asked, before, editing })}`); results.push({ name: `preview links: ${name}`, same: !!ok }); }
}
// A section with nothing to show on a phone (phone-empty.js, ours): in the Mobile view a blank section says 'Blocks are added
// in Desktop view' with Switch to Desktop, which changes the view and opens its Add Block; a section whose two Shapes are hidden
// on mobile says 'Every block here is hidden on mobile' with Show all, which shows both again as one undo step.
if (part('phone-empty')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const d = document.getElementById('site-frame').contentDocument;
    const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
    const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center', hidden: true } } });
    fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [sec('e', []), sec('h', [shape('a'), shape('b')])] }); await sleep(250);
    const text = (sid) => d.querySelector('section[data-section-id="' + sid + '"] .fe-phone-empty-text')?.textContent || null;
    const onDesktop = [text('e'), text('h')];
    fe.setBp('mobile'); await sleep(400);
    const onPhone = [text('e'), text('h')];
    d.querySelector('section[data-section-id="h"] [data-phone-empty-act="show-all"]')?.click(); await sleep(250);
    const shown = fe.model.sections[1].blocks.map((b) => b.layout.mobile.hidden), depth = fe.undoDepth, after = text('h');
    d.querySelector('section[data-section-id="e"] [data-phone-empty-act="desktop"]')?.click(); await sleep(500);
    const m = document.getElementById('add-block-menu');
    const out = { onDesktop, onPhone, shown, depth, after, bp: fe.bp, menu: !m.hidden && m.dataset.sid === 'e', left: text('e') };
    fe.setBp('desktop'); localStorage.clear(); return JSON.stringify(out); })()`);
  const steps = [
    ['the Desktop view shows no note', JSON.stringify(r.onDesktop) === '[null,null]'],
    ['on mobile the blank section says Blocks are added in Desktop view', r.onPhone?.[0] === 'Blocks are added in Desktop view'],
    ['on mobile the hidden-blocks section says Every block here is hidden on mobile', r.onPhone?.[1] === 'Every block here is hidden on mobile'],
    ['Show all shows both Shapes on mobile in one undo step', JSON.stringify(r.shown) === '[false,false]' && r.depth === 1 && r.after === null],
    ['Switch to Desktop changes the view and opens the section\'s Add Block', r.bp === 'desktop' && r.menu && r.left === null],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone empty: ${name}: ${JSON.stringify(r)}`); results.push({ name: `phone empty: ${name}`, same: !!ok }); }
}
// A section with no blocks on the desktop canvas (blank-hint.js, ours): on the demo fe.addSection() adds one, holding one
// .blank-hint with 3 buttons and no other section one; its Add Block opens Add Block for that section with the focus in Search;
// Text picked: the section has 1 block and no .blank-hint; in Preview no section shows a .blank-hint.
if (part('blank-hint')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const d = document.getElementById('site-frame').contentDocument;
    fe.setBp('desktop'); fe.select(null); await sleep(200);
    const sid = fe.addSection(); await sleep(400);
    const sec = () => d.querySelector('section[data-section-id="' + sid + '"]'), hints = () => sec()?.querySelectorAll('.blank-hint').length ?? -1;
    const first = hints(); // before Text is picked into it
    const others = [...d.querySelectorAll('section[data-section-id]')].filter((x) => x.dataset.sectionId !== sid && x.querySelector('.blank-hint')).length;
    const buttons = sec()?.querySelector('.blank-hint')?.querySelectorAll('button').length ?? 0;
    sec()?.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(300);
    sec()?.querySelector('.blank-hint [data-blank-hint="add-block"]')?.click(); await sleep(400);
    const m = document.getElementById('add-block-menu'), search = m.querySelector('input');
    const opened = { open: !m.hidden, sid: m.dataset.sid === sid, focus: !!search && document.activeElement === search };
    m.querySelector('button[data-add="Text"]')?.click(); await sleep(500);
    const picked = { blocks: fe.model.sections.find((s) => s.id === sid)?.blocks.length, hints: hints() };
    fe.select(null); await sleep(100);
    const sid2 = fe.addSection(); await sleep(400);
    document.getElementById('preview').click(); await sleep(500);
    const shown = [...d.querySelectorAll('.blank-hint')].filter((x) => x.getClientRects().length && getComputedStyle(x).display !== 'none').length;
    document.getElementById('preview').click(); await sleep(300);
    const out = { first, others, buttons, opened, picked, sid2: !!sid2, shown };
    fe.select(null); localStorage.clear(); sessionStorage.clear(); return JSON.stringify(out); })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  const steps = [
    ['fe.addSection(): its section holds one .blank-hint with 3 buttons, no other section one', v.first === 1 && v.buttons === 3 && v.others === 0],
    ["its Add Block opens Add Block for that section with the focus in Search", v.opened?.open && v.opened.sid && v.opened.focus],
    ['Text picked: the section has 1 block and no .blank-hint', v.picked?.blocks === 1 && v.picked.hints === 0],
    ['in Preview no section shows a .blank-hint', v.sid2 && v.shown === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF blank hint: ${name}: ${JSON.stringify(v)}`); results.push({ name: `blank hint: ${name}`, same: !!ok }); }
}
// Tab and Shift+Tab on the focused selected block select the section's next or previous block by top row, then left column;
// in Mobile by the phone rows. At the section's ends they leave it instead of going round (scout 6 slice 4): with no other
// section the focus leaves the blocks (block-tab.js; ours, not read on the oracle). Real key presses.
if (on) { const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument; return JSON.stringify({ sel: fe.sel?.bid ?? null, focus: d.activeElement?.dataset?.blockId ?? null }); })()`);
  const focusOn = (id) => evalJs(S, `(async () => { const f = document.getElementById('site-frame'); fe.select('s', '${id}'); await new Promise((r) => setTimeout(r, 200)); f.focus(); f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').focus(); await new Promise((r) => setTimeout(r, 100)); return 1; })()`);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const shape = (id, desktop, mobile) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: desktop, z: 1, justify: 'center', align: 'center' }, mobile: { area: mobile, z: 1, justify: 'center', align: 'center' } } });
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 16, mobile: 16 }, blocks: [shape('a', [5, 2, 8, 6], [9, 2, 12, 10]), shape('b', [2, 10, 4, 14], [1, 2, 4, 10]), shape('c', [5, 10, 7, 14], [5, 2, 8, 10])] }] }); await sleep(300); return 1; })()`);
  focusOn('b');
  const seen = [];
  for (const key of ['Tab', 'Tab', 'Tab']) { browser(S, 'press', key); await pause(150); seen.push(read()); }
  focusOn('b'); browser(S, 'press', 'Shift+Tab'); await pause(150); seen.push(read());
  const phone = evalJs(S, `(async () => { fe.select(null); fe.setBp('mobile'); await new Promise((r) => setTimeout(r, 400));
    return JSON.stringify(fe.model.sections[0].blocks.filter((b) => !b.layout.mobile.hidden).map((b) => ({ id: b.id, a: b.layout.mobile.area })).sort((p, q) => p.a[0] - q.a[0] || p.a[1] - q.a[1]).map((x) => x.id)); })()`);
  focusOn(phone[0]);
  browser(S, 'press', 'Tab'); await pause(150); const onPhone = read();
  evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); fe.setBp('desktop'); return 1; })()`);
  const at = (r, id) => r.sel === id && r.focus === id;
  const steps = [
    ['Tab from b selects and focuses a (row 5, line 2)', at(seen[0], 'a')],
    ['Tab again: c', at(seen[1], 'c')],
    ['Tab on the last (c) leaves the section: no block has the focus, c stays selected', seen[2].sel === 'c' && seen[2].focus === null],
    ['Shift+Tab on the first (b) leaves the section: no block has the focus, b stays selected', seen[3].sel === 'b' && seen[3].focus === null],
    ['Mobile: Tab from the first in phone order selects the second', phone.length >= 2 && at(onPhone, phone[1])],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF block tab: ${name}: ${JSON.stringify({ seen, phone, onPhone })}`); results.push({ name: `block tab: ${name}`, same: !!ok }); }
}
// Home and End on the focused selected block select the section's first and last block in reading order; PageDown and
// PageUp the first block of the next or previous section, scrolled into view (block-nav.js; ours, not read on the oracle).
if (on) { const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, top = d.querySelector('section[data-section-id="s2"]')?.getBoundingClientRect().top;
    return JSON.stringify({ sel: fe.sel?.bid ?? null, sid: fe.sel?.sid ?? null, focus: d.activeElement?.dataset?.blockId ?? null, s2InView: top != null && top >= -1 && top < d.defaultView.innerHeight }); })()`);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const shape = (id, desktop, mobile) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: desktop, z: 1, justify: 'center', align: 'center' }, mobile: { area: mobile, z: 1, justify: 'center', align: 'center' } } });
    const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 16, mobile: 16 }, blocks });
    fe.load({ version: 1, title: 't', sections: [sec('s1', [shape('a', [2, 2, 4, 6], [1, 2, 3, 10]), shape('b', [6, 10, 8, 14], [4, 2, 6, 10])]), sec('s2', [shape('c', [3, 2, 5, 6], [1, 2, 3, 10])])] }); await sleep(300);
    const f = document.getElementById('site-frame'); fe.select('s1', 'b'); await sleep(200); f.focus(); f.contentDocument.querySelector('.fe-block[data-block-id="b"]').focus(); await sleep(100); return 1; })()`);
  const seen = {};
  for (const key of ['Home', 'End', 'PageDown', 'PageUp']) { browser(S, 'press', key); await pause(200); seen[key] = read(); }
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const at = (r, sid, id) => r.sid === sid && r.sel === id && r.focus === id;
  const steps = [
    ['Home from b selects and focuses a', at(seen.Home, 's1', 'a')],
    ['End: b', at(seen.End, 's1', 'b')],
    ["PageDown: c, with s2's top in view", at(seen.PageDown, 's2', 'c') && seen.PageDown.s2InView],
    ['PageUp: a', at(seen.PageUp, 's1', 'a')],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF block nav: ${name}: ${JSON.stringify(seen)}`); results.push({ name: `block nav: ${name}`, same: !!ok }); }
}
// Space lifts the focused selected block: the arrows move it with no step per press, Space drops it as one step and Escape
// puts it back with none (key-lift.js; ours, not read on the oracle). Real key presses.
if (on) { evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 16, mobile: 16 }, blocks: [{ id: 's', type: 'shape', label: 's', fill: '#ccc', layout: { desktop: { area: [2, 2, 4, 6], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'center', align: 'center' } } }] }] }); await sleep(300);
    fe.select('s', 's'); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="s"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument; return JSON.stringify({ area: fe.model.sections[0].blocks[0].layout.desktop.area.join('/'), depth: fe.undoDepth, lifted: d.documentElement.dataset.lifted ?? null }); })()`);
  const start = read();
  browser(S, 'press', 'Space'); await pause(150); const up = read();
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown']) { browser(S, 'press', key); await pause(120); }
  const moved = read();
  browser(S, 'press', 'Space'); await pause(150); const dropped = read();
  browser(S, 'press', 'Space'); await pause(150); browser(S, 'press', 'ArrowRight'); await pause(120); browser(S, 'press', 'Escape'); await pause(150); const back = read();
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const all = { start, up, moved, dropped, back };
  const steps = [
    ['Space lifts s', up.lifted === 's' && up.depth === start.depth],
    ['three ArrowRight and one ArrowDown carry it to 3/5/5/9 with no step', moved.area === '3/5/5/9' && moved.depth === start.depth && moved.lifted === 's'],
    ['Space drops it as one step', dropped.lifted === null && dropped.area === '3/5/5/9' && dropped.depth === start.depth + 1],
    ['lifted again, ArrowRight then Escape puts it back with no step', back.lifted === null && back.area === '3/5/5/9' && back.depth === dropped.depth],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF key lift: ${name}: ${JSON.stringify(all)}`); results.push({ name: `key lift: ${name}`, same: !!ok }); }
}
// Cmd+Shift+D copies the selection beside itself, one empty column apart, and selects the copy; with no room to the right the
// copy goes below, one empty row apart (duplicate-beside.js; ours). Cmd+D keeps one row down and one column right. Real presses.
if (on) { const focus = (id) => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.select('s', '${id}'); await sleep(200);
    const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  evalJs(S, `(async () => { fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 16, mobile: 16 }, blocks: [{ id: 's', type: 'shape', label: 's', fill: '#ccc', layout: { desktop: { area: [2, 2, 5, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 4, 10], z: 1, justify: 'center', align: 'center' } } }] }] }); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
  await focus('s');
  const read = () => { const r = evalJs(S, `(() => { const bs = fe.model.sections[0].blocks, at = (id) => bs.find((b) => b.id === id)?.layout.desktop.area.join('/') ?? null;
    return JSON.stringify({ n: bs.length, sel: fe.sel?.bid ?? null, at: fe.sel ? at(fe.sel.bid) : null, s: at('s'), depth: fe.undoDepth, title: document.getElementById('undo').title }); })()`); return typeof r === 'string' ? JSON.parse(r) : r; };
  const start = read(), presses = [];
  for (let i = 0; i < 3; i++) { browser(S, 'press', 'Meta+Shift+d'); await pause(400); presses.push(read()); }
  await focus('s'); browser(S, 'press', 'Meta+d'); await pause(400); const plain = read();
  const undos = [];
  for (let i = 0; i < 4; i++) { evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(250); undos.push(read()); }
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const [one, two, three] = presses, all = { start, presses, plain, undos };
  const made = (p, area, k) => p.n === start.n + k && p.sel && p.sel !== 's' && p.at === area && p.depth === start.depth + k && p.title === 'Undo Duplicated beside';
  const steps = [
    ['Meta+Shift+d on s on 2/2/5/8: a copy on 2/9/5/15, selected', made(one, '2/9/5/15', 1)],
    ['again: a copy on 2/16/5/22, selected', made(two, '2/16/5/22', 2)],
    ['again, no room to the right: a copy on 6/2/9/8, selected', made(three, '6/2/9/8', 3)],
    ['Meta+d on s still lands on 3/3/6/9', plain.n === start.n + 4 && plain.at === '3/3/6/9' && plain.s === '2/2/5/8' && plain.depth === start.depth + 4],
    ['one fe.undo() takes back each press', undos.map((u) => u.n).join() === [3, 2, 1, 0].map((k) => start.n + k).join() && undos.at(-1).depth === start.depth],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF duplicate beside: ${name}: ${JSON.stringify(all)}`); results.push({ name: `duplicate beside: ${name}`, same: !!ok }); }
}
// Leaving Preview gives back what was picked (preview-return.js; ours): on the demo a Text in the second section with its Edit
// panel on the Design tab; Preview leaves nothing selected, Preview again selects it with the panel on Design. Then Edit Section on
// Background with nothing selected comes back on Background after Preview twice.
if (part('preview-return')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const bp = document.getElementById('block-panel'), sp = document.getElementById('section-panel');
    return JSON.stringify({ sel: fe.sel, panel: !bp.hidden, tab: bp.hidden ? null : bp.querySelector('[data-btab].is-on')?.dataset.btab ?? null,
      section: !sp.hidden, stab: sp.hidden ? null : sp.querySelector('[data-sact="tab"].is-on')?.dataset.v ?? null }); })()`);
  const preview = async () => { evalJs(S, `(() => { document.getElementById('preview').click(); return 1; })()`); await pause(500); };
  const picked = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); fe.select(null);
    const s = fe.model.sections[1], b = s.blocks.find((o) => o.type === 'text'); if (!b) return JSON.stringify(null);
    const f = document.getElementById('site-frame'); f.contentDocument.querySelector('.fe-block[data-block-id="' + b.id + '"]').scrollIntoView({ block: 'center' }); await sleep(300);
    fe.select(s.id, b.id); await sleep(250); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300);
    document.querySelector('#block-panel [data-btab="Design"]')?.click(); await sleep(200); return JSON.stringify({ sid: s.id, bid: b.id }); })()`);
  const opened = read();
  await preview(); const inBlock = read();
  await preview(); const backBlock = read();
  const at = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.select(null); await sleep(250);
    const f = document.getElementById('site-frame'), q = f.contentDocument.querySelector('section[data-section-id="${picked?.sid}"]')?.getBoundingClientRect(), r = f.getBoundingClientRect();
    return JSON.stringify(q ? [r.left + q.left + 8, r.top + Math.max(q.top, 0) + 30] : [0, 0]); })()`);
  mouse(S, 'move', at[0], at[1]); await pause(400);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); document.querySelector('#section-chrome [data-sc="edit"]')?.click(); await sleep(300);
    document.querySelector('#section-panel [data-sact="tab"][data-v="Background"]')?.click(); await sleep(200); return 1; })()`);
  const sectionOpen = read();
  await preview(); const inSection = read();
  await preview(); const backSection = read();
  evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`);
  const same = (x) => !!picked && x.sel?.sid === picked.sid && x.sel?.bid === picked.bid;
  const steps = [
    ['the Text in the second section is selected, its Edit panel on Design', same(opened) && opened.panel && opened.tab === 'Design'],
    ['Preview leaves no block selected and no panel', !inBlock.sel && !inBlock.panel && !inBlock.section],
    ['Preview again selects the same block with its panel on Design', same(backBlock) && backBlock.panel && backBlock.tab === 'Design'],
    ['Edit Section open on Background with nothing selected', !sectionOpen.sel && sectionOpen.section && sectionOpen.stab === 'Background'],
    ['Preview closes Edit Section', !inSection.section && !inSection.sel],
    ['Preview again opens Edit Section on Background, nothing selected', !backSection.sel && backSection.section && backSection.stab === 'Background'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF preview return: ${name}: ${JSON.stringify({ picked, opened, inBlock, backBlock, sectionOpen, inSection, backSection })}`); results.push({ name: `preview return: ${name}`, same: !!ok }); }
}
// Leaving Preview after a switch to Mobile in it leaves out a block hidden on mobile (preview-return.js; ours): Text t hidden on
// mobile, selected with its Edit panel, comes back unselected with no panel and the note 'Hidden on mobile'; Shape s comes back.
if (part('preview-return-2')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const bp = document.getElementById('block-panel');
    const L = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
    fe.setBp('desktop'); fe.select(null);
    fe.load({ version: 1, title: 't', sections: [{ id: 'x', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [
      { id: 't', type: 'text', html: '<p>hid</p>', layout: { desktop: L([2, 2, 5, 8]), mobile: { ...L([2, 2, 5, 10]), hidden: true } } },
      { id: 's', type: 'shape', label: 's', fill: '#ccc', layout: { desktop: L([6, 2, 9, 8]), mobile: L([6, 2, 9, 10]) } }] }] }); await sleep(300);
    const round = async (bid) => { fe.setBp('desktop'); await sleep(300); fe.select('x', bid); await sleep(250); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300);
      const open = { sel: fe.sel?.bid ?? null, panel: !bp.hidden };
      document.getElementById('preview').click(); await sleep(500); document.getElementById('bp-mobile').click(); await sleep(500);
      document.getElementById('preview').click(); await sleep(500);
      return { open, bp: fe.bp, sel: fe.sel?.bid ?? null, panel: !bp.hidden, note: (document.querySelector('#panel pre.log')?.textContent || '').split('\\n')[0] }; };
    const t = await round('t'), s = await round('s');
    fe.setBp('desktop'); fe.select(null); localStorage.clear();
    return JSON.stringify({ t, s }); })()`);
  const steps = [
    ['Text t is selected with its Edit panel open before Preview', !!r && r.t.open.sel === 't' && r.t.open.panel],
    ["leaving Preview in Mobile selects nothing, no panel, note 'Hidden on mobile'", !!r && r.t.bp === 'mobile' && r.t.sel === null && !r.t.panel && r.t.note === 'Hidden on mobile'],
    ['Shape s, shown on mobile, is selected again after Preview', !!r && r.s.open.sel === 's' && r.s.bp === 'mobile' && r.s.sel === 's'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF preview return hidden: ${name}: ${JSON.stringify(r)}`); results.push({ name: `preview return hidden: ${name}`, same: !!ok }); }
}
// Switching the view keeps the place (view-switch.js, ours): on the demo a block in the fourth section, selected; a press on
// Mobile keeps it selected with its top within the canvas within 40 px of before, and so does Alt+Shift+M back to Desktop.
// A block hidden on mobile, selected, lets go on Alt+Shift+M with the note 'Hidden on mobile'.
if (part('view-switch')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const d = document.getElementById('site-frame').contentDocument, W = d.defaultView;
    const top = (bid) => { const el = d.querySelector('.fe-block[data-block-id="' + bid + '"]'); const q = el && el.getBoundingClientRect(); return q && q.height ? Math.round(q.top) : null; };
    const key = () => d.body.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'M', code: 'KeyM', altKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    const read = (bid) => ({ bp: fe.bp, sel: fe.sel?.bid ?? null, top: top(bid), y: Math.round(W.scrollY) });
    fe.setBp('desktop'); fe.select(null); await sleep(300);
    const s = fe.model.sections[3], b = s && s.blocks.find((x) => !x.layout.desktop.hidden && !x.layout.mobile.hidden);
    if (!b) return JSON.stringify(null);
    d.querySelector('.fe-block[data-block-id="' + b.id + '"]').scrollIntoView({ block: 'center' }); await sleep(300);
    fe.select(s.id, b.id); await sleep(250);
    const start = read(b.id);
    document.getElementById('bp-mobile').click(); await sleep(700);
    const phone = read(b.id);
    key(); await sleep(700);
    const back = read(b.id);
    const m = JSON.parse(JSON.stringify(fe.model)); m.sections[3].blocks.find((x) => x.id === b.id).layout.mobile.hidden = true;
    fe.load(m); await sleep(300);
    d.querySelector('.fe-block[data-block-id="' + b.id + '"]').scrollIntoView({ block: 'center' }); await sleep(300);
    fe.select(s.id, b.id); await sleep(250);
    key(); await sleep(700);
    const hidden = { bp: fe.bp, sel: fe.sel?.bid ?? null, note: (document.querySelector('#panel pre.log')?.textContent || '').split('\\n')[0] };
    fe.setBp('desktop'); fe.select(null); localStorage.clear();
    return JSON.stringify({ bid: b.id, start, phone, back, hidden }); })()`);
  const near40 = (x) => !!r && x.top != null && r.start.top != null && Math.abs(x.top - r.start.top) <= 40;
  const steps = [
    ['a block in the fourth section is selected on desktop', !!r && r.start.bp === 'desktop' && r.start.sel === r.bid && r.start.top != null],
    ['a press on Mobile keeps it selected and within 40 px of its top in the canvas', !!r && r.phone.bp === 'mobile' && r.phone.sel === r.bid && near40(r.phone)],
    ['Alt+Shift+M goes back to Desktop with it selected and within 40 px', !!r && r.back.bp === 'desktop' && r.back.sel === r.bid && near40(r.back)],
    ["a block hidden on mobile lets go on Alt+Shift+M with the note 'Hidden on mobile'", !!r && r.hidden.bp === 'mobile' && r.hidden.sel === null && r.hidden.note === 'Hidden on mobile'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF view switch: ${name}: ${JSON.stringify(r)}`); results.push({ name: `view switch: ${name}`, same: !!ok }); }
}
// Autosave (auto-save.js; ours): with 'fe-autosave-ms' at 200 and the switch on, a real ArrowRight on a demo block leaves the
// page dirty, and within 1 s it is saved: clean, the stored page holds the moved area, Save's tip names the time. A letter
// typed in an open Text is not saved while the text is open; finishing the edit saves it. With the switch off a move stays unsaved.
if (part('auto-save')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { localStorage.setItem('fe-autosave-ms', '200'); return 1; })()`);
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const s = fe.model.sections[0], b = s.blocks[0]; let kept = null;
    try { kept = JSON.parse(localStorage.getItem('fluid-editor:model:v2')).sections[0].blocks.find((x) => x.id === b.id).layout.desktop.area; } catch { kept = null; }
    return JSON.stringify({ dirty: fe.isDirty(), area: b.layout.desktop.area, kept, on: document.getElementById('autosave').getAttribute('aria-checked'), tip: document.getElementById('save').dataset.tip, title: document.title }); })()`);
  const focusFirst = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const s = fe.model.sections[0], id = s.blocks[0].id; fe.select(s.id, id); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="' + id + '"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const start = read();
  // Autosave is in the View menu (view-menu.js): open it, press the switch, close it, all by real clicks.
  browser(S, 'click', '#view-toggle'); await pause(150); browser(S, 'click', '#autosave'); await pause(200); browser(S, 'click', '#view-toggle'); await pause(100);
  await focusFirst();
  browser(S, 'press', 'ArrowRight'); await pause(50); const moved = read();
  await pause(1000); const saved = read();
  const text = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.select(null); await sleep(150);
    const s = fe.model.sections.find((o) => o.blocks.some((x) => x.type === 'text')), b = s && s.blocks.find((x) => x.type === 'text'); if (!b) return JSON.stringify(null);
    fe.edit(s.id, b.id); await sleep(300); return JSON.stringify(b.id); })()`);
  browser(S, 'press', 'x'); await pause(1000); const typing = read();
  evalJs(S, `(() => { fe.finishEdit(); return 1; })()`); await pause(1000); const finished = read();
  browser(S, 'click', '#view-toggle'); await pause(150); browser(S, 'click', '#autosave'); await pause(200); browser(S, 'click', '#view-toggle'); await pause(100); const off = read();
  await focusFirst();
  browser(S, 'press', 'ArrowRight'); await pause(1000); const unsaved = read();
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); return '1'; })()`); // the next case opens a fresh editor
  const steps = [
    ['the switch is off at first', start.on === 'false'],
    ['with it on a moved block makes the page dirty', moved.dirty && JSON.stringify(moved.area) !== JSON.stringify(start.area)],
    ['within 1 s it is saved with the moved area, the tab unmarked', !saved.dirty && JSON.stringify(saved.kept) === JSON.stringify(moved.area) && !saved.title.startsWith('* ')],
    ["Save's tip reads 'Saved automatically at' a time", /^Saved automatically at \d\d:\d\d$/.test(saved.tip || '')],
    ['a letter typed in an open Text is not saved after 1 s', !!text && typing.dirty],
    ['finishing the edit saves it within 1 s', !finished.dirty],
    ['with the switch off a move stays unsaved after 1 s', off.on === 'false' && unsaved.dirty],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF autosave: ${name}: ${JSON.stringify({ start, moved, saved, text, typing, finished, off, unsaved })}`); results.push({ name: `autosave: ${name}`, same: !!ok }); }
}
// A block dragged onto the line between two sections (drop-new-section.js; ours): a real mouse drag of 'a' from s1 to the line
// above s2 and let go adds a section between them holding only 'a', from row 1 at its own columns, and s1 keeps only 'b';
// one undo takes it back. The same drag with Escape before the let go changes nothing.
if (part('drop-new-section')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const setup = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, blocks });
    const shape = (id, area) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area, z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'center', align: 'center' } } });
    fe.load({ version: 1, title: 't', sections: [sec('s1', [shape('a', [2, 3, 4, 9]), shape('b', [6, 3, 8, 9])]), sec('s2', [])] }); await sleep(300); fe.select(null); await sleep(150);
    const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, box = (q) => d.querySelector(q).getBoundingClientRect();
    W.scrollTo(0, W.scrollY + box('section[data-section-id="s1"]').top - 20); await sleep(250);
    const o = f.getBoundingClientRect(), a = box('.fe-block[data-block-id="a"]'), line = (box('section[data-section-id="s1"]').bottom + box('section[data-section-id="s2"]').top) / 2;
    return JSON.stringify({ from: [o.left + a.left + a.width / 2, o.top + a.top + a.height / 2], to: o.top + line, inView: line > 60 && line < f.clientHeight - 80 }); })()`);
  const read = () => evalJs(S, `JSON.stringify(fe.model.sections.map((s) => ({ id: s.id, blocks: s.blocks.map((b) => b.id + ' ' + b.layout.desktop.area.join('/')) })))`);
  const path = (p) => Array.from({ length: 13 }, (_, k) => [p.from[0], p.from[1] + (p.to - p.from[1]) * k / 12]);
  const p1 = await setup(), start = read();
  moves(S, path(p1), { gapMs: 30, held: true, keep: true }); await pause(250);
  const slot = evalJs(S, `!!document.getElementById('site-frame').contentDocument.querySelector('.fe-gap-slot')`);
  mouse(S, 'up', ...path(p1).at(-1)); await pause(500);
  const dropped = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(400);
  const undone = read();
  const p2 = await setup(), start2 = read();
  moves(S, path(p2), { gapMs: 30, held: true, keep: true }); await pause(250);
  browser(S, 'press', 'Escape'); await pause(200);
  mouse(S, 'up', ...path(p2).at(-1)); await pause(500);
  const escaped = read();
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); return '1'; })()`);
  const steps = [
    ['the line between s1 and s2 is in view', p1.inView && p2.inView],
    ["held there, a 'New section' slot shows", slot === true],
    ['let go: 3 sections, the second holding only a on 1/3/3/9', dropped.length === 3 && dropped[0].id === 's1' && dropped[2].id === 's2' && JSON.stringify(dropped[1].blocks) === JSON.stringify(['a 1/3/3/9'])],
    ['s1 holds only b', JSON.stringify(dropped[0].blocks) === JSON.stringify(['b 6/3/8/9'])],
    ['one undo: 2 sections, a back on 2/3/4/9', JSON.stringify(undone) === JSON.stringify(start)],
    ['Escape before the let go changes nothing', JSON.stringify(escaped) === JSON.stringify(start2)],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF new section drop: ${name}: ${JSON.stringify({ p1, slot, start, dropped, undone, escaped })}`); results.push({ name: `new section drop: ${name}`, same: !!ok }); }
}
// A double-click on a selected block's handle fits it (handle-fit.js, ours): an Image's bottom handle gives it its picture's
// shape (400x200: height over width 0.5 within one row pitch), a Text's its words' rows; each one undo step and no panel or
// text opened. A Shape keeps its area and makes no step.
if (part('handle-fit')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const fit = async (block) => {
    evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
      const b = ${JSON.stringify(block)}; b.layout = { desktop: { area: b.area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } }; delete b.area;
      if (b.type === 'image') { const c = document.createElement('canvas'); c.width = 400; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 400, 200); b.src = c.toDataURL('image/png'); }
      fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [b] }] }); await sleep(300);
      document.getElementById('site-frame').contentWindow.scrollTo(0, 0); fe.select('s', b.id); await sleep(250); return 1; })()`);
    const w0 = evalJs(S, `JSON.stringify(fe.model.sections[0].blocks[0].layout.desktop.area)`), was = typeof w0 === 'string' ? w0 : JSON.stringify(w0);
    browser(S, 'frame', '#site-frame'); browser(S, 'dblclick', '.fe-indicator:not(.is-member) > .fe-handle[data-dir="s"]'); browser(S, 'frame', 'main'); await pause(400);
    const r = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, a = fe.model.sections[0].blocks[0].layout.desktop.area, m = fe.measure('s');
      return JSON.stringify({ area: a, w: m.colEnd[a[3] - 2] - m.colStart[a[1] - 1], h: (a[2] - a[0]) * m.pitch - m.rg, pitch: m.pitch, need: fe.contentRows('s', '${block.id}'), depth: fe.undoDepth,
        panel: !document.getElementById('block-panel').hidden, writing: !!d.querySelector('.is-text-editing') }); })()`);
    return { ...(typeof r === 'string' ? JSON.parse(r) : r), was };
  };
  const img = await fit({ id: 'i', type: 'image', alt: '', area: [2, 2, 4, 14] });
  const txt = await fit({ id: 't', type: 'text', html: '<p>One line of words here</p><p>A second line of words</p><p>And a third line</p>', area: [6, 2, 12, 10] });
  const shp = await fit({ id: 'h', type: 'shape', label: 'h', fill: '#ccc', area: [2, 2, 6, 8] });
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); return '1'; })()`);
  const steps = [
    ["the Image's bottom handle double-clicked opens no panel", !img.panel && !img.writing],
    ['its box is half as tall as wide, within one row pitch, kept at 2/2 to 14', Math.abs(img.h - img.w / 2) <= img.pitch && img.area[0] === 2 && img.area[1] === 2 && img.area[3] === 14],
    ['that is one undo step', img.depth === 1],
    ["the Text's bottom handle gives it the rows its words need, its text not opened", txt.area[2] - txt.area[0] === txt.need && txt.area[0] === 6 && JSON.stringify(txt.area) !== txt.was && !txt.writing && !txt.panel],
    ['that is one undo step', txt.depth === 1],
    ['a Shape keeps its area and makes no step', JSON.stringify(shp.area) === shp.was && shp.depth === 0 && !shp.panel],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF handle fit: ${name}: ${JSON.stringify({ img, txt, shp })}`); results.push({ name: `handle fit: ${name}`, same: !!ok }); }
}
// Alt with a block selected measures the gap to the block pointed at (measure-gaps.js, ours): Shapes a on 2/2/4/6 and b on
// 2/9/6/14, a selected; a real pointer move over b with Alt held draws one label, '3 col', and no '0 rows' (their tops line
// up); over empty space it measures to the section's edges ('1 col', '1 row') and draws the middle line; a move without Alt
// leaves no lines. A real Alt drag of a moves it with no copy, as on the oracle (T0024): two blocks, a off 2/2/4/6.
if (part('measure-gaps')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const p = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const shape = (id, area) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area, z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'center', align: 'center' } } });
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks: [shape('a', [2, 2, 4, 6]), shape('b', [2, 9, 6, 14])] }] }); await sleep(300);
    const f = document.getElementById('site-frame'), d = f.contentDocument; f.contentWindow.scrollTo(0, 0); fe.select('s', 'a'); await sleep(250);
    const o = f.getBoundingClientRect(), mid = (q) => [o.left + q.left + q.width / 2, o.top + q.top + q.height / 2];
    const a = d.querySelector('.fe-block[data-block-id="a"]').getBoundingClientRect(), b = d.querySelector('.fe-block[data-block-id="b"]').getBoundingClientRect(), g = d.querySelector('section[data-section-id="s"] .fluid-engine').getBoundingClientRect();
    return JSON.stringify({ a: mid(a), b: mid(b), empty: [o.left + a.left + a.width / 2, o.top + g.bottom - 12] }); })()`);
  const marks = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument;
    return JSON.stringify({ gaps: [...d.querySelectorAll('.fe-measure-label[data-gap]')].map((e) => e.dataset.gap), lines: d.querySelectorAll('.fe-measure').length, middle: !!d.querySelector('.fe-measure.is-middle') }); })()`);
  mouse(S, 'move', p.b[0], p.b[1], { mods: ['Alt'] }); await pause(200); const overB = marks();
  mouse(S, 'move', p.empty[0], p.empty[1], { mods: ['Alt'] }); await pause(200); const overEmpty = marks();
  mouse(S, 'move', p.b[0], p.b[1]); await pause(200); const letGo = marks();
  drag(S, p.a, [p.a[0], p.a[1] + 200], { mods: ['Alt'] }); await pause(500);
  const afterDrag = evalJs(S, `JSON.stringify(fe.model.sections[0].blocks.map((b) => b.id + ' ' + b.layout.desktop.area.join('/')))`);
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); return '1'; })()`);
  const steps = [
    ["Alt over b: one label, '3 col', and no '0 rows'", JSON.stringify(overB.gaps) === JSON.stringify(['3 col'])],
    ["Alt over empty space: '1 col' and '1 row' to the section's edges, and the middle line", overEmpty.gaps.includes('1 col') && overEmpty.gaps.includes('1 row') && overEmpty.middle],
    ['Alt let go: no measure lines', letGo.lines === 0],
    ['a real Alt drag of a moves it, no copy (T0024)', afterDrag.length === 2 && !afterDrag.includes('a 2/2/4/6') && afterDrag.some((x) => x.startsWith('a ')) && afterDrag.includes('b 2/9/6/14')],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF alt measure: ${name}: ${JSON.stringify({ p, overB, overEmpty, letGo, afterDrag })}`); results.push({ name: `alt measure: ${name}`, same: !!ok }); }
}
// Changes (changes-view.js, ours): after Save, a block m moved by ArrowRight, a Shape added with fe.addBlock and a Text's words
// changed; the Changes switch rings m as moved, the Shape as added and the Text as edited, and the section chrome says
// '3 changes'. Its Revert Section puts the section back as saved, rings gone, in one undo step; one fe.undo() brings them back.
if (part('changes-view')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const bl = (id, type, area, m, extra) => ({ id, type, label: id, ...extra, layout: { desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: m, z: 1, justify: 'flex-start', align: 'flex-start' } } });
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [bl('m', 'shape', [2, 2, 4, 6], [1, 2, 3, 10], { fill: '#ccc' }), bl('t', 'text', [6, 8, 9, 20], [3, 2, 6, 10], { html: '<p>First words here</p>' })] }] }); await sleep(300);
    const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow; W.scrollTo(0, 0);
    document.getElementById('save').click(); await sleep(600);
    const clean = !fe.isDirty(), saved = JSON.stringify(fe.model.sections[0]);
    fe.select('s', 'm'); await sleep(150); d.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); await sleep(250);
    fe.select(null); fe.addBlock('s', 'Shape', true); await sleep(250); const shape = fe.sel?.bid; fe.select(null); await sleep(100);
    fe.edit('s', 't'); await sleep(300); const ce = d.querySelector('.fe-block[data-block-id="t"] [contenteditable="true"]') || d.querySelector('[contenteditable="true"]'); ce.innerHTML = '<p>Other words</p>'; fe.finishEdit(); await sleep(250);
    fe.select(null); d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(100);
    const rings = () => Object.fromEntries([...d.querySelectorAll('.fe-change-ring, .fe-change-removed')].map((e) => [e.dataset.for, e.className.replace(/^fe-change-(ring )?/, '')]));
    const toggle = document.getElementById('changes-toggle'); toggle.click(); await sleep(200);
    const on = rings(), sec = d.querySelector('section[data-section-id="s"]'), q = sec.getBoundingClientRect();
    sec.dispatchEvent(new W.PointerEvent('pointermove', { bubbles: true, clientX: q.left + 500, clientY: q.bottom - 40 })); await sleep(250);
    const c = document.getElementById('section-chrome'), count = c.querySelector('.sc-changes-count')?.textContent || null, revert = c.querySelector('[data-sc="revert-section"]');
    const depth = fe.undoDepth; revert?.click(); await sleep(300);
    const back = JSON.stringify(fe.model.sections[0]) === saved, after = rings(), steps = fe.undoDepth - depth;
    fe.undo(); await sleep(300); const again = rings();
    toggle.click(); await sleep(100); const off = rings();
    return JSON.stringify({ clean, shape, on, count, revert: !!revert, back, after, steps, again, off }); })()`);
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r, three = (x) => x?.m === 'is-moved' && !!v.shape && x?.[v.shape] === 'is-added' && x?.t === 'is-edited' && Object.keys(x).length === 3;
  const steps = [
    ['Save leaves the page clean', v.clean],
    ['m has the moved ring, the Shape the added ring, the Text the edited ring', three(v.on)],
    ["the section chrome says '3 changes' with Revert Section", v.count === '3 changes' && v.revert],
    ['Revert Section: the section equals the saved one, the rings gone, one undo step', v.back && Object.keys(v.after).length === 0 && v.steps === 1],
    ['one fe.undo() brings the changes back', three(v.again)],
    ['the switch off: no rings', Object.keys(v.off).length === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF changes: ${name}: ${JSON.stringify(v)}`); results.push({ name: `changes: ${name}`, same: !!ok }); }
}
// Reading order (reading-order.js, ours): one section whose blocks array has 'low' on 8/2/10/8 then 'high' on 2/2/4/8. The
// Reading order switch numbers low 1 and high 2, high's number marked; Match Layout makes the array high, low, both areas
// the same and no number marked; the saved page.html has high's markup before low's; one fe.undo() gives low, high.
if (part('reading-order')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const bl = (id, area, m) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: m, z: 1, justify: 'flex-start', align: 'flex-start' } } });
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [bl('low', [8, 2, 10, 8], [5, 2, 8, 10]), bl('high', [2, 2, 4, 8], [1, 2, 4, 10])] }] }); await sleep(300);
    const d = document.getElementById('site-frame').contentDocument, sec = () => fe.model.sections[0];
    const ids = () => sec().blocks.map((b) => b.id), areas = () => JSON.stringify(sec().blocks.map((b) => [b.id, b.layout.desktop.area, b.layout.mobile.area]).sort());
    const nums = () => Object.fromEntries([...d.querySelectorAll('.fe-read-n')].map((e) => [e.dataset.for, e.textContent + (e.classList.contains('is-jump') ? '!' : '')]));
    const toggle = document.getElementById('reading-toggle'), loaded = ids(), was = areas();
    toggle?.click(); await sleep(200);
    const on = nums(), checked = toggle?.getAttribute('aria-checked'), match = d.querySelector('section[data-section-id="s"] .fe-read-match');
    const depth = fe.undoDepth; match?.click(); await sleep(300);
    const matched = ids(), same = areas() === was, after = nums(), steps = fe.undoDepth - depth;
    document.getElementById('save').click(); await sleep(600);
    const f = document.createElement('iframe'); f.src = 'page.html?saved'; document.body.append(f);
    for (let i = 0; i < 100 && f.contentDocument?.documentElement?.dataset.rendered !== 'true'; i++) await sleep(100);
    const published = [...(f.contentDocument?.querySelectorAll('.fe-block[data-block-id]') || [])].map((e) => e.dataset.blockId); f.remove();
    fe.undo(); await sleep(300); const undone = ids(), back = nums();
    toggle?.click(); await sleep(100); const off = d.querySelectorAll('.fe-read-n, .fe-read-match').length;
    return JSON.stringify({ loaded, on, checked, match: !!match, matched, same, after, steps, published, undone, back, off }); })()`);
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  const steps = [
    ['the section loads as low, high', JSON.stringify(v.loaded) === '["low","high"]'],
    ['Reading order on: low reads 1, high reads 2 and is marked', v.checked === 'true' && v.on?.low === '1' && v.on?.high === '2!' && Object.keys(v.on).length === 2],
    ['Match Layout: the blocks array reads high, low, one undo step', v.match && JSON.stringify(v.matched) === '["high","low"]' && v.steps === 1],
    ['Match Layout moves nothing and leaves no number marked', v.same && v.after?.high === '1' && v.after?.low === '2'],
    ["the saved page.html has high's markup before low's", v.published?.indexOf('high') >= 0 && v.published.indexOf('high') < v.published.indexOf('low')],
    ['one fe.undo() gives low, high, high marked again', JSON.stringify(v.undone) === '["low","high"]' && v.back?.high === '2!'],
    ['the switch off: no numbers, no Match Layout', v.off === 0],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF reading order: ${name}: ${JSON.stringify(v)}`); results.push({ name: `reading order: ${name}`, same: !!ok }); }
  // Scout 13: Match Layout clear of the page map. A tall first section, then 's' scrolled to the frame's middle, Reading order
  // on; at 1440 x 900 and 1024 x 768 (the page map shown inside the frame's right edge) every point of 's''s Match Layout,
  // 2 px apart inside its rounded ends, reaches the frame in the editor and the button in the frame (none under the page map),
  // and it is 24 px tall.
  const fit = {};
  for (const [w, h] of [[1440, 900], [1024, 768]]) {
    viewport(S, w, h); await pause(600);
    const m = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); fe.select(null);
      const bl = (id, area) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area, z: 1, justify: 'flex-start', align: 'flex-start' } } });
      const sec = (id, rows) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: rows, mobile: rows }, blocks: [bl(id + 'low', [8, 2, 10, 8]), bl(id + 'high', [2, 2, 4, 8])] });
      fe.load({ version: 1, title: 't', sections: [sec('a', 40), sec('s', 14)] }); await sleep(300);
      const toggle = document.getElementById('reading-toggle'); if (toggle?.getAttribute('aria-checked') !== 'true') toggle?.click(); await sleep(200);
      const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, s = d.querySelector('section[data-section-id="s"]');
      W.scrollTo(0, W.scrollY + s.getBoundingClientRect().top - W.innerHeight / 2); await sleep(400);
      const b = s.querySelector(':scope .fe-read-match'), map = document.getElementById('page-map');
      if (!b || !map || map.hidden) return JSON.stringify({ button: !!b, map: !!map && !map.hidden });
      const r = b.getBoundingClientRect(), fr = f.getBoundingClientRect(), mr = map.getBoundingClientRect();
      let points = 0; const misses = [];
      // Chrome hits a rounded box only inside its rounding, so only points inside the pill's ends count.
      const R = r.height / 2, inPill = (x, y) => (x - Math.min(Math.max(x, r.left + R), r.right - R)) ** 2 + (y - r.top - R) ** 2 <= (R - 1.5) ** 2;
      for (let y = r.top + 1; y <= r.bottom - 1; y += 2) for (let x = r.left + 1; x <= r.right - 1; x += 2) {
        if (!inPill(x, y)) continue; points++; const top = document.elementFromPoint(fr.left + x, fr.top + y), inner = d.elementFromPoint(x, y);
        if (top !== f || inner?.closest('.fe-read-match') !== b) misses.push([Math.round(x), Math.round(y), top?.className || top?.id || top?.tagName]);
      }
      toggle?.click(); await sleep(100);
      return JSON.stringify({ button: true, map: true, box: [r.left + fr.left, r.top + fr.top, r.width, r.height].map(Math.round), mapBox: [mr.left, mr.top, mr.width, mr.height].map(Math.round), points, misses: misses.slice(0, 6), missed: misses.length }); })()`);
    fit[w] = typeof m === 'string' ? JSON.parse(m) : m;
  }
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return '1'; })()`); viewport(S, 1600, 1000);
  const clear = (x) => x?.button && x.map && x.points > 0 && x.missed === 0 && x.box[3] >= 24;
  total++; if (clear(fit[1440]) && clear(fit[1024])) pass++; else console.log(`DIFF reading order: Match Layout clear of the page map: ${JSON.stringify(fit)}`);
  results.push({ name: 'reading order: at 1440 and 1024 every point of Match Layout reaches it, none under the page map; it is at least 24 px tall', same: clear(fit[1440]) && clear(fit[1024]) });
}
// Notes (block-notes.js, ours): on the demo a Text is selected and Alt+Shift+C opens its note box; 'Check prices' and Enter
// keep it as the block's note, with a yellow tab at its top right corner. The Notes list has one row, naming that block; Export
// HTML holds no 'Check prices'. The row's Resolve removes the note and the tab in one undo step; one fe.undo() brings it back.
if (part('block-notes')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); await sleep(200);
    const s = fe.model.sections.find((o) => o.blocks.some((b) => b.type === 'text' && !b.layout.desktop.hidden)), t = s && s.blocks.find((b) => b.type === 'text' && !b.layout.desktop.hidden);
    if (!t) return JSON.stringify({ none: true });
    const sid = s.id, bid = t.id, f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
    fe.select(sid, bid); await sleep(200);
    d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Ç', code: 'KeyC', altKey: true, shiftKey: true, bubbles: true, cancelable: true })); await sleep(200);
    const ta = d.querySelector('.fe-note-box[data-for="' + bid + '"] textarea'), boxed = !!ta && d.activeElement === ta;
    if (ta) { ta.value = 'Check prices'; ta.dispatchEvent(new W.Event('input', { bubbles: true })); ta.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })); }
    await sleep(300);
    const blk = () => fe.model.sections.find((o) => o.id === sid).blocks.find((b) => b.id === bid), tabOf = () => d.querySelector('.fe-note-tab[data-for="' + bid + '"]');
    const note = blk().note ?? null, tab = tabOf(), el = d.querySelector('.fe-block[data-block-id="' + bid + '"]');
    const tr = tab?.getBoundingClientRect(), br = el?.getBoundingClientRect(), corner = !!tr && !!br && Math.abs(tr.right - br.right) <= 12 && Math.abs(tr.top - br.top) <= 12;
    document.getElementById('notes-toggle').click(); await sleep(200);
    const rows = [...document.querySelectorAll('#notes-list .notes-row')], row = rows[0], named = row?.querySelector('.notes-row-name')?.textContent || '';
    const { exportHtml } = await import('./src/render.js'), exported = exportHtml(fe.model, '').includes('Check prices');
    const depth = fe.undoDepth; row?.querySelector('[data-note-resolve]')?.click(); await sleep(300);
    const resolved = { note: blk().note ?? null, tab: !!tabOf(), steps: fe.undoDepth - depth, rows: document.querySelectorAll('#notes-list .notes-row').length };
    fe.undo(); await sleep(300); const back = blk().note ?? null;
    return JSON.stringify({ bid, boxed, note, tab: !!tab, corner, rows: rows.length, rowBid: row?.dataset.bid, named, exported, resolved, back }); })()`);
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  const steps = [
    ['Alt+Shift+C on a selected Text opens its note box, focused', v.boxed],
    ["'Check prices' and Enter: the block's note is 'Check prices'", v.note === 'Check prices'],
    ['a note tab shows at its top right corner', v.tab && v.corner],
    ['the Notes list has one row, naming the block', v.rows === 1 && v.rowBid === v.bid && v.named.trim().length > 0],
    ["Export HTML holds no 'Check prices'", v.exported === false],
    ['Resolve: no note, no tab, one undo step', v.resolved?.note === null && !v.resolved.tab && v.resolved.steps === 1 && v.resolved.rows === 0],
    ['one fe.undo() brings the note back', v.back === 'Check prices'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF notes: ${name}: ${JSON.stringify(v)}`); results.push({ name: `notes: ${name}`, same: !!ok }); }
}
// The Notes list from the keyboard (notes-list-keys.js, ours): ArrowUp on View reaches Notes, Enter on Notes opens it with the focus on its first control;
// with a block selected Add and Show done are on, so Shift+Tab there goes round to its last; Escape closes it with the focus back on Notes. Real key presses.
if (part('notes-list-keys')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const read = () => evalJs(S, `(() => { const l = document.getElementById('notes-list'), a = document.activeElement;
    const all = [...l.querySelectorAll('button, input, textarea, select, a[href], [tabindex]')].filter((el) => !el.disabled && !el.hidden && el.getAttribute('tabindex') !== '-1');
    return JSON.stringify({ shown: !l.hidden, n: all.length, at: all.indexOf(a), notes: a?.id === 'notes-toggle', expanded: document.getElementById('notes-toggle').getAttribute('aria-expanded') }); })()`);
  // Notes is in the View menu (view-menu.js): ArrowUp on View opens it on its last item, Notes.
  evalJs(S, `(() => { const s = fe.model.sections.find((o) => o.blocks.length); fe.select(s.id, s.blocks[0].id); document.getElementById('view-toggle').focus(); return 1; })()`); await pause(150);
  browser(S, 'press', 'ArrowUp'); await pause(150);
  const before = read();
  browser(S, 'press', 'Enter'); await pause(250); const open = read();
  browser(S, 'press', 'Shift+Tab'); await pause(100); const round = read();
  browser(S, 'press', 'Escape'); await pause(200); const esc = read();
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const v = { before, open, round, esc };
  const steps = [
    ['the focus on Notes, the list closed', !before.shown && before.notes],
    ['Enter opens the list with the focus on its first control', open.shown && open.n >= 2 && open.at === 0 && open.expanded === 'true'],
    ['Shift+Tab on the first goes round to the last', round.shown && round.at === round.n - 1],
    ['Escape closes the list with the focus on Notes', !esc.shown && esc.notes && esc.expanded === 'false'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF notes list keys: ${name}: ${JSON.stringify(v)}`); results.push({ name: `notes list keys: ${name}`, same: !!ok }); }
}
// Export Site as One file (export-onefile.js, ours): the file opened in a frame shows its first page; pressing the header's
// About shows the About main alone and titles the tab with About's SEO Title ('About — <site>'); Back shows the first page again.
if (part('export-onefile')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const { oneFileHtml } = await import('./src/export-onefile.js'), { sitePages } = await import('./src/page-list.js'), { demoModel } = await import('./src/demo.js');
    const { pageSeoTitle } = await import('./src/page-seo-title.js');
    const css = await (await fetch('src/site.css')).text();
    const models = await Promise.all(sitePages().map(async ({ name }) => (name ? { header: demoModel().header, ...(await import('./src/pages/' + name + '.js')).PAGE } : demoModel())));
    const url = URL.createObjectURL(new Blob([oneFileHtml(models, css, 'home')], { type: 'text/html' }));
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:800px;z-index:99999'; f.src = url;
    document.body.append(f); await new Promise((res) => f.addEventListener('load', res, { once: true })); await sleep(300);
    const d = f.contentDocument, W = f.contentWindow, shown = () => [...d.querySelectorAll('main[data-page]')].filter((m) => !m.hidden).map((m) => m.dataset.page);
    const before = { shown: shown(), count: d.querySelectorAll('main[data-page]').length };
    d.querySelector('#header-nav a[href="#/about"]')?.click(); await sleep(400);
    const about = { shown: shown(), title: d.title, hash: W.location.hash, aboutTitle: pageSeoTitle(models[sitePages().findIndex((p) => p.name === 'about')]) };
    W.history.back(); await sleep(500);
    const back = { shown: shown(), hash: W.location.hash };
    f.remove(); URL.revokeObjectURL(url);
    return JSON.stringify({ before, about, back }); })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  const steps = [
    ['the file opens on its first page, one main of five shown', v.before?.count === 5 && JSON.stringify(v.before.shown) === JSON.stringify([''])],
    ["pressing About shows the About main alone, at '#/about'", JSON.stringify(v.about?.shown) === JSON.stringify(['about']) && v.about.hash === '#/about'],
    ["the tab's title is the About page's SEO Title", !!v.about?.aboutTitle && v.about.aboutTitle !== 'About' && v.about.title === v.about.aboutTitle],
    ['Back shows the first page again', JSON.stringify(v.back?.shown) === JSON.stringify([''])],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF one file: ${name}: ${JSON.stringify(v)}`); results.push({ name: `one file: ${name}`, same: !!ok }); }
}
// The single file's Page Not Found reads the #/address typed (missing-route.js, ours): the file Export Site's One file
// saves (Page Not Found's route script through the text block, email guard and embedFonts), opened at #/abuot, fills its
// Search the site box with abuot and offers 'Did you mean About?' linking #/about; #/servces then offers Services.
if (part('missing-route')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const { oneFileHtml } = await import('./src/export-onefile.js'), { siteExportModels } = await import('./src/export-site.js');
    const { embedFonts } = await import('./src/export-fonts.js'), { sitePages } = await import('./src/page-list.js');
    const { pageSeoTitle } = await import('./src/page-seo-title.js');
    const { css, models } = await siteExportModels(fe.model, null, { routes: true });
    const { html } = await embedFonts(oneFileHtml(models, css, sitePages()[0]?.name || 'home'), fetch);
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:800px;z-index:99999'; f.src = url + '#/abuot';
    document.body.append(f); await new Promise((res) => f.addEventListener('load', res, { once: true })); await sleep(400);
    const d = f.contentDocument, W = f.contentWindow;
    const read = () => { const m = [...d.querySelectorAll('main[data-page]')].filter((x) => !x.hidden), main = m[0], near = main?.querySelector('.fe-missing-near'), box = main?.querySelector('.fe-missing-search input[type="search"]');
      const q = (box?.value || '').trim().toLowerCase(), hits = [...(main?.querySelectorAll('.fe-missing-hit') || [])];
      return { shown: m.length, missing: !!main && 'missing' in main.dataset, page: main?.dataset.page ?? null, title: d.title, box: box?.value ?? null,
        rows: hits.length, onlyMatching: !!q && hits.every((li) => (li.style.display !== 'none') === li.getAttribute('data-words').toLowerCase().includes(q)),
        near: near && near.style.display !== 'none' ? near.textContent : null, nearLinks: [...(near?.querySelectorAll('a') || [])].map((a) => a.getAttribute('href')) }; };
    const abuot = read();
    W.location.hash = '#/servces'; await sleep(500); const servces = read();
    W.location.hash = '#/about'; await sleep(700); const about = { ...read(), want: pageSeoTitle(models[sitePages().findIndex((p) => p.name === 'about')]) };
    f.remove(); URL.revokeObjectURL(url);
    return JSON.stringify({ abuot, servces, about }); })()`);
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  const steps = [
    ['opened at #/abuot it shows Page Not Found alone', v.abuot?.shown === 1 && v.abuot.missing],
    ["its Search the site box holds 'abuot' and its list shows only the rows holding it", v.abuot?.box === 'abuot' && v.abuot.rows > 0 && v.abuot.onlyMatching],
    ["it reads 'Did you mean About?', linking #/about", v.abuot?.near === 'Did you mean About?' && JSON.stringify(v.abuot.nearLinks) === JSON.stringify(['#/about'])],
    ["#/servces then fills 'servces' and offers Services, linking #/services", v.servces?.missing && v.servces.box === 'servces' && v.servces.onlyMatching
      && v.servces.near === 'Did you mean Services?' && JSON.stringify(v.servces.nearLinks) === JSON.stringify(['#/services'])],
    ['#/about shows the About page, not Page Not Found', v.about?.shown === 1 && !v.about.missing && v.about.page === 'about' && !!v.about.want && v.about.title === v.about.want],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF one file missing route: ${name}: ${JSON.stringify(v)}`); results.push({ name: `one file missing route: ${name}`, same: !!ok }); }
}
// sealProbe and sealSteps (scripts/lib/seal-probe.mjs): an author's script that tries the editor's storage, cookies and
// windows, and what its findings must show.
// The published page opened from the editor (Exit's page.html?saved; published-seal.js, #1878; ours): page.html, as a
// page of the editor's origin, is only a shell around a frame sandboxed without allow-same-origin, and the page draws in
// that frame. A page whose HTML Code block runs sealProbe: every try fails, the editor's own storage and cookie keep
// their values, and a real press on Edit page (bottom left) opens the editor through the shell. fe-seal: the checks'
// server leaves this address unmarked (serve.mjs FLUID_CHECKS), so it opens as Exit's does.
if (part('serve')) { viewport(S, 1600, 1000); cleanStart(S, BASE);
  const KEY = 'fluid-editor:model:v2', L = { z: 1, justify: 'flex-start', align: 'flex-start' };
  const page = { version: 1, title: 'Shared Page', sections: [{ id: 'ps', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 },
    blocks: [{ id: 'pc', type: 'code', html: `<p>Probe</p><script>${sealProbe(false)}</script>`, layout: { desktop: { area: [1, 2, 4, 10], ...L }, mobile: { area: [1, 2, 4, 10], ...L } } }] }] };
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); localStorage.setItem('fe-canary', 'canary-ls'); localStorage.removeItem('fe-pwned'); document.cookie = 'fe-canary=canary-ck; path=/'; return '1'; })()`);
  goto(S, `${BASE}/page.html?saved&fe-seal`);
  let shell = false;
  try { waitFor(S, `(() => document.documentElement.dataset.sealed === 'shell')()`, 20); shell = true; } catch {}
  if (shell) evalJs(S, `(() => { window.__probe = null; addEventListener('message', (e) => { if (e.data && e.data.feProbe) window.__probe = e.data.feProbe; }); return '1'; })()`);
  try { waitFor(S, `(() => !!window.__probe && document.documentElement.dataset.sealedDrawn === 'true')()`, 30); } catch {}
  const got = evalJs(S, `(() => { const f = document.querySelector('iframe.fe-sealed-page'); let doc = 'none'; try { doc = f ? (f.contentDocument === null ? 'null' : 'readable') : 'none'; } catch (e) { doc = 'threw'; }
    return JSON.stringify({ probe: window.__probe || null, sandbox: f ? f.getAttribute('sandbox') : null, doc, frames: document.querySelectorAll('iframe').length, ls: localStorage.getItem('fe-canary'), pwned: localStorage.getItem('fe-pwned'), cookie: document.cookie }); })()`);
  const r = typeof got === 'string' ? JSON.parse(got) : got;
  // Edit page: 16 px from the left and bottom edges, about 33 px tall.
  mouse(S, 'move', 50, 966); await pause(40); mouse(S, 'down', 50, 966, { buttons: 1 }); await pause(30); mouse(S, 'up', 50, 966);
  let edit = '';
  try { waitFor(S, `(() => location.pathname.endsWith('/index.html') && !!window.fe)()`, 20); edit = evalJs(S, `(() => location.pathname + location.search)()`); } catch {}
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); document.cookie = 'fe-canary=; path=/; max-age=0'; return '1'; })()`);
  const flags = (r.sandbox || '').split(/\s+/);
  const steps = [
    ['page.html?saved is a shell around one frame sandboxed with allow-scripts and without allow-same-origin, whose document it cannot read',
      shell && r.frames === 1 && flags.includes('allow-scripts') && !flags.includes('allow-same-origin') && !flags.some((x) => /top-navigation(?!-to-custom)/.test(x)) && r.doc === 'null'],
    ...sealSteps(r.probe, 'Exit'),
    ["the editor's own localStorage and cookie keep their values, and nothing was written to it", r.ls === 'canary-ls' && r.pwned === null && String(r.cookie).includes('fe-canary=canary-ck')],
    ['a real press on Edit page opens the editor through the shell', /^\/(?:.*\/)?index\.html(?:\?|$)/.test(String(edit))],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF sealed page: ${name}: ${JSON.stringify({ ...r, edit })}`); results.push({ name: `sealed page: ${name}`, same: !!ok }); }
}
// Preview Export (export-preview.js, ours): a press opens a new tab (about:blank, no opener) showing the open page's
// exported file, titled '... (export preview)', in a frame sandboxed without allow-same-origin (#1878). The open page's
// HTML Code block runs sealProbe: every try at the editor's storage, cookies and windows fails; then its press on the
// first header link shows another exported page in the tab.
if (part('export-preview')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const L = { z: 1, justify: 'flex-start', align: 'flex-start' };
  const block = { id: 'xprobe', type: 'code', html: `<p>Probe</p><script>${sealProbe(true)}</script>`, layout: { desktop: { area: [1, 1, 2, 3], ...L }, mobile: { area: [1, 1, 2, 3], ...L } } };
  evalJs(S, `(async () => { localStorage.setItem('fe-canary', 'canary-ls'); localStorage.removeItem('fe-pwned'); document.cookie = 'fe-canary=canary-ck; path=/';
    const m = JSON.parse(JSON.stringify(fe.model)); m.sections[0].blocks.push(${JSON.stringify(block)}); fe.load(m); await new Promise((r) => setTimeout(r, 300));
    const o = window.open; window.open = (...a) => (window.__previewTab = o.apply(window, a)); fe.select(null); document.body.classList.add('dev-tools'); document.getElementById('dev-toggle').click(); return 1; })()`); await pause(200);
  browser(S, 'click', '#export-preview');
  // The new tab comes first in Chrome's page list, so these calls may run in the tab itself rather than the editor
  // (scripts/lib/cdp-run.mjs drives the first page): the tab is the opener's __previewTab, or else this preview tab.
  const tab = `(window.__previewTab || (document.documentElement.dataset.fePreview === 'export' ? window : null))`;
  let opened = false;
  try { waitFor(S, `(() => { try { const w = ${tab}; return !!w && w.document.documentElement.dataset.fePreview === 'export' && !!w.document.documentElement.dataset.shown; } catch (e) { return false; } })()`, 60); opened = true; } catch {}
  const r1 = evalJs(S, `(() => { const w = ${tab}; if (!w) return JSON.stringify({ none: true }); const d = w.document, f = d.querySelector('iframe');
    w.__probe = null; w.addEventListener('message', (e) => { if (e.data && e.data.feProbe) w.__probe = e.data.feProbe; });
    let doc = 'none'; try { doc = f ? (f.contentDocument === null ? 'null' : 'readable') : 'none'; } catch (e) { doc = 'threw'; }
    return JSON.stringify({ title: d.title, url: w.location.href, opener: String(w.opener), shown: d.documentElement.dataset.shown, sandbox: f ? f.getAttribute('sandbox') : null, doc }); })()`);
  try { waitFor(S, `(() => { try { const w = ${tab}; return !!w && !!w.__probe && w.document.documentElement.dataset.shown !== ${JSON.stringify(String((typeof r1 === 'string' ? JSON.parse(r1) : r1).shown))}; } catch (e) { return false; } })()`, 30); } catch {}
  const r2 = evalJs(S, `(() => { const w = ${tab}; let next = {}; try { next = w ? { title: w.document.title, shown: w.document.documentElement.dataset.shown, probe: w.__probe || null } : { none: true }; } catch (e) { next = { error: String(e) }; }
    setTimeout(() => w?.close(), 50); return JSON.stringify({ next }); })()`);
  await pause(500);
  const own = evalJs(S, `(() => JSON.stringify({ ls: localStorage.getItem('fe-canary'), pwned: localStorage.getItem('fe-pwned'), cookie: document.cookie }))()`);
  evalJs(S, `(() => { delete window.__previewTab; document.body.classList.remove('dev-tools'); localStorage.clear(); sessionStorage.clear(); document.cookie = 'fe-canary=; path=/; max-age=0'; return '1'; })()`);
  const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  const v = { first: json(r1), ...json(r2), own: json(own) };
  const flags = (v.first?.sandbox || '').split(/\s+/);
  const steps = [
    ["Preview Export opens a new tab, with no opener, whose title ends '(export preview)'", opened && !!v.first?.title?.endsWith('(export preview)') && v.first.url === 'about:blank' && v.first.opener === 'null'],
    ['the tab shows the page in a frame sandboxed with allow-scripts and without allow-same-origin, whose document it cannot read',
      flags.includes('allow-scripts') && !flags.includes('allow-same-origin') && !flags.some((x) => /top-navigation(?!-to-custom)/.test(x)) && v.first?.doc === 'null'],
    ...sealSteps(v.next?.probe, 'Preview Export'),
    ["the editor's own localStorage and cookie keep their values, and nothing was written to it", v.own?.ls === 'canary-ls' && v.own?.pwned === null && String(v.own?.cookie).includes('fe-canary=canary-ck')],
    ["the page's press on its first header link shows another exported page in the tab", !!v.next?.shown && v.next.shown !== v.first?.shown && !!v.next.title?.endsWith('(export preview)')],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF preview export: ${name}: ${JSON.stringify(v)}`); results.push({ name: `preview export: ${name}`, same: !!ok }); }
}
// Print Site (print-site.js, ours): with the print frame's window.print stubbed, a press notes 'Printing 5 pages' and calls
// print once, from a hidden frame holding the five pages as .fe-print-page sections.
if (part('print-site')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  evalJs(S, `(() => { window.__printed = 0; const d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow');
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { configurable: true, get() { const w = d.get.call(this);
      if (w && this.classList.contains('fe-print-frame')) w.print = () => { window.__printed++; window.__printPages = this.contentDocument.querySelectorAll('.fe-print-page').length; };
      return w; } });
    fe.select(null); document.body.classList.add('dev-tools'); document.getElementById('dev-toggle').click(); return 1; })()`); await pause(200);
  browser(S, 'click', '#print-site');
  try { waitFor(S, '(() => window.__printed > 0)()', 30); } catch {} await pause(1000);
  const r = evalJs(S, `(() => { const out = JSON.stringify({ printed: window.__printed, pages: window.__printPages ?? null, note: document.getElementById('page-file-note').textContent, frames: document.querySelectorAll('iframe.fe-print-frame').length }); document.body.classList.remove('dev-tools'); return out; })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  const steps = [
    ["the note reads 'Printing 5 pages'", v.note === 'Printing 5 pages'],
    ['print is called once, from one hidden frame holding five pages', v.printed === 1 && v.pages === 5 && v.frames === 1],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF print site: ${name}: ${JSON.stringify(v)}`); results.push({ name: `print site: ${name}`, same: !!ok }); }
}
// Cmd+drag on an empty part of a section draws a box for a new block (draw-add.js, ours): on one 10-row section with no blocks, a
// real Meta-held drag from the cell on row 2, column 3 to the one on row 5, column 10 shows a box reading '8 × 4' and on the let
// go opens Add Block; Shape picked lands on 2/3/6/11 in one undo step. A plain drag over the same cells adds nothing, opens nothing.
if (part('draw-add')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const setup = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks: [] }] }); await sleep(300);
    const f = document.getElementById('site-frame'); f.contentWindow.scrollTo(0, 0); fe.select(null); await sleep(200);
    const o = f.getBoundingClientRect(), m = fe.measure('s'), y = (r) => m.r.top + m.rows.slice(0, r - 1).reduce((t, h) => t + h + m.rg, 0) + m.rows[r - 1] / 2, x = (c) => (m.colStart[c - 1] + m.colEnd[c - 1]) / 2;
    return JSON.stringify({ from: [o.left + x(3), o.top + y(2)], to: [o.left + x(10), o.top + y(5)] }); })()`);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, menu = document.getElementById('add-block-menu');
    return JSON.stringify({ box: d.querySelector('.fe-draw-box')?.textContent || null, open: !menu.hidden, blocks: fe.model.sections[0].blocks.map((b) => b.type + ' ' + b.layout.desktop.area.join('/')), depth: fe.undoDepth }); })()`);
  const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  const drawn = async (p, mods) => {
    mouse(S, 'move', ...p.from, { mods }); mouse(S, 'down', ...p.from, { mods });
    for (let k = 1; k <= 12; k++) { mouse(S, 'move', p.from[0] + (p.to[0] - p.from[0]) * k / 12, p.from[1] + (p.to[1] - p.from[1]) * k / 12, { buttons: 1, mods }); await pause(25); }
    await pause(150); const held = json(read());
    mouse(S, 'up', ...p.to, { mods }); await pause(400);
    return held;
  };
  const p1 = json(await setup());
  const held = await drawn(p1, ['Meta']), opened = json(read());
  evalJs(S, `(() => { document.querySelector('#add-block-menu button[data-add="Shape"]')?.click(); return 1; })()`); await pause(500);
  const added = json(read());
  const p2 = json(await setup());
  const plainHeld = await drawn(p2, []), plain = json(read());
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); return '1'; })()`);
  const steps = [
    ["held with Meta: a box reading '8 × 4'", held.box === '8 × 4' && !held.open],
    ['let go: the box gone, Add Block open, nothing added yet', opened.box === null && opened.open && opened.blocks.length === 0],
    ['Shape picked: one Shape on 2/3/6/11, Add Block closed', JSON.stringify(added.blocks) === JSON.stringify(['shape 2/3/6/11']) && !added.open],
    ['that is one undo step', added.depth - opened.depth === 1],
    ['a plain drag over the same cells draws no box, adds nothing and opens nothing', plainHeld.box === null && plain.blocks.length === 0 && !plain.open],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF draw add: ${name}: ${JSON.stringify({ p1, held, opened, added, plainHeld, plain })}`); results.push({ name: `draw add: ${name}`, same: !!ok }); }
}
// Undo and Redo bring back the selection held when each step was made (undo-select.js, ours): Shapes 'a' on 2/2/4/6 and 'b'
// on 2/10/4/14, both selected with Shift and moved one column with ArrowRight; nothing selected, then Undo selects a and b as a
// group again on their first areas, the focus on a; the Redo button keeps both selected, on the moved areas.
if (part('undo-select')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
    const shape = (id, area) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area, z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'center', align: 'center' } } });
    fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks: [shape('a', [2, 2, 4, 6]), shape('b', [2, 10, 4, 14])] }] }); await sleep(300);
    const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow; W.scrollTo(0, 0);
    const areas = () => fe.model.sections[0].blocks.map((o) => o.id + ' ' + o.layout.desktop.area.join('/')).join(), read = () => ({ ids: fe.selIds, areas: areas(), focus: d.activeElement?.dataset?.blockId || null });
    fe.select('s', 'a'); await sleep(150);
    const e = d.querySelector('.fe-block[data-block-id="b"]'), q = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2, pointerId: 1, isPrimary: true, shiftKey: true };
    e.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, button: 0, buttons: 1 })); d.documentElement.dispatchEvent(new W.PointerEvent('pointerup', { ...o, button: 0, buttons: 0 })); await sleep(200);
    const group = read();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', bubbles: true, cancelable: true })); await sleep(200);
    const moved = read(), depth = fe.undoDepth;
    fe.select(null); await sleep(150); const none = read();
    fe.undo(); await sleep(300); const undone = read();
    document.getElementById('redo').click(); await sleep(300); const redone = read();
    fe.select(null); return JSON.stringify({ group, moved, depth, none, undone, redone }); })()`);
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); return '1'; })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  const steps = [
    ['Shift picks a and b, ArrowRight moves both one column in one step', v.group?.ids.join() === 'a,b' && v.moved.areas === 'a 2/3/4/7,b 2/11/4/15' && v.depth === 1],
    ['with nothing selected, Undo selects a and b as a group again, on their first areas', v.none?.ids.length === 0 && v.undone?.ids.join() === 'a,b' && v.undone.areas === 'a 2/2/4/6,b 2/10/4/14'],
    ['the focus is on a after the Undo', v.undone?.focus === 'a'],
    ['the Redo button keeps both selected, on the moved areas', v.redone?.ids.join() === 'a,b' && v.redone.areas === 'a 2/3/4/7,b 2/11/4/15'],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF undo selection: ${name}: ${JSON.stringify(v)}`); results.push({ name: `undo selection: ${name}`, same: !!ok }); }
}
// A lock holds Move Up and Move Down on the phone toolbar (block-lock.js phoneMoveHeld): Shapes 'a' (phone 1/2/3/10) and 'b'
// (phone 3/2/5/10, locked). Move Up on b and Move Down on a leave both phone places and show the lock note; unlocked, Move Up on b
// puts it on row 1.
if (part('block-lock')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
    const shape = (id, ph, locked) => ({ id, type: 'shape', label: id, fill: '#ccc', ...(locked ? { locked: true } : {}), layout: { desktop: { area: [ph[0], 2, ph[2], 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: ph, z: 1, justify: 'center', align: 'center' } } });
    fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks: [shape('a', [1, 2, 3, 10]), shape('b', [3, 2, 5, 10], true)] }] }); await sleep(250);
    fe.setBp('mobile'); await sleep(400);
    const blk = (id) => fe.model.sections[0].blocks.find((o) => o.id === id), areas = () => ['a', 'b'].map((id) => blk(id).layout.mobile.area.join('/')).join(' ');
    const hideNote = () => { const n = document.querySelector('.lock-note'); if (n) n.hidden = true; }, noted = () => { const n = document.querySelector('.lock-note'); return !!n && !n.hidden; };
    const press = async (id, act) => { hideNote(); fe.select('s', id); await sleep(250); const btn = document.querySelector('#block-toolbar [data-tb="' + act + '"]'); btn?.click(); await sleep(250); return { btn: !!btn, areas: areas(), note: noted() }; };
    const start = areas(), upB = await press('b', 'up'), downA = await press('a', 'down');
    delete blk('b').locked; const free = await press('b', 'up');
    fe.select(null); return JSON.stringify({ start, upB, downA, free, bRow: blk('b').layout.mobile.area[0] }); })()`);
  evalJs(S, `(() => { fe.select(null); fe.setBp('desktop'); localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  const v = typeof r === 'string' ? JSON.parse(r) : r;
  const steps = [
    ['locked b, Move Up: both phone areas unchanged, the lock note shows', v.upB?.btn && v.upB.areas === v.start && v.upB.note],
    ['a under a locked b, Move Down: both phone areas unchanged, the lock note shows', v.downA?.btn && v.downA.areas === v.start && v.downA.note],
    ['b unlocked, Move Up: b starts on phone row 1', v.free?.btn && v.bRow === 1 && !v.free.note],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone move lock: ${name}: ${JSON.stringify(v)}`); results.push({ name: `phone move lock: ${name}`, same: !!ok }); }
}
// A block dragged into a stack, and a child dragged out of one (stack-drag.js, ours): a column stack 'st' on the right holding Texts
// k1 and k2, and a Shape 's' on the left. A real drag of s to between k1 and k2 shows the line there; let go, st's children read k1, s, k2, the
// section has 1 top-level block, one undo step. After fe.undo(), k2 picked from Layers and dragged onto the grid at row 9, line 3:
// st holds k1 only, so it unstacks, and k2 is a block whose area starts 9/3.
if (part('stack-drag')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  const read = () => json(evalJs(S, `(() => { const bs = fe.model.sections[0].blocks; return JSON.stringify({ top: bs.map((b) => b.id), kids: bs.find((b) => b.id === 'st')?.children.map((c) => c.id) || null, k2: bs.find((b) => b.id === 'k2')?.layout.desktop.area.join('/') || null, depth: fe.undoDepth }); })()`));
  const at = (js) => json(evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const f = document.getElementById('site-frame'), d = f.contentDocument, o = f.getBoundingClientRect();
    const box = (id) => d.querySelector('.fe-block[data-block-id="' + id + '"], .stack-child-container[data-kid="' + id + '"]').getBoundingClientRect(); ${js} })()`));
  const p1 = at(`fe.setBp('desktop');
    const L = (a, m) => ({ desktop: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: m, z: 1, justify: 'flex-start', align: 'flex-start' } });
    const text = (id, a) => ({ id, type: 'text', html: '<p>' + id + ' words</p>', layout: L(a, [1, 2, 3, 10]) });
    fe.load({ version: 1, title: 't', sections: [{ id: 'z', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [
      { id: 'st', type: 'stack', direction: 'column', gap: 20, children: [text('k1', [2, 16, 4, 24]), text('k2', [4, 16, 6, 24])], layout: L([2, 16, 8, 24], [1, 2, 7, 10]) },
      { id: 's', type: 'shape', label: 's', fill: '#ccc', layout: L([2, 3, 5, 9], [8, 2, 11, 10]) }] }] }); await sleep(300);
    f.contentWindow.scrollTo(0, 0); fe.select(null); await sleep(200);
    const s = box('s'), st = box('st'), k1 = box('k1'), k2 = box('k2');
    return JSON.stringify({ from: [o.left + s.left + s.width / 2, o.top + s.top + s.height / 2], to: [o.left + st.left + st.width / 2, o.top + (k1.bottom + k2.top) / 2] });`);
  const path = (p) => Array.from({ length: 13 }, (_, k) => [p.from[0] + (p.to[0] - p.from[0]) * k / 12, p.from[1] + (p.to[1] - p.from[1]) * k / 12]);
  const start = read();
  moves(S, path(p1), { gapMs: 30, held: true, keep: true }); await pause(250);
  const line = evalJs(S, `!!document.getElementById('site-frame').contentDocument.querySelector('.fe-stack-slot')`);
  mouse(S, 'up', ...p1.to); await pause(500);
  const joined = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(400);
  const undone = read();
  const p2 = at(`fe.select('z', 'st'); await sleep(200); document.querySelector('button[data-sc="layers"]')?.click(); await sleep(200);
    document.querySelector('#layers-panel li[data-layer="k2"]')?.click(); await sleep(250);
    document.getElementById('layers-panel').hidden = true; await sleep(100); // picked there; closed so its box covers no cell
    const k2 = box('k2'), m = fe.measure('z'), y = m.r.top + m.rows.slice(0, 8).reduce((t, h) => t + h + m.rg, 0) + m.rows[8] / 2, x = (m.colStart[2] + m.colEnd[2]) / 2;
    // a quarter in from k2's left: picked, its south resize handle (34px, at the middle of its foot) covers its centre
    return JSON.stringify({ from: [o.left + k2.left + k2.width / 4, o.top + k2.top + k2.height / 2], to: [o.left + x, o.top + y] });`);
  moves(S, path(p2), { gapMs: 30, held: true }); await pause(500);
  const out = read();
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); return '1'; })()`);
  const steps = [
    ['held between k1 and k2, a line shows in the stack', line === true],
    ["let go: st's children read k1, s, k2", JSON.stringify(joined.kids) === JSON.stringify(['k1', 's', 'k2'])],
    ['the section has 1 top-level block', JSON.stringify(joined.top) === JSON.stringify(['st'])],
    ['that is one undo step', joined.depth - start.depth === 1],
    ['fe.undo() puts s back beside the stack', JSON.stringify(undone.top) === JSON.stringify(start.top) && JSON.stringify(undone.kids) === JSON.stringify(start.kids)],
    ['k2 dragged out: the stack, left with k1, unstacks', out.kids === null && out.top.includes('k1') && out.top.includes('k2') && !out.top.includes('st')],
    ['k2 is a block whose area starts 9/3', /^9\/3\//.test(out.k2 || '')],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF stack drag: ${name}: ${JSON.stringify({ p1, p2, line, start, joined, undone, out })}`); results.push({ name: `stack drag: ${name}`, same: !!ok }); }
}
// Phone only in Add Block (phone-only.js; ours): in Mobile view the switch under Search adds the block hidden on desktop,
// one undo step; the switch keeps its state for the session, and off the next block shows on both layouts. The phone's
// section chrome has no Add Block (section-chrome.js), so Add Block opens there by a real Cmd+drag on an empty section (draw-add.js).
if (part('phone-only')) { viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  const q = (js) => json(evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const f = document.getElementById('site-frame'), d = f.contentDocument, M = document.getElementById('add-block-menu'); ${js} })()`));
  const open = async () => {
    const p = q(`fe.select(null); f.contentWindow.scrollTo(0, 0); await sleep(300); const o = f.getBoundingClientRect(), m = fe.measure('s'),
      y = (r) => m.r.top + m.rows.slice(0, r - 1).reduce((t, h) => t + h + m.rg, 0) + m.rows[r - 1] / 2, x = (c) => (m.colStart[c - 1] + m.colEnd[c - 1]) / 2;
      return JSON.stringify({ from: [o.left + x(3), o.top + y(2)], to: [o.left + x(8), o.top + y(4)] });`);
    const mods = ['Meta'];
    mouse(S, 'move', ...p.from, { mods }); mouse(S, 'down', ...p.from, { mods });
    for (let k = 1; k <= 12; k++) { mouse(S, 'move', p.from[0] + (p.to[0] - p.from[0]) * k / 12, p.from[1] + (p.to[1] - p.from[1]) * k / 12, { buttons: 1, mods }); await pause(25); }
    await pause(150); mouse(S, 'up', ...p.to, { mods }); await pause(400);
    return q(`const sw = M.querySelector('[data-am="only"]'); return JSON.stringify({ sid: M.hidden ? null : M.dataset.sid, label: sw?.textContent || null, on: sw?.getAttribute('aria-checked') || null });`);
  };
  const pick = (sid, flip) => q(`const s = fe.model.sections.find((x) => x.id === '${sid}'), had = new Set(s.blocks.map((b) => b.id)), depth = fe.undoDepth;
    ${flip ? "M.querySelector('[data-am=\"only\"]').click(); await sleep(100);" : ''} const on = M.querySelector('[data-am="only"]').getAttribute('aria-checked');
    M.querySelector('button[data-add="Text"]').click(); await sleep(400);
    const b = s.blocks.find((x) => !had.has(x.id)); if (!b) return JSON.stringify({ on, id: null });
    const pill = d.querySelector('.fe-label[data-for="' + b.id + '"] .fe-label-only')?.textContent || null;
    document.querySelector('button[data-sc="layers"]')?.click(); await sleep(200);
    const row = document.querySelector('#layers-panel li[data-layer="' + b.id + '"] .lp-only')?.textContent || null; document.getElementById('layers-panel').hidden = true;
    return JSON.stringify({ on, id: b.id, desk: !!b.layout.desktop.hidden, phone: !!b.layout.mobile.hidden, steps: fe.undoDepth - depth, pill, row });`);
  const drawn = (id) => q(`await sleep(400); const el = d.querySelector('.fe-block[data-block-id="${id}"]'); return JSON.stringify(!!el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none');`);
  q(`sessionStorage.removeItem('fe-add-only:v1'); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks: [] }] }); await sleep(300);
    fe.setBp('mobile'); await sleep(500); return '1';`);
  const m1 = await open();
  const one = m1.sid ? pick(m1.sid, true) : {};
  const onPhone = one.id ? await drawn(one.id) : null;
  q(`fe.setBp('desktop'); return '1';`);
  const onDesk = one.id ? await drawn(one.id) : null;
  const undone = q(`const depth = fe.undoDepth; fe.undo(); await sleep(300); return JSON.stringify({ gone: !fe.model.sections.some((s) => s.blocks.some((b) => b.id === '${one.id}')), steps: depth - fe.undoDepth });`);
  q(`fe.setBp('mobile'); await sleep(500); return '1';`);
  const m2 = await open();
  const two = m2.sid ? pick(m2.sid, true) : {};
  q(`fe.select(null); fe.setBp('desktop'); sessionStorage.removeItem('fe-add-only:v1'); localStorage.clear(); return '1';`); await pause(300);
  const steps = [
    ["Add Block in Mobile view has a 'Phone only' switch, off", m1.label === 'Phone only' && m1.on === 'false'],
    ['switched on, Text is added: hidden on desktop, shown on the phone', one.on === 'true' && one.desk === true && one.phone === false && onPhone === true],
    ['that is one undo step', one.steps === 1],
    ["its hover pill and its Layers row say 'Phone only'", one.pill === 'Phone only' && one.row === 'Phone only'],
    ['in Desktop view it is not drawn', onDesk === false],
    ['one fe.undo() removes it', undone.gone === true && undone.steps === 1],
    ['the switch is still on when Add Block opens again', m2.on === 'true'],
    ['switched off, the next block shows on both layouts', two.on === 'false' && two.desk === false && two.phone === false && !two.pill],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF phone only: ${name}: ${JSON.stringify({ m1, one, onPhone, onDesk, undone, m2, two })}`); results.push({ name: `phone only: ${name}`, same: !!ok }); }
}
// Tidy Section (tidy-section.js; ours): Alt+Shift+T on a selected block closes the empty rows between its section's blocks to
// one and moves an edge one column off a block's same edge onto it, in one undo step, with a note. Real presses.
if (on) { const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const shape = (id, area) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area, z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'center', align: 'center' } } });
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [shape('a', [2, 2, 4, 8]), shape('b', [8, 2, 10, 9]), shape('c', [8, 10, 10, 16])] }] });
    await sleep(300); fe.select('s', 'a'); await sleep(200);
    const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="a"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const read = () => json(evalJs(S, `(() => { const bs = fe.model.sections[0].blocks, at = (id) => bs.find((x) => x.id === id)?.layout.desktop.area.join('/') ?? null;
    return JSON.stringify({ a: at('a'), b: at('b'), c: at('c'), depth: fe.undoDepth, title: document.getElementById('undo').title, note: document.querySelector('.lock-note:not([hidden])')?.textContent || null }); })()`));
  const start = read();
  browser(S, 'press', 'Alt+Shift+t'); await pause(400); const tidied = read();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(250); const undone = read();
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  const all = { start, tidied, undone };
  const steps = [
    ['a on 2/2/4/8, b on 8/2/10/9, c on 8/10/10/16 to start', start.a === '2/2/4/8' && start.b === '8/2/10/9' && start.c === '8/10/10/16'],
    ['Alt+Shift+T on a: b reads 5/2/7/8, rows closed to one gap and its edge onto a\'s', tidied.b === '5/2/7/8' && tidied.a === '2/2/4/8'],
    ['c reads 5/10/7/16', tidied.c === '5/10/7/16'],
    ['one undo step', tidied.depth === start.depth + 1],
    ['the note names 3 rows and 1 edge', tidied.note === 'Closed 3 rows, lined up 1 edge' && tidied.title === 'Undo Closed 3 rows, lined up 1 edge'],
    ['one fe.undo() gives the first areas', undone.a === start.a && undone.b === start.b && undone.c === start.c && undone.depth === start.depth],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF tidy section: ${name}: ${JSON.stringify(all)}`); results.push({ name: `tidy section: ${name}`, same: !!ok }); }
}
// Key hints (key-hints.js; ours): Cmd held 0.8 s over a selected block labels the toolbar's Duplicate with the sheet's keys
// and the top bar's Undo too; letting go takes them away; Cmd then D before 0.7 s shows none and duplicates the block.
if (on) { const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const q = (body) => json(evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); ${body} })()`));
  const meta = (type) => `{ const f = document.getElementById('site-frame'), d = f.contentDocument; (d.activeElement || d.body).dispatchEvent(new f.contentWindow.KeyboardEvent('${type}', { key: 'Meta', code: 'MetaLeft', metaKey: ${type === 'keydown'}, bubbles: true, cancelable: true })); }`;
  const read = `const tags = [...document.querySelectorAll('.key-hints:not([hidden]) .key-hint')], of = (k) => tags.find((t) => t.dataset.for === k)?.textContent ?? null;
    return JSON.stringify({ dup: of('duplicate'), undo: of('undo'), count: tags.length, hidden: document.querySelector('.key-hints')?.getAttribute('aria-hidden'), blocks: fe.model.sections[0].blocks.length, want: /Mac/.test(navigator.platform) ? '⌘D' : 'Ctrl+D' });`;
  q(`fe.setBp('desktop'); const s = fe.model.sections[0], id = s.blocks[0].id; fe.select(s.id, id); await sleep(300);
    const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="' + id + '"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1;`);
  const start = q(read);
  const held = q(`${meta('keydown')} await sleep(800); ${read}`);
  const gone = q(`${meta('keyup')} await sleep(100); ${read}`);
  q(`${meta('keydown')} await sleep(200); return 1;`);
  browser(S, 'press', 'Meta+d'); await pause(900);
  const pressed = q(read);
  evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  const all = { start, held, gone, pressed };
  const steps = [
    ['no key labels before Cmd is held', start.count === 0],
    ["Cmd held 0.8 s: the toolbar's Duplicate shows its keys from the sheet", held.dup === held.want],
    ["the top bar's Undo shows a key label too, and the labels are aria-hidden", !!held.undo && held.hidden === 'true'],
    ['letting go of Cmd: no labels', gone.count === 0],
    ['Cmd then D before 0.7 s: no labels showed and the block was duplicated', pressed.count === 0 && pressed.blocks === start.blocks + 1],
  ];
  for (const [name, ok] of steps) { total++; if (ok) pass++; else console.log(`DIFF key hints: ${name}: ${JSON.stringify(all)}`); results.push({ name: `key hints: ${name}`, same: !!ok }); }
}
// Case files (scripts/cases/chrome-check/<feature>.mjs, scripts/lib/case-files.mjs): add(what, ok, detail) is one row.
// Each case file is a part of its own (they all start over), named cases/<file>.
await runCaseFiles('chrome-check', { S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, PORT, add: (name, ok, detail) => { total++; if (ok) pass++; else console.log(`DIFF ${name}: ${detail || ''}`); results.push({ name, same: !!ok }); } }, (file) => part(`cases/${file.replace(/\.mjs$/, '')}`));
lap();
// The stored file's own fields, so a stitched file is the same bytes as a full run's (scripts/stitch-shards.mjs).
const head = { check: 'block toolbar and selection rings', tolerance: 1 };
if (shard) {
  const name = `${shard.k}-of-${shard.n}`;
  writeFileSync(new URL(`../parity/chrome-check.shard-${name}.json`, import.meta.url), `${JSON.stringify({ ...head, head, indent: 2, shard: name, parts: ran, all: PARTS, secs, rows, pass, total, results }, null, 1)}\n`);
  console.log(`Editor chrome: ${pass} of ${total} checks match in shard ${name} (${ran.length} of ${PARTS.length} parts)`);
  process.exit(total && pass === total ? 0 : 1);
}
console.log(`Editor chrome: ${pass} of ${total} checks match`);
writeFileSync(new URL('../parity/chrome-check.json', import.meta.url), JSON.stringify({ ...head, pass, total, results }, null, 2) + '\n');
process.exit(total && pass === total ? 0 : 1);
