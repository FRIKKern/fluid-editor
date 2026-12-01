// G4: walk a held drag and resize in our editor 1px at a time, as parity/findings/SNAP.json did on
// the oracle, and compare the px where the target changes and what it changes to, within 1px.
// Writes parity/snap-check.json. Usage: npm run snap-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, cleanStart, drag, moves, mouse, browser } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/SNAP.json', import.meta.url)));
ensureVisible(S);
viewport(S, 1600, 1000);
cleanStart(S, BASE);
goto(S, `${BASE}/index.html?replay`); await pause(2200);
const LEGS = [['xOut', 'x', 0, 'x+'], ['xBack', 'x', null, 'x-'], ['xHome', 'x', null, 'x0'], ['yOut', 'y', 0, 'y+'], ['yBack', 'y', null, 'y-'], ['yHome', 'y', null, 'y0']];
let pass = 0, total = 0;
const results = [];
for (const r of F.readings) {
  const mx = r.mx, my = r.my;
  const got = evalJs(S, `(async () => { const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const s = fe.model.sections[${r.section}];
    const bid = [...d.querySelectorAll('section[data-section-id="' + s.id + '"] .fe-block')].map((e) => e.dataset.blockId)[${r.block}];
    const b = d.querySelector('.fe-block[data-block-id="' + bid + '"]');
    W.scrollTo({ top: W.scrollY + b.getBoundingClientRect().top - 300, behavior: 'instant' }); await sleep(100);
    fe.select(s.id, bid); await sleep(100);
    const el = ${r.kind === 'move' ? 'b' : `d.querySelector('.fe-handle[data-dir="${r.kind}"]')`};
    const q = el.getBoundingClientRect(); const cx = q.left + q.width / 2, cy = q.top + q.height / 2;
    const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 };
    el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, clientX: cx, clientY: cy, buttons: 1 }));
    const read = () => { const e = d.querySelector('.fe-transform-indicator'); return e ? W.getComputedStyle(e).gridArea : null; };
    const move = (x, y) => d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x, clientY: y, buttons: 1 }));
    move(cx + 14, cy); await sleep(20); move(cx, cy); await sleep(20);
    const walk = async (axis, from, to) => { const seen = []; let last = read(); const step = from < to ? 1 : -1; for (let v = from; v !== to + step; v += step) { move(axis === 'x' ? cx + v : cx, axis === 'y' ? cy + v : cy); await sleep(4); const a = read(); if (a !== last) seen.push([v, a]); last = a; } return seen; };
    // What the target reads where each leg starts is kept too.
    const out = {}, at = {}, leg = async (name, axis, from, to) => { at[name] = read(); out[name] = await walk(axis, from, to); };
    await leg('xOut', 'x', 0, ${mx}); await leg('xBack', 'x', ${mx}, -${mx}); await leg('xHome', 'x', -${mx}, 0);
    await leg('yOut', 'y', 0, ${my}); await leg('yBack', 'y', ${my}, -${my}); await leg('yHome', 'y', -${my}, 0);
    d.dispatchEvent(new W.PointerEvent('pointercancel', { ...o, buttons: 0 }));
    d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(100); while (fe.canUndo) fe.undo();
    return JSON.stringify({ ...out, at }); })()`);
  // Where each leg's walk starts: the oracle's first entry is at the next px, ours can be at that px itself.
  const FROM = { xOut: 0, xBack: mx, xHome: -mx, yOut: 0, yBack: my, yHome: -my };
  for (const [leg] of LEGS) {
    // The first step of a walk can note the target appearing on its start; only that entry is dropped, so a return home later in a leg counts.
    const appear = ([v, a], k) => k === 0 && a === r.start.join(' / ') && Math.abs(v - FROM[leg]) <= 1;
    const want = r[leg].filter((x, k) => !appear(x, k)), have = got[leg].filter((x, k) => !appear(x, k));
    // A leg where the oracle saw no change passes only where ours shows the target, on the area the oracle's last change (or its start) left.
    const from = [[[0, r.start.join(' / ')]], ...LEGS.slice(0, LEGS.findIndex(([l]) => l === leg)).map(([l]) => r[l])].filter((x) => x.length).at(-1).at(-1)[1];
    total++;
    const ok = want.length === have.length && want.every(([v, a], k) => Math.abs(v - have[k][0]) <= 1 && a === have[k][1]) && (want.length > 0 || String(got.at[leg] ?? '').replace(/ /g, '') === from.replace(/ /g, ''));
    if (ok) pass++; else console.log(`DIFF ${r.kind} section ${r.section} block ${r.block} ${leg}: oracle ${JSON.stringify(want)} ours ${JSON.stringify(have)}${want.length ? '' : ` from ${from}, ours ${got.at[leg] ?? 'none'}`}`);
    results.push({ kind: r.kind, section: r.section, block: r.block, leg, ok });
  }
}
// From a margin, on desktop and a phone, on a block made here: CAP-G4MARGIN.json, CAP-G4PHONE.json, CAP-G4MARGIN2.json to CAP-G4MARGIN6.json, and X2's reads from the right margin track.
// The last number is the y walk (my) from the recipe; X2's reads walked no y (my 0).
const WALKS = [
  ['CAP-G4MARGIN', 'se, left margin', 'desktop', [1, 1, 7, 7], 110, 50],
  ['CAP-G4MARGIN', 'move, left margin', 'desktop', [1, 1, 7, 7], 110, 50],
  // The same block dragged to the right edge: its move, and a resize from its nw corner.
  ['CAP-G4MARGIN', 'move, right margin', 'desktop', [1, 20, 7, 26], 110, 50],
  ['CAP-G4MARGIN', 'nw, right margin', 'desktop', [1, 20, 7, 26], 110, 50],
  ['CAP-G4MARGIN2', 'se, left margin, to 200', 'desktop', [1, 1, 7, 7], 200, 50],
  ['CAP-G4MARGIN2', 'phone, move, left margin', 'mobile', [1, 1, 7, 9], 110, 50],
  ['CAP-G4MARGIN2', 'phone, se, left margin', 'mobile', [1, 1, 7, 9], 110, 50],
  ['CAP-G4MARGIN3', 'move', 'mobile', [1, 1, 7, 7], 220, 20],
  ['CAP-G4MARGIN4', 'move', 'mobile', [1, 1, 7, 5], 300, 20],
  ['CAP-G4MARGIN5', 'move', 'desktop', [1, 1, 7, 22], 300, 20],
  ['CAP-G4MARGIN5', 'se', 'desktop', [1, 1, 7, 22], 300, 20],
  ['CAP-G4MARGIN6', 'se', 'desktop', [1, 1, 7, 22], 400, 20],
  ['CAP-G4PHONE', 'move', 'mobile', [1, 2, 7, 10], 110, 70],
  ['CAP-G4PHONE', 'se', 'mobile', [1, 2, 7, 10], 110, 70],
  // From the right margin track, a lone block on desktop: its right edge leads, as far as column 2 (X2's table; 6 wide is in mid-check).
  ['CAP-X2STEPS', 'w2', 'desktop', [1, 25, 7, 27], 280],
  ['CAP-X2STEPS', 'w7', 'desktop', [1, 20, 7, 27], 280],
  ['CAP-X2STEPS', 'w8', 'desktop', [1, 19, 7, 27], 280],
  ['CAP-X2STEPS', 'w10', 'desktop', [1, 17, 7, 27], 280],
  ['CAP-X2STEPS', 'w4 on 26', 'desktop', [1, 23, 7, 27], 280],
  ['CAP-X2STEPS3', 'r w2', 'desktop', [1, 25, 7, 27], 280],
  ['CAP-X2STEPS3', 'r w7', 'desktop', [1, 20, 7, 27], 280],
  ['CAP-X2STEPS3', 'r w10', 'desktop', [1, 17, 7, 27], 280],
  ['CAP-X2WIDTHS', 'r w1', 'desktop', [1, 26, 7, 27], 280],
  ['CAP-X2WIDTHS', 'r w11', 'desktop', [1, 16, 7, 27], 280],
  ['CAP-X2WIDTHS', 'r w13', 'desktop', [1, 14, 7, 27], 280],
  ['CAP-X2WIDTHS', 'r w12', 'desktop', [1, 15, 7, 27], 280],
  ['CAP-X2WIDTHS2', 'A w12 middle walk', 'desktop', [1, 15, 7, 27], 300],
  ['CAP-X2WIDTHS2', 'D w7 long walk', 'desktop', [1, 20, 7, 27], 1100],
  ['CAP-X2WIDTHS3', 'I w10 long walk', 'desktop', [1, 17, 7, 27], 1200],
  ['CAP-X2WIDTHS3', 'K w4 long walk', 'desktop', [1, 23, 7, 27], 1300],
];
for (const [file, name, view, area, mx, my = 0] of WALKS) {
  const R = JSON.parse(readFileSync(new URL(`../parity/findings/${file}.json`, import.meta.url))).reads[name].walk;
  const part = R.part === 'middle' || Array.isArray(R.part) ? null : R.part, phone = view === 'mobile'; // a point on the block is a move: the step counts from the press (CAP-G4GRAB.json)
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.getElementById('site-frame');
    fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, phoneFollows: false, blocks: [{ id: 'a', type: 'shape', layout: { desktop: { area: ${JSON.stringify(phone ? [1, 2, 7, 8] : area)} }, mobile: { area: ${JSON.stringify(phone ? area : [1, 2, 7, 10])} } }, content: {} }] }] });
    await sleep(250); fe.setBp('${view}'); await sleep(500);
    const d = f.contentDocument, W = f.contentWindow, b = d.querySelector('.fe-block[data-block-id="a"]');
    fe.select('s', 'a'); await sleep(150);
    const el = ${part ? `d.querySelector('.fe-handle[data-dir="${part}"]')` : 'b'};
    const q = el.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2, o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 };
    el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, clientX: cx, clientY: cy, buttons: 1 }));
    const read = () => { const e = d.querySelector('.fe-transform-indicator'); return e ? W.getComputedStyle(e).gridArea : null; };
    const move = (x, y) => d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x, clientY: y, buttons: 1 }));
    move(cx + 14, cy); await sleep(20); move(cx, cy); await sleep(20);
    const walk = async (axis, from, to) => { const seen = []; let last = read(); const step = from < to ? 1 : -1; for (let v = from; v !== to + step; v += step) { move(axis === 'x' ? cx + v : cx, axis === 'y' ? cy + v : cy); await sleep(2); const a = read(); if (a !== last) { seen.push([v, a]); last = a; } } return seen; };
    // Out, back to -mx and home, then the same in y to my, as the oracle walked (oracle-capture walk), and what the target reads where each leg starts.
    const out = {}, at = {}, leg = async (name, axis, from, to) => { at[name] = read(); out[name] = await walk(axis, from, to); };
    await leg('xOut', 'x', 0, ${mx}); await leg('xBack', 'x', ${mx}, ${-mx}); await leg('xHome', 'x', ${-mx}, 0);
    if (${my}) { await leg('yOut', 'y', 0, ${my}); await leg('yBack', 'y', ${my}, ${-my}); await leg('yHome', 'y', ${-my}, 0); }
    out.at = at;
    d.dispatchEvent(new W.PointerEvent('pointercancel', { ...o, buttons: 0 }));
    d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(100); fe.setBp('desktop'); return JSON.stringify(out); })()`);
  // A read listed with no y walk must have none on the oracle either, or its y changes would go unread.
  if (!my && ['yOut', 'yBack', 'yHome'].some((l) => R[l]?.length)) throw new Error(`${file} ${name}: the oracle walked y, give its my`);
  const ORDER = my ? ['xOut', 'xBack', 'xHome', 'yOut', 'yBack', 'yHome'] : ['xOut', 'xBack', 'xHome'];
  const start = area.join(' / '), inWalk = (l) => { const m = l[0] === 'x' ? mx : my; return R[l].filter(([v]) => v <= m && v >= -m); };
  for (const leg of ORDER) {
    // The walk can go further back on the oracle: compare what ours walked. The first step only notes the target appearing.
    const want = inWalk(leg).filter(([, a], k) => !(k === 0 && a === start && leg === 'xOut')), have = got[leg];
    // A leg where the oracle saw no change passes only where ours shows the target, on the area the oracle's last change before it (or the start) left.
    const before = ORDER.slice(0, ORDER.indexOf(leg)).flatMap(inWalk);
    const from = (before.length ? before.at(-1)[1] : start).replace(/ /g, ''), now = String(got.at[leg] ?? '').replace(/ /g, '');
    total++;
    const ok = want.length === have.length && want.every(([v, a], k) => Math.abs(v - have[k][0]) <= 1 && a === have[k][1]) && (want.length > 0 || now === from);
    if (ok) pass++; else console.log(`DIFF ${file} ${name} ${leg}: oracle ${JSON.stringify(want)} ours ${JSON.stringify(have)}${want.length ? '' : ` from ${from}, ours ${now || 'none'}`}`);
    results.push({ kind: `${file} ${name}`, leg, ok });
  }
}
// Where the press is on a handle doesn't matter: the step counts from it (CAP-G4GRAB.json). A group's handles use one block's rule (CAP-G4GROUPRESIZE.json).
// A group on a phone from the left margin goes into the right margin (CAP-G4GROUPMARGIN.json), and from column 2 (CAP-G4GROUPPHONE.json). The same rule at 1280 and 1920 (CAP-G4WIDTHS.json).
const area = (a, b, c, d) => ({ area: [a, b, c, d] });
const FIXTURES = {
  one: { view: 'desktop', blocks: [['a', area(1, 2, 7, 8), area(1, 2, 7, 10)]] },
  group: { view: 'desktop', members: ['a', 'b'], blocks: [['a', area(1, 2, 7, 8), area(1, 2, 7, 10)], ['b', area(6, 14, 12, 20), area(7, 2, 13, 10)]] },
  margin: { view: 'mobile', members: ['a', 'b'], blocks: [['a', area(1, 2, 7, 8), area(1, 1, 7, 4)], ['b', area(1, 2, 7, 8), area(7, 1, 13, 4)]] },
  column2: { view: 'mobile', members: ['a', 'b'], blocks: [['a', area(1, 2, 7, 8), area(1, 2, 7, 5)], ['b', area(1, 14, 7, 20), area(7, 2, 13, 5)]] },
  // A desktop group on the left margin track, and a phone group whose box is on the margin while its held block is in column 2 (CAP-G4LAST.json, CAP-G4LAST2.json).
  gmargin: { view: 'desktop', members: ['a', 'b'], blocks: [['a', area(1, 1, 7, 7), area(1, 2, 7, 10)], ['b', area(6, 14, 12, 20), area(7, 2, 13, 10)]] },
  boxmargin: { view: 'mobile', members: ['a', 'b'], blocks: [['a', area(1, 2, 7, 8), area(1, 2, 7, 5)], ['b', area(1, 2, 7, 8), area(7, 1, 13, 4)]] },
  // The held block 'a' sits inside the box on both sides (CAP-G4HELD.json).
  held: { view: 'desktop', members: ['a', 'b'], blocks: [['a', area(8, 6, 14, 12), area(7, 2, 13, 10)], ['b', area(1, 2, 7, 18), area(1, 2, 7, 10)]] },
};
const GRABS = [
  ['CAP-G4GRAB', 'se middle', 'one', [0, 0], 40, 30], ['CAP-G4GRAB', 'se 6 in', 'one', [-6, -6], 40, 30], ['CAP-G4GRAB', 'se 6 out', 'one', [6, 6], 40, 30], ['CAP-G4GRAB', 'e 6 in', 'one', [-6, 0], 40, 0], ['CAP-G4GRAB', 'e 6 out', 'one', [6, 0], 40, 0],
  ['CAP-G4GROUPRESIZE', 'se', 'group', [0, 0], 120, 90], ['CAP-G4GROUPRESIZE', 'e', 'group', [0, 0], 120, 0], ['CAP-G4GROUPRESIZE', 's', 'group', [0, 0], 0, 90],
  ['CAP-G4GROUPMARGIN', 'from the margin', 'margin', [0, 0], 340, 0], ['CAP-G4GROUPPHONE', 'phone group move', 'column2', [0, 0], 340, 70],
  ['CAP-G4LAST', 'w middle', 'one', [0, 0], 60, 0], ['CAP-G4LAST', 'w 6 in', 'one', [6, 0], 60, 0], ['CAP-G4LAST', 'w 6 out', 'one', [-6, 0], 60, 0],
  ['CAP-G4LAST', 'n middle', 'one', [0, 0], 0, 30], ['CAP-G4LAST', 'n 6 in', 'one', [0, 6], 0, 30], ['CAP-G4LAST', 'n 6 out', 'one', [0, -6], 0, 30],
  ['CAP-G4LAST', 'group w', 'group', [0, 0], 100, 0], ['CAP-G4LAST', 'group n', 'group', [0, 0], 0, 70],
  ['CAP-G4LAST', 'margin group se', 'gmargin', [0, 0], 120, 90], ['CAP-G4LAST', 'margin group e', 'gmargin', [0, 0], 120, 0],
  ['CAP-G4LAST2', 'phone group, box on the margin', 'boxmargin', [0, 0], 260, 0],
  ['CAP-G4HELD', 'held block inside the box', 'held', [0, 0], 100, 0],
  ['CAP-G4WIDTHS', '1280 se', 'one', [0, 0], 80, 70, 1280], ['CAP-G4WIDTHS', '1280 move', 'one', [0, 0], 80, 70, 1280], ['CAP-G4WIDTHS', '1920 se', 'one', [0, 0], 80, 70, 1920], ['CAP-G4WIDTHS', '1920 move', 'one', [0, 0], 80, 70, 1920],
];
for (const [file, name, fx, [gx, gy], mx, my, width = 1600] of GRABS) {
  viewport(S, width, 1000); await pause(300);
  const R = JSON.parse(readFileSync(new URL(`../parity/findings/${file}.json`, import.meta.url))).reads[name].walk;
  const X = FIXTURES[fx], part = R.part === 'middle' ? null : R.part, group = !!X.members;
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.getElementById('site-frame');
    fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 30 }, phoneFollows: false, blocks: ${JSON.stringify(X.blocks.map(([id, desktop, mobile]) => ({ id, type: 'shape', layout: { desktop, mobile }, content: {} })))} }] });
    await sleep(250); fe.setBp('${X.view}'); await sleep(500);
    const d = f.contentDocument, W = f.contentWindow, o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 }, block = (id) => d.querySelector('.fe-block[data-block-id="' + id + '"]');
    fe.select('s', 'a'); await sleep(100);
    if (${group}) { const r = block('b').getBoundingClientRect(), c = { ...o, shiftKey: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; block('b').dispatchEvent(new W.PointerEvent('pointerdown', { ...c, buttons: 1 })); d.dispatchEvent(new W.PointerEvent('pointerup', { ...c, buttons: 0 })); await sleep(100); }
    const el = ${part ? `d.querySelector('${group ? '.fe-indicator.is-group ' : ''}.fe-handle[data-dir="${part}"]')` : `block('a')`};
    const q = el.getBoundingClientRect(), cx = q.left + q.width / 2 + ${gx}, cy = q.top + q.height / 2 + ${gy};
    el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, clientX: cx, clientY: cy, buttons: 1 }));
    const read = () => { const e = d.querySelector('.fe-transform-indicator'); return e ? W.getComputedStyle(e).gridArea.replace(/ /g, '') : null; };
    const move = (x, y) => d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x, clientY: y, buttons: 1 }));
    move(cx + 14, cy); await sleep(20); move(cx, cy); await sleep(20);
    const walk = async (axis, from, to) => { const seen = []; let last = read(); const step = from < to ? 1 : -1; for (let v = from; v !== to + step; v += step) { move(axis === 'x' ? cx + v : cx, axis === 'y' ? cy + v : cy); await sleep(2); const a = read(); if (a !== last) { seen.push([v, a]); last = a; } } return seen; };
    // Every leg is walked as the oracle walked it (oracle-capture: out, back to -mx, home), and what the target reads where it starts is kept.
    const out = {}, at = {}, leg = async (name, axis, from, to) => { at[name] = read(); out[name] = await walk(axis, from, to); };
    if (${mx}) { await leg('xOut', 'x', 0, ${mx}); await leg('xBack', 'x', ${mx}, ${-mx}); await leg('xHome', 'x', ${-mx}, 0); }
    if (${my}) { await leg('yOut', 'y', 0, ${my}); await leg('yBack', 'y', ${my}, ${-my}); await leg('yHome', 'y', ${-my}, 0); }
    d.dispatchEvent(new W.PointerEvent('pointercancel', { ...o, buttons: 0 }));
    d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(100); fe.select(null); fe.setBp('desktop'); return JSON.stringify({ out, at }); })()`);
  const clean = (a) => String(a ?? '').replace(/ /g, '');
  const ORDER = ['xOut', 'xBack', 'xHome', 'yOut', 'yBack', 'yHome'];
  for (const leg of Object.keys(got.out)) {
    // The first step of a walk only notes the target appearing.
    const want = (R[leg] || []).map(([v, a]) => [v, clean(a)]).filter(([v], k) => !(k === 0 && v === 1) && Math.abs(v) <= (leg[0] === 'x' ? mx : my)), have = got.out[leg];
    // A leg where the oracle saw no change passes only where ours shows the target, on the area the oracle's last change left.
    const before = ORDER.slice(0, ORDER.indexOf(leg)).map((l) => R[l] || []).filter((s) => s.length).at(-1), from = before && clean(before.at(-1)[1]);
    total++;
    const ok = want.length === have.length && want.every(([v, a], k) => Math.abs(v - have[k][0]) <= 1 && a === have[k][1]) && (want.length > 0 || !from || clean(got.at[leg]) === from);
    if (ok && !want.length && !from) console.log(`NOTE ${file} ${name} ${leg}: no change wanted and no oracle area before it to hold ours to`);
    if (ok) pass++; else console.log(`DIFF ${file} ${name} ${leg}: oracle ${JSON.stringify(want)} ours ${JSON.stringify(have)}${want.length ? '' : ` from ${from}, ours ${clean(got.at[leg]) || 'none'}`}`);
    results.push({ kind: `${file} ${name}`, leg, ok });
  }
}
// Ours, not read on the oracle (drag-copy.js): a real mouse drag with Alt held moves a copy of a Text 4 columns right and leaves
// the Text where it was; one undo takes the copy away.
viewport(S, 1600, 1000); await pause(300);
{ const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, phoneFollows: false, blocks: [{ id: 't', type: 'text', html: '<p>x</p>', layout: { desktop: { area: [2, 3, 5, 9], z: 1 }, mobile: { area: [1, 2, 4, 10], z: 1 } } }] }] });
    await sleep(400); fe.select(null); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="t"]').getBoundingClientRect(), m = fe.measure('s');
    return JSON.stringify({ x: o.left + q.left + q.width / 2, y: o.top + q.top + q.height - 4, col: m.colStart[2] - m.colStart[1], count: fe.model.sections[0].blocks.length }); })()`);
  drag(S, [spot.x, spot.y], [spot.x + 4 * spot.col, spot.y], { mods: ['Alt'] }); await pause(400);
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const bs = fe.model.sections[0].blocks, orig = bs.find((b) => b.id === 't'), copy = bs.find((b) => b.id !== 't');
    const out = { count: bs.length, orig: orig.layout.desktop.area.join('/'), copy: copy?.layout.desktop.area.join('/') ?? null };
    fe.undo(); await sleep(200); out.undone = fe.model.sections[0].blocks.length; return JSON.stringify(out); })()`);
  const diffs = [got.count !== spot.count + 1 && `blocks ${got.count}, want ${spot.count + 1}`, got.orig !== '2/3/5/9' && `original moved to ${got.orig}`, got.copy?.split('/')[1] !== '7' && `copy at ${got.copy}, want column 7`, got.undone !== spot.count && `one undo leaves ${got.undone} blocks`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF Alt-drag copy: ${diffs.join('; ')}`);
  results.push({ kind: 'Alt-drag copy', leg: 'drop', ok: !diffs.length });
}
// Ours, not read on the oracle (resize-mirror.js): a real mouse pull of a Shape's east handle 2 columns right with Alt held
// widens it 2 columns on each side, 3/10/6/16 to 3/8/6/18; without Alt only the east edge moves. One undo puts it back.
for (const alt of [true, false]) {
  const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, phoneFollows: false, blocks: [{ id: 'a', type: 'shape', layout: { desktop: { area: [3, 10, 6, 16], z: 1 }, mobile: { area: [1, 2, 5, 10], z: 1 } }, content: {} }] }] });
    await sleep(400); fe.select('s', 'a'); await sleep(150); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), m = fe.measure('s');
    const h = f.contentDocument.querySelector('.fe-handle[data-dir="e"]').getBoundingClientRect();
    return JSON.stringify({ x: o.left + h.left + h.width / 2, y: o.top + h.top + h.height / 2, col: m.colStart[2] - m.colStart[1] }); })()`);
  drag(S, [spot.x, spot.y], [spot.x + 2 * spot.col, spot.y], alt ? { mods: ['Alt'] } : {}); await pause(400);
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const at = () => fe.model.sections[0].blocks[0].layout.desktop.area.join('/');
    const out = { area: at() }; fe.undo(); await sleep(200); out.undone = at(); return JSON.stringify(out); })()`);
  const want = alt ? '3/8/6/18' : '3/10/6/18';
  const diffs = [got.area !== want && `area ${got.area}, want ${want}`, got.undone !== '3/10/6/16' && `one undo gives ${got.undone}, want 3/10/6/16`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF ${alt ? 'Alt' : 'plain'} east pull: ${diffs.join('; ')}`);
  results.push({ kind: alt ? 'Alt side pull resizes about the centre' : 'plain side pull moves one edge', leg: 'drop', ok: !diffs.length });
}
// Ours, not read on the oracle (resize-ratio.js): a real mouse pull of a Shape's south-east handle 8 columns right with Shift
// held ends on line 19 with more than 4 rows and keeps its drawn width over height within 10%; without Shift it keeps 4 rows.
for (const shift of [true, false]) {
  const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 20, mobile: 20 }, phoneFollows: false, blocks: [{ id: 'a', type: 'shape', layout: { desktop: { area: [3, 3, 7, 11], z: 1 }, mobile: { area: [1, 2, 5, 10], z: 1 } }, content: {} }] }] });
    await sleep(400); fe.select('s', 'a'); await sleep(150); const f = document.getElementById('site-frame'), d = f.contentDocument, o = f.getBoundingClientRect(), m = fe.measure('s');
    const h = d.querySelector('.fe-handle[data-dir="se"]').getBoundingClientRect(), q = d.querySelector('.fe-block[data-block-id="a"]').getBoundingClientRect();
    return JSON.stringify({ x: o.left + h.left + h.width / 2, y: o.top + h.top + h.height / 2, col: m.colStart[2] - m.colStart[1], ratio: q.width / q.height }); })()`);
  drag(S, [spot.x, spot.y], [spot.x + 8 * spot.col, spot.y], shift ? { mods: ['Shift'] } : {}); await pause(400);
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); await sleep(100);
    const q = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="a"]').getBoundingClientRect();
    return JSON.stringify({ area: fe.model.sections[0].blocks[0].layout.desktop.area.join('/'), ratio: q.width / q.height }); })()`);
  const [r0, , r1, c1] = String(got.area).split('/').map(Number), off = Math.abs(got.ratio / spot.ratio - 1);
  const diffs = shift
    ? [c1 !== 19 && `ends on line ${c1}, want 19`, r1 - r0 <= 4 && `${r1 - r0} rows, want more than 4`, off > 0.1 && `width over height ${got.ratio.toFixed(2)}, was ${spot.ratio.toFixed(2)}`].filter(Boolean)
    : [got.area !== '3/3/7/19' && `area ${got.area}, want 3/3/7/19`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF ${shift ? 'Shift' : 'plain'} corner pull: ${diffs.join('; ')}`);
  results.push({ kind: shift ? 'Shift corner pull keeps the shape' : 'plain corner pull keeps the rows', leg: 'drop', ok: !diffs.length });
}
// Ours, not read on the oracle (group-ratio.js): a real mouse pull of a two-Shape group's south-east handle with Shift held,
// box 2/2/4/12 (10 by 2) pulled 10 columns right, ends on line 22 with its rows doubled, 2/2/6/22 within one row; with Alt
// held, box 2/8/4/18 pulled 5 columns right grows 5 on each side to 2/3/4/23. One undo puts each pull back.
for (const [key, a, b, cols, want] of [['Shift', [2, 2, 4, 6], [2, 8, 4, 12], 10, [2, 2, 6, 22]], ['Alt', [2, 8, 4, 12], [2, 14, 4, 18], 5, [2, 3, 4, 23]]]) {
  const shape = (id, area) => ({ id, type: 'shape', layout: { desktop: { area, z: 1 }, mobile: { area: [1, 2, 3, 10], z: 1 } }, content: {} });
  const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 20, mobile: 20 }, phoneFollows: false, blocks: ${JSON.stringify([shape('a', a), shape('b', b)])} }] });
    await sleep(400); fe.select('s', 'a'); await sleep(150); const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, o = f.getBoundingClientRect(), m = fe.measure('s');
    const p = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 }, r = d.querySelector('.fe-block[data-block-id="b"]').getBoundingClientRect(), c = { ...p, shiftKey: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    d.querySelector('.fe-block[data-block-id="b"]').dispatchEvent(new W.PointerEvent('pointerdown', { ...c, buttons: 1 })); d.dispatchEvent(new W.PointerEvent('pointerup', { ...c, buttons: 0 })); await sleep(150);
    const h = d.querySelector('.fe-indicator.is-group .fe-handle[data-dir="se"]')?.getBoundingClientRect();
    return JSON.stringify(h ? { x: o.left + h.left + h.width / 2, y: o.top + h.top + h.height / 2, col: m.colStart[2] - m.colStart[1] } : { none: true }); })()`);
  if (!spot.none) { drag(S, [spot.x, spot.y], [spot.x + cols * spot.col, spot.y], { mods: [key] }); await pause(400); }
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const box = () => { const as = fe.model.sections[0].blocks.map((x) => x.layout.desktop.area);
      return [Math.min(...as.map((q) => q[0])), Math.min(...as.map((q) => q[1])), Math.max(...as.map((q) => q[2])), Math.max(...as.map((q) => q[3]))]; };
    const at = () => fe.model.sections[0].blocks.map((x) => x.layout.desktop.area.join('/')).join(' ');
    const out = { box: box() }; fe.undo(); await sleep(200); out.undone = at(); return JSON.stringify(out); })()`);
  const [r0, c0, r1, c1] = got.box || [], was = `${a.join('/')} ${b.join('/')}`;
  const diffs = [spot.none && 'no group handle', (r0 !== want[0] || c0 !== want[1] || c1 !== want[3]) && `box ${got.box?.join('/')}, want ${want.join('/')}`, Math.abs(r1 - want[2]) > (key === 'Shift' ? 1 : 0) && `box ends on row ${r1}, want ${want[2]}`, got.undone !== was && `one undo gives ${got.undone}, want ${was}`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF ${key} group corner pull: ${diffs.join('; ')}`);
  results.push({ kind: key === 'Shift' ? 'Shift group corner pull keeps the shape' : 'Alt group corner pull sizes about the centre', leg: 'drop', ok: !diffs.length });
}
// Ours, not read on the oracle (drag-across.js): a real mouse drag of a Text from its middle to the point that puts its top
// left on section b's cell at row 3, line 11, let go there, moves it into b on 3/11/6/17; one undo puts it back in a.
{ const blank = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, phoneFollows: false, blocks });
  const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: ${JSON.stringify([blank('a', [{ id: 't', type: 'text', html: '<p>x</p>', layout: { desktop: { area: [2, 3, 5, 9], z: 1 }, mobile: { area: [1, 2, 4, 10], z: 1 } } }]), blank('b', [])])} });
    await sleep(400); fe.select(null); window.__errs = []; const fr0 = document.getElementById('site-frame').contentWindow; for (const w of [window, fr0]) { w.addEventListener('error', (e) => window.__errs.push(String(e.message) + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); w.addEventListener('unhandledrejection', (e) => window.__errs.push('rej ' + String(e.reason?.stack || e.reason).slice(0, 300))); } const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
    W.scrollTo({ top: W.scrollY + d.querySelector('section[data-section-id="a"]').getBoundingClientRect().top, behavior: 'instant' }); await sleep(200);
    const o = f.getBoundingClientRect(), q = d.querySelector('.fe-block[data-block-id="t"]').getBoundingClientRect(), m = fe.measure('b');
    // Row 3's top: the grid's top and two rows with their gaps. 3px in, so the corner sits inside the cell.
    const top = m.r.top + m.rows[0] + m.rows[1] + 2 * m.rg + 3, left = m.colStart[10] + 3;
    return JSON.stringify({ x: o.left + q.left + q.width / 2, y: o.top + q.top + q.height / 2, tx: o.left + left + q.width / 2, ty: o.top + top + q.height / 2, room: top + q.height / 2 < W.innerHeight - 70 }); })()`);
  if (spot.room) { drag(S, [spot.x, spot.y], [spot.tx, spot.ty]); await pause(400); }
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const [a, b] = fe.model.sections, at = (s) => s.blocks.find((x) => x.id === 't')?.layout.desktop.area.join('/') ?? null;
    const out = { a: a.blocks.length, b: at(b), aAt: at(a), errs: window.__errs, depth: fe.undoDepth, ids: fe.model.sections.map((x) => x.id), sel: fe.sel }; fe.undo(); await sleep(200); const [a2, b2] = fe.model.sections; out.back = at(a2); out.bAfter = b2.blocks.length; return JSON.stringify(out); })()`);
  console.log('DIAG drag', JSON.stringify({ spot, got }));
  const diffs = [!spot.room && 'the cell in b is out of reach in the window', got.a !== 0 && `a holds ${got.a} blocks, want 0`, got.b !== '3/11/6/17' && `t in b on ${got.b}, want 3/11/6/17`, got.back !== '2/3/5/9' && `one undo puts t in a on ${got.back}, want 2/3/5/9`, got.bAfter !== 0 && `b holds ${got.bAfter} blocks after the undo`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF drag to another section: ${diffs.join('; ')}`);
  results.push({ kind: 'drag to another section', leg: 'drop', ok: !diffs.length });
}
// Ours, not read on the oracle (drag-across.js keyAreas): Alt+Shift+PageDown on a selected Text moves it into the section
// below at its columns from row 1, still selected; on the last section it does nothing; one undo puts it back.
{ const blank = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, phoneFollows: false, blocks });
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: ${JSON.stringify([blank('a', [{ id: 't', type: 'text', html: '<p>x</p>', layout: { desktop: { area: [2, 3, 5, 9], z: 1 }, mobile: { area: [1, 2, 4, 10], z: 1 } } }]), blank('b', [])])} });
    await sleep(400); fe.select('a', 't'); await sleep(150); window.__errs = []; const fr0 = document.getElementById('site-frame').contentWindow; for (const w of [window, fr0]) { w.addEventListener('error', (e) => window.__errs.push(String(e.message) + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); w.addEventListener('unhandledrejection', (e) => window.__errs.push('rej ' + String(e.reason?.stack || e.reason).slice(0, 300))); } const d0 = fe.undoDepth;
    const key = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', code: 'PageDown', altKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    const at = (s) => s.blocks.find((x) => x.id === 't')?.layout.desktop.area.join('/') ?? null;
    key(); await sleep(300); const [a, b] = fe.model.sections;
    const out = { a: a.blocks.length, b: at(b), sel: fe.sel ? fe.sel.sid + '/' + fe.sel.bid : null, d0, d1: fe.undoDepth, errs: [...window.__errs], ids: fe.model.sections.map((x) => x.id) };
    const once = JSON.stringify(fe.model); key(); await sleep(300); out.still = JSON.stringify(fe.model) === once;
    fe.undo(); await sleep(200); const [a2, b2] = fe.model.sections; out.back = at(a2); out.bAfter = b2.blocks.length; return JSON.stringify(out); })()`);
  console.log('DIAG key', JSON.stringify(got));
  const diffs = [got.a !== 0 && `a holds ${got.a} blocks, want 0`, got.b !== '1/3/4/9' && `t in b on ${got.b}, want 1/3/4/9`, got.sel !== 'b/t' && `selected ${got.sel}, want b/t`, !got.still && 'a second Alt+Shift+PageDown on the last section changed the page', got.back !== '2/3/5/9' && `one undo puts t in a on ${got.back}, want 2/3/5/9`, got.bAfter !== 0 && `b holds ${got.bAfter} blocks after the undo`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF Alt+Shift+PageDown to another section: ${diffs.join('; ')}`);
  results.push({ kind: 'key to another section', leg: 'drop', ok: !diffs.length });
}
// Ours, not read on the oracle (gesture-badge.js): a real mouse drag 4 columns right, still held, shows one size badge
// reading the target's columns by rows and where it lands; the let-go leaves none.
{ const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, phoneFollows: false, blocks: [{ id: 't', type: 'text', html: '<p>x</p>', layout: { desktop: { area: [2, 3, 5, 9], z: 1 }, mobile: { area: [1, 2, 4, 10], z: 1 } } }] }] });
    await sleep(400); fe.select(null); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="t"]').getBoundingClientRect(), m = fe.measure('s');
    return JSON.stringify({ x: o.left + q.left + q.width / 2, y: o.top + q.top + q.height - 4, col: m.colStart[2] - m.colStart[1] }); })()`);
  const path = Array.from({ length: 13 }, (_, k) => [spot.x + 4 * spot.col * k / 12, spot.y]);
  moves(S, path, { gapMs: 25, held: true, keep: true }); await pause(300);
  const badges = `[...document.getElementById('site-frame').contentDocument.querySelectorAll('.fe-size-badge')].map((e) => e.textContent)`;
  const held = evalJs(S, `JSON.stringify(${badges})`);
  mouse(S, 'up', ...path.at(-1)); await pause(400);
  const after = evalJs(S, `JSON.stringify(${badges})`);
  const diffs = [held.length !== 1 && `${held.length} badges while held, want 1`, held.length === 1 && !(held[0].includes('6 × 3') && held[0].includes('col 6, row 2')) && `badge reads '${held[0]}', want '6 × 3' and 'col 6, row 2'`, after.length && `${after.length} badges left after the let-go`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF size badge: ${diffs.join('; ')}`);
  results.push({ kind: 'size badge while held', leg: 'held and let go', ok: !diffs.length });
}
// Ours, not read on the oracle (gesture-badge.js flashSizeBadge): a real ArrowRight on the selected Text on 2/3/5/9 shows one
// size badge reading '6 × 3' and 'col 3, row 2' on its ring and fills the polite live region (with the pixels); 1.5 s later no badge is left.
{ evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, phoneFollows: false, blocks: [{ id: 't', type: 'text', html: '<p>x</p>', layout: { desktop: { area: [2, 3, 5, 9], z: 1 }, mobile: { area: [1, 2, 4, 10], z: 1 } } }] }] });
    await sleep(400); fe.select('s', 't'); await sleep(150); document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="t"]').focus(); return 'true'; })()`);
  const read = `JSON.stringify({ badges: [...document.getElementById('site-frame').contentDocument.querySelectorAll('.fe-size-badge')].map((e) => e.textContent), say: document.querySelector('.fe-key-say')?.textContent ?? null })`;
  const t0 = Date.now(); browser(S, 'press', 'ArrowRight');
  const now = evalJs(S, read), ms = Date.now() - t0;
  await pause(1500);
  const later = evalJs(S, read);
  const diffs = [ms > 1100 && `read ${ms} ms after the key, too late to see the badge`, now.badges.length !== 1 && `${now.badges.length} badges after the key, want 1`, now.badges.length === 1 && !(now.badges[0].includes('6 × 3') && now.badges[0].includes('col 3, row 2')) && `badge reads '${now.badges[0]}', want '6 × 3' and 'col 3, row 2'`, !/^Column 3, row 2, 6 columns by 3 rows, \d+ by \d+ pixels$/.test(now.say ?? '') && `live region says '${now.say}'`, later.badges.length && `${later.badges.length} badges left after 1.5 s`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF key size badge: ${diffs.join('; ')}`);
  results.push({ kind: 'size badge after an arrow key', leg: 'key and after', ok: !diffs.length });
}
// Ours, not read on the oracle (drag-axis.js): a real mouse drag 5 columns right and 2 rows down with Shift pressed after the
// first 20px keeps the block's start row and moves its start column; the same drag without Shift changes both.
for (const shift of [true, false]) {
  const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, phoneFollows: false, blocks: [{ id: 't', type: 'text', html: '<p>x</p>', layout: { desktop: { area: [2, 3, 5, 9], z: 1 }, mobile: { area: [1, 2, 4, 10], z: 1 } } }] }] });
    await sleep(400); fe.select(null); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="t"]').getBoundingClientRect(), m = fe.measure('s');
    return JSON.stringify({ x: o.left + q.left + q.width / 2, y: o.top + q.top + q.height - 4, col: m.colStart[2] - m.colStart[1], row: m.pitch }); })()`);
  // 12 steps of about 23px sideways: the first arms the drag, Shift comes with the second, past 20px.
  drag(S, [spot.x, spot.y], [spot.x + 5 * spot.col, spot.y + 2 * spot.row], shift ? { lateMods: ['Shift'], lateFrom: 2 } : {}); await pause(400);
  const area = evalJs(S, `fe.model.sections[0].blocks.find((b) => b.id === 't').layout.desktop.area.join('/')`);
  const [r0, c0] = String(area).split('/').map(Number);
  const diffs = [c0 === 3 && 'start column did not move', shift ? r0 !== 2 && `start row ${r0}, want 2 kept` : r0 === 2 && 'start row did not move without Shift'].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF ${shift ? 'Shift' : 'plain'} drag: ${area}: ${diffs.join('; ')}`);
  results.push({ kind: shift ? 'Shift drag keeps the row' : 'plain drag moves both', leg: 'drop', ok: !diffs.length });
}
// Ours, not read on the oracle (drag-free.js): a real mouse drag of a 5 wide Shape on 2/2/4/7 that leaves its middle 0.3
// of a column right of line 14 is pulled onto the center, one column wider (2/11/4/17). With Meta held from the press, or
// pressed only after the drag started, there is no yellow line at the end and it lands in the cells under it (2/12/4/17).
for (const mode of ['plain', 'held', 'late']) {
  const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, phoneFollows: false, blocks: [{ id: 'a', type: 'shape', layout: { desktop: { area: [2, 2, 4, 7], z: 1 }, mobile: { area: [1, 2, 4, 10], z: 1 } }, content: {} }] }] });
    await sleep(400); fe.select(null); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), d = f.contentDocument;
    const q = d.querySelector('.fe-block[data-block-id="a"]').getBoundingClientRect(), m = fe.measure('s'), col = m.colStart[2] - m.colStart[1];
    const c = d.querySelector('section[data-section-id="s"] .fluid-engine').getBoundingClientRect();
    return JSON.stringify({ x: o.left + q.left + q.width / 2, y: o.top + q.top + q.height / 2, dx: (c.left + c.right) / 2 + 0.3 * col - (q.left + q.width / 2) }); })()`);
  const to = [spot.x + spot.dx, spot.y], mods = (k) => (mode === 'held' || (mode === 'late' && k >= 3) ? ['Meta'] : []);
  mouse(S, 'down', spot.x, spot.y, { mods: mods(0) }); await pause(150);
  const dg0 = evalJs(S, `JSON.stringify({ g: fe.gesture ? { type: fe.gesture.type, armed: fe.gesture.armed } : null, sel: fe.sel, menu: !document.getElementById('context-menu').hidden })`);
  for (let k = 1; k <= 8; k++) { mouse(S, 'move', spot.x + spot.dx * k / 8, spot.y, { buttons: 1, mods: mods(k) }); await pause(30); }
  await pause(150);
  const dg1 = evalJs(S, `JSON.stringify({ g: fe.gesture ? { type: fe.gesture.type, target: fe.gesture.target } : null, sel: fe.sel, selIds: fe.selIds, lifted: document.getElementById('site-frame').contentDocument.documentElement.dataset.lifted || null, menu: !document.getElementById('context-menu').hidden })`);
  const yellow = evalJs(S, `!!document.getElementById('site-frame').contentDocument.querySelector('.fe-center-line.is-centered')`);
  mouse(S, 'up', ...to, { mods: mods(8) }); await pause(400);
  const area = evalJs(S, `fe.model.sections[0].blocks.find((b) => b.id === 'a').layout.desktop.area.join('/')`);
  const want = mode === 'plain' ? '2/11/4/17' : '2/12/4/17';
  console.log('DIAG center', mode, JSON.stringify({ spot, dg0, dg1, area, yellow }));
  const diffs = [String(area) !== want && `landed on ${area}, want ${want}`, (mode === 'plain') !== (yellow === true) && `yellow line ${yellow ? 'drawn' : 'not drawn'}`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF ${mode} center drag: ${diffs.join('; ')}`);
  results.push({ kind: `center snap, Meta ${mode === 'plain' ? 'not held' : mode === 'held' ? 'held from the press' : 'pressed late'}`, leg: 'drop', ok: !diffs.length });
}
// Ours, not read on the oracle (drag-spacing.js): Shapes a on 2/2/4/6 and c on 2/14/4/18; a real mouse drag of b from 6/2/8/6
// to 2/8/4/12, still held, marks two equal gaps reading '2 col' (a to b, b to c); one column further right, none; the let-go
// leaves none, and b on 2/9/4/13.
{ const shape = (id, area) => ({ id, type: 'shape', layout: { desktop: { area, z: 1 }, mobile: { area: [1, 2, 3, 10], z: 1 } }, content: {} });
  const spot = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, phoneFollows: false, blocks: ${JSON.stringify([shape('a', [2, 2, 4, 6]), shape('c', [2, 14, 4, 18]), shape('b', [6, 2, 8, 6])])} }] });
    await sleep(400); fe.select(null); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="b"]').getBoundingClientRect(), m = fe.measure('s');
    return JSON.stringify({ x: o.left + q.left + q.width / 2, y: o.top + q.top + q.height / 2, col: m.colStart[2] - m.colStart[1], row: m.pitch }); })()`);
  const path = Array.from({ length: 13 }, (_, k) => [spot.x + 6 * spot.col * k / 12, spot.y - 4 * spot.row * k / 12]);
  moves(S, path, { gapMs: 25, held: true, keep: true }); await pause(300);
  const read = `JSON.stringify({ marks: [...document.getElementById('site-frame').contentDocument.querySelectorAll('.fe-spacing-mark')].map((e) => e.textContent), at: document.getElementById('site-frame').contentDocument.querySelector('.fe-transform-indicator')?.style.gridArea.replace(/ /g, '') ?? null })`;
  const held = evalJs(S, read);
  const next = [path.at(-1)[0] + spot.col, path.at(-1)[1]];
  mouse(S, 'move', ...next, { buttons: 1 }); await pause(300);
  const moved = evalJs(S, read);
  mouse(S, 'up', ...next); await pause(400);
  const after = evalJs(S, read), area = evalJs(S, `fe.model.sections[0].blocks.find((b) => b.id === 'b').layout.desktop.area.join('/')`);
  const diffs = [held.at !== '2/8/4/12' && `held on ${held.at}, want 2/8/4/12`, (held.marks.length !== 2 || held.marks.some((t) => t !== '2 col')) && `marks while held ${JSON.stringify(held.marks)}, want two '2 col'`,
    moved.marks.length && `marks one column further ${JSON.stringify(moved.marks)} on ${moved.at}, want none`, after.marks.length && `${after.marks.length} marks left after the let-go`, String(area) !== '2/9/4/13' && `b on ${area}, want 2/9/4/13`].filter(Boolean);
  total++; if (!diffs.length) pass++; else console.log(`DIFF equal gaps: ${diffs.join('; ')}`);
  results.push({ kind: 'equal gaps marked while held', leg: 'held, moved and let go', ok: !diffs.length });
}
viewport(S, 1600, 1000);
console.log(`Snap points: ${pass} of ${total} walks match`);
writeFileSync(new URL('../parity/snap-check.json', import.meta.url), JSON.stringify({ check: 'where a held drag or resize takes the next line', tolerance: 1, pass, total, results }, null, 2) + '\n');
process.exit(total && pass === total ? 0 : 1);
