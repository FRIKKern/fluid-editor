// scrolling-check's rows for a Wave Intensity drag's undo steps (CAP-T12WAVEDRAG.json, R3; R2 read alike). A Scrolling block
// with a Text block under it, made on the desktop as the oracle's (N: the Scrolling block alone, on the desktop); in the
// phone view 90 pressed, then a real drag whose values come a set time apart, let go on the last one; then Escape and Cmd+Z
// step by step. Values 300 or 700 ms apart are one step (P, G), 1100 or 1500 ms apart one step each (H, S, C), also with the
// pointer moving between them (J); a drag out and back let go on its start takes a step too (B, C, D, N), though no change
// fires. D, on the desktop: the Text block under it follows the foot down and stays as it falls. C and B, in the phone
// view: each value takes the fall rule as it goes (h and i below); Cmd+Z back to C's step at 150 on the way back gives
// 1/2/7/10, as a Cmd+Z that raises the wave refits (CAP-T12BELOW g). Each row
// checks the blocks' areas in both views, the Scrolling block's line and the section's rows in the view shown, and Undo and
// Redo (a blank section added after the build leaves one step under the plan's, as the oracle's block adds do). The drag's
// moves go through one DevTools session, so the time between two values is the gap asked for, not a process start.
// X is C by touch, ended by a pointercancel (touchCancel; no change fires): not read on the oracle, it is held to C's reads,
// as a drag ended by a pointerup. Y is S the same way, let go away from its start, held to S's reads.
// s, t and u (CAP-T12DRAGAGAIN.json), on the desktop: out to 180, back to 90 and out again; the growth takes down only a
// block the new foot reaches, so u's Text block, left two rows under the foot by the way back, stays as it grows again.
// E and F (CAP-T12DRAGEND.json), in the phone view: Escape while B's drag is still held ends it as its let go does (one step,
// the fall's rows kept); a slow drag out to 180 and back to 120, let go there, then Cmd+Z one value a step.
// K, on the desktop: D's drag let go on its start (no change fires), then one ArrowRight with no press: the range kept the
// focus, so the key steps the value and the blocks stay. T is K by touch, ended by a pointercancel (not read; K's reads).
// h and i (CAP-T12HELD.json H and I), in the phone view: B's drag and F's slow one with a row while held after each move (read
// in the drag's own DevTools session), as the oracle's: each value takes the press rules' rows as it goes, the fall's too.
// E's row held before the Escape is the same rule.
// Q and R, in the phone view: P with a second pointer pressed and lifted (Q) or cancelled (R) mid-drag; only the holding
// pointer lets the drag go (not read; P's reads). V and A: that pointer down first; V lifts it mid-drag (P's reads), A after
// the go (B's reads).
// zd and zp (CAP-T12HELD.json U and V), on the desktop and in the phone view: 90 pressed, a drag 90>120>150 held, a real Cmd+Z while it is
// held: it takes back the drag so far, not the press (the value back at 90, Undo and Redo on); the let go takes no step. The
// range keeps the focus through the Cmd+Z and the let go (matched since #818; these rows hold it).
// W (CAP-T12HELD.json), on the desktop: two Text blocks stacked below, a drag from 0 out to 180 with a row held after each
// move: before the foot has fallen, each growth takes both down, as a press does (s, t and u: after it, only those reached).
// qp, qt, bk, bo, bl and bn (CAP-T12DRAGMID.json QP, QT, BK, BO, BL and BN): a change the range fires while the drag is still held takes no
// step and leaves the drag going. qp and qt, in the phone view: P's drag with a real touch tap on the Wave Intensity label
// (qp) or on the stage beside the frame (qt) before the last move. bk and bo, on the desktop: D's drag (bk) or 90 out to 180
// (bo) with the range blurred halfway into the wait before the last move; the let go leaves the focus off the range. Then
// one real ArrowRight, the focus on the page and the panel open: it changes nothing (value, rows, block areas, Undo and
// Redo; its row read right after it). Rows held through the drag hold the value and the focus too. bl and bn: bk's and
// bo's drags blurred after the last move, so the let go fires no change and takes its own step; the focus stays off the
// range there too.
// Es, Fs and Gs (CAP-T12SHORT.json), on the desktop: two Scrolling blocks, a drag out to 120 and back; each live step sets the
// phone stack from the desktop before it.
// Cs (CAP-T12SHORT.json C), on the desktop: the first of them made taller by hand; a growth keeps its rows while its line fits.
// Wt, Wl and Wd (CAP-T12DRAGFALL.json), on the desktop: a drag's fall takes up the blocks at or under the old foot and leaves
// those above it; the growth out again takes every block below down; a touch tap by a second pointer changes nothing.
import { readFileSync } from 'node:fs';

const OD = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12WAVEDRAG.json', import.meta.url))).runs.R3.reads;
const OA = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12DRAGAGAIN.json', import.meta.url))).runs.R2.reads;
const OE = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12DRAGEND.json', import.meta.url))).runs.R2.reads;
const HELD = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12HELD.json', import.meta.url))).runs.R2, OH = HELD.reads;
const SHORT = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12SHORT.json', import.meta.url))).runs.R2;
const FALL = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12DRAGFALL.json', import.meta.url))).runs.R2;
const MIDS = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12DRAGMID.json', import.meta.url))).runs;
const OBO = [90, 120, 150, 180, 150, 120, 90, 120, 150, 180];
const WB = [0, 30, 60, 90, 120, 150, 180, ...OBO.slice(4)];
const PLANS = {
  P: { phone: true, vals: [90, 120, 150, 180], gap: 300, name: 'out 300', z: 2 },
  G: { phone: true, vals: [90, 120, 150, 180], gap: 700, name: 'out 700', z: 2 },
  H: { phone: true, vals: [90, 120, 150, 180], gap: 1100, name: 'out 1100', z: 2 },
  S: { phone: true, vals: [90, 120, 150, 180], gap: 1500, name: 'out 1500', z: 4 },
  B: { phone: true, vals: [90, 120, 150, 180, 150, 120, 90], gap: 300, name: 'back 300', z: 2 },
  J: { phone: true, vals: [90, 120, 150, 180], gap: 1500, name: 'jiggle 1500', z: 4, jiggle: 300 },
  N: { phone: false, vals: [90, 120, 150, 180, 150, 120, 90], gap: 300, name: 'back 300', z: 1, alone: true },
  D: { phone: false, vals: [90, 120, 150, 180, 150, 120, 90], gap: 300, name: 'back 300', z: 2 },
  C: { phone: true, vals: [90, 120, 150, 180, 150, 120, 90], gap: 1500, name: 'back 1500', z: 7 },
  X: { phone: true, vals: [90, 120, 150, 180, 150, 120, 90], gap: 1500, name: 'back 1500', z: 7, od: 'C', cancel: true },
  Y: { phone: true, vals: [90, 120, 150, 180], gap: 1500, name: 'out 1500', z: 4, od: 'S', cancel: true },
  // CAP-T12DRAGAGAIN.json (R2; R1 read alike): on the desktop out to 180, back to 90 and out again to 180 (s) or 150 (t);
  // u as s with the Text block a row lower first (pre: the arrow keys that put it there, as the oracle's read names them).
  s: { phone: false, vals: OBO, gap: 300, name: 'out back out', z: 2, again: true },
  t: { phone: false, vals: OBO.slice(0, -1), gap: 300, name: 'out back part', z: 2, again: true },
  u: { phone: false, vals: OBO, gap: 300, name: 'out back out', z: 2, again: true, pre: 'arr ArrowDown ArrowDown ArrowDown>' },
  // CAP-T12DRAGEND.json (R2; R1 read alike), in the phone view: E as B with a real Escape while the pointer is still held, a
  // row after the Escape, then the let go; F 90 out to 180 and back to 120 at 1500 ms, let go on 120.
  E: { phone: true, vals: OBO.slice(0, 7), gap: 300, name: 'esc 90>180>90', z: 2, end: true, escape: true },
  F: { phone: true, vals: OBO.slice(0, 6), gap: 1500, name: '90>180>120', z: 6, end: true },
  // K, on the desktop: as D, then one real ArrowRight with no press first. The range kept the focus through the let go (no
  // change fires), so the key steps Wave Intensity to 120 and the blocks stay.
  K: { phone: false, vals: OBO.slice(0, 7), gap: 300, name: '90>180>90', z: 3, end: true, key: 'ArrowRight' },
  // T is K by touch, ended by a pointercancel: not read on the oracle, held to K's reads, as X to C's.
  T: { phone: false, vals: OBO.slice(0, 7), gap: 300, name: '90>180>90', z: 3, end: true, key: 'ArrowRight', od: 'K', cancel: true },
  // CAP-T12HELD.json (R2; R1 read alike), in the phone view: h is B and i is F, with a row held at each offset (ms) after
  // each move (each) and after the last (end). The oracle's rows were read in the drag's own DevTools session.
  h: { phone: true, vals: OBO.slice(0, 7), gap: 300, name: 'back 300 held', z: 2, od: 'H', held: { each: [80], end: [80, 400, 1200, 2500] } },
  i: { phone: true, vals: OBO.slice(0, 6), gap: 1500, name: '90>180>120 1500 held', z: 6, od: 'I', held: { each: [80, 1200], end: [80, 1200] } },
  // Q and R are P with a second pointer (pointerId 2, dispatched pointer events) pressed and lifted (Q) or cancelled (R)
  // between 150 and 180 while the mouse still holds the range: not read on the oracle, held to P's reads. Only the pointer
  // that pressed the range lets the drag go, so it stays one step.
  Q: { phone: true, vals: [90, 120, 150, 180], gap: 300, name: 'out 300', z: 2, od: 'P', second: 'pointerup' },
  R: { phone: true, vals: [90, 120, 150, 180], gap: 300, name: 'out 300', z: 2, od: 'P', second: 'pointercancel' },
  // V and A: the second pointer goes down first, before the mouse presses the range. V: it lifts between 150 and 180, P's
  // reads. A: it stays down through the let go and lifts after the go, B's reads (the let go still takes its step).
  V: { phone: true, vals: [90, 120, 150, 180], gap: 300, name: 'out 300', z: 2, od: 'P', first: 'mid' },
  A: { phone: true, vals: [90, 120, 150, 180, 150, 120, 90], gap: 300, name: 'back 300', z: 2, od: 'B', first: 'go' },
  // zd (U), zp (V): a real Cmd+Z gap ms after the last move, the pointer still held; rows held before it and 80 and 800 ms after it.
  // Each also holds the focus to the read: the range keeps it through the Cmd+Z and the let go (R1 and R2 alike).
  zd: { phone: false, vals: [90, 120, 150], gap: 300, name: 'z 90>150', z: 1, od: 'U', undoHeld: true },
  zp: { phone: true, vals: [90, 120, 150], gap: 300, name: 'z 90>150', z: 1, od: 'V', undoHeld: true },
  // W (CAP-T12HELD.json), on the desktop: Text blocks at 6/2/8/10 and 8/2/10/10, no press, a drag from 0 out to 180 with a row
  // held after each move: each growth takes both down by the foot's change, though the foot never reaches them.
  W: { phone: false, vals: [0, 30, 60, 90, 120, 150, 180], gap: 300, name: 'out 0>180', z: 1, od: 'W', pre: 'place 1 6/2/8/10>place 2 8/2/10/10>', start: true, held: { each: [80], end: [80] } },
  // Es, Fs and Gs (CAP-T12SHORT.json E, F and G, R2; E read alike in R1, F and G in R2 only), on the desktop: a second Scrolling block (kind) as added,
  // both on 1/2/3/26, a drag from 0 out to 120 and back with a row held after each move. Each live step sets the phone stack
  // from the desktop as it was before it: back at 60 (from both on 1/2/5/26) it stays, at 30 (from the first's 1/2/4/26 inside
  // the second's 1/2/5/26) the second goes first, held and after the let go on 0 (Es at 300 ms, Fs at 1500 ms, its rows 80
  // and 1200 ms after each move). Gs is let go on 60, the stack as built 2500 ms held and after. Es and Fs have no 'open'
  // row (noOpen): in the oracle's session the Cmd+Z of the plan before them left Redo on there.
  Es: { phone: false, vals: [0, 30, 60, 90, 120, 90, 60, 30, 0], gap: 300, name: '0>120>0', z: 1, od: 'E', noOpen: true, start: true, kind: 'Scrolling', short: true, held: { each: [80], end: [80] } },
  Fs: { phone: false, vals: [0, 30, 60, 90, 120, 90, 60, 30, 0], gap: 1500, name: '0>120>0 1500', z: 2, od: 'F', noOpen: true, start: true, kind: 'Scrolling', short: true, held: { each: [80, 1200], end: [80, 1200] } },
  Gs: { phone: false, vals: [0, 30, 60, 90, 120, 90, 60], gap: 300, name: '0>120>60', z: 1, od: 'G', start: true, kind: 'Scrolling', short: true, held: { each: [80], end: [80, 1000, 2500] } },
  // CAP-T12DRAGMID.json (R2; R1 read alike). qp, qt: P's drag, the tap 100 ms into the wait before 180; rows held before the tap,
  // 80 ms after its touchEnd, gap ms after the last move and 80 ms after the let go. bk, bo: the blur half a gap into that wait.
  qp: { phone: true, vals: [90, 120, 150, 180], gap: 300, name: 'out 300 tap label', z: 2, od: 'QP', mid: 'tap', where: 'label' },
  qt: { phone: true, vals: [90, 120, 150, 180], gap: 300, name: 'out 300 tap stage', z: 2, od: 'QT', mid: 'tap', where: 'stage' },
  bk: { phone: false, vals: OBO.slice(0, 7), gap: 300, name: 'blur 90>180>90', z: 2, od: 'BK', mid: 'blur', key: 'ArrowRight' },
  bo: { phone: false, vals: [90, 120, 150, 180], gap: 300, name: 'blur 90>180', z: 2, od: 'BO', mid: 'blur', key: 'ArrowRight' },
  // bl, bn (R4; R3 read alike): bk's and bo's drags with the blur half a gap after the last move, so the let go fires no
  // change (bl: back on the press's 90; bn: the blur's change took 180) and its own step is taken: the focus stays off.
  bl: { phone: false, vals: OBO.slice(0, 7), gap: 300, name: 'blur after 90>180>90', z: 2, od: 'BL', mid: 'after', run: 'R4', key: 'ArrowRight' },
  bn: { phone: false, vals: [90, 120, 150, 180], gap: 300, name: 'blur after 90>180', z: 2, od: 'BN', mid: 'after', run: 'R4', key: 'ArrowRight' },
  // Cs (CAP-T12SHORT.json C, R2; R1 read alike), on the desktop: a second Scrolling block (kind) on 1/2/3/26 under the first
  // made 1/2/4/26 by hand, a drag from 0 to 120, back to 0 and out to 120 again, a row held after each move: the growth keeps
  // the hand-made rows at 30 and 60, the second stays while it ends above the foot and is stretched once the foot is back on
  // its end. Its Cmd+Z takes the fall rule from the stored rows made by hand (setScrolling, refitScrollingUndone): the first
  // block 1/2/2/26, not the 1/2/4/26 it was made, the second back to 1/2/3/26, 7 rows (CAP-T12SHORT.json C, R1 and R2 alike).
  // Wt, Wl and Wd (CAP-T12DRAGFALL.json WT, WL and WD, R2; WT and WL read alike in R1, WD in R3), on the desktop with touch
  // emulation on, as the oracle's: as the drag's foot falls, a block at or under the old foot follows it up and one above it
  // stays; the growth out again takes every block below down. Wt and Wl: W's Text blocks, 0 out to 180, back to 90 and out
  // again; Wl taps the Wave Intensity label by touch half a gap after the way back reaches 90, the mouse still holding the
  // range (a second pointer: no change to the rows); Wt reads at the same two instants with no touch, the control (the
  // oracle's probe waited the tap's 100 ms instead). Wd: the first Text block as added, the second at 8/2/10/10, 90 pressed,
  // then 90 out to 180, back and out again. Redo is not read while held (with touch emulation on the oracle shows none).
  // Cmd+Z rows only back to the place: the oracle's later ones take back its place steps, ours is built with none.
  Wt: { phone: false, vals: WB, gap: 300, name: 'out back out no tap', z: 1, od: 'WT', pre: 'place 1 6/2/8/10>place 2 8/2/10/10>', start: true, fall: true, touch: true, tapAt: 9, noTap: true, held: { each: [80], end: [80] } },
  Wl: { phone: false, vals: WB, gap: 300, name: 'out back out tap label', z: 1, od: 'WL', pre: 'place 1 6/2/8/10>place 2 8/2/10/10>', start: true, fall: true, touch: true, tapAt: 9, held: { each: [80], end: [80] } },
  Wd: { phone: false, vals: OBO, gap: 300, name: 'out back out from 90', z: 2, od: 'WD', pre: 'place 2 8/2/10/10>', fall: true, touch: true, held: { each: [80], end: [80] } },
  Cs: { phone: false, vals: [0, 30, 60, 90, 120, 90, 60, 30, 0, 30, 60, 90, 120], gap: 300, name: '0>120>0>120', z: 1, od: 'C', pre: 'place 0 1/2/4/26>', start: true, kind: 'Scrolling', short: true, held: { each: [80], end: [80] } },
};

async function session(S) {
  const port = Number(S.split(':')[1]);
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page' && !t.url.startsWith('chrome://'));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && pending.has(x.id)) { pending.get(x.id)(x); pending.delete(x.id); } };
  const send = (method, params) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  return { send, close: () => ws.close() };
}

export async function dragRows({ qs, press, add, pause, browser, mouse, S }) {
  const area = (t) => t.split('/').map(Number);
  const near1 = (a, b) => Math.abs(a - b) <= 1;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // The oracle's read for plan P at step k: CAP-T12WAVEDRAG's, or CAP-T12DRAGAGAIN's after the plan's arrangement.
  const mr = (p) => p.run || 'R2';
  const read = (P, k) => (PLANS[P].mid ? MIDS[mr(PLANS[P])].reads[`${mr(PLANS[P])} ${PLANS[P].od} ${k.replace(/>z/g, '>Z')}`] : PLANS[P].held || PLANS[P].undoHeld ? (PLANS[P].short ? SHORT.reads : PLANS[P].fall ? FALL.reads : OH)[`R2 ${PLANS[P].od} ${PLANS[P].pre || ''}${k.replace(/>z/g, '>Z')}`] : PLANS[P].end ? OE[`R2 ${PLANS[P].od || P} ${k.replace(/>z/g, '>Z')}`] : PLANS[P].again ? OA[`R2 ${P} ${PLANS[P].pre || ''}${k}`] : OD[`R3 ${PLANS[P].od || P} ${k}`]);
  const build = (P) => {
    const o = (PLANS[P].again || PLANS[P].start || PLANS[P].fall ? read(P, 'open') : read(P, 'default')).layout, me = o.all.find((b) => b.me), others = o.all.filter((b) => !b.me);
    const spec = JSON.stringify({ rows: { desktop: o.rows, mobile: 4 }, blocks: [me, ...others].map((b) => ({ desktop: area(b.desktop), mobile: area(b.phone) })) });
    return qs(`const W = ${spec}, text = ${!PLANS[P].alone}, kind = ${JSON.stringify(PLANS[P].kind || 'Text')}; const next = JSON.parse(JSON.stringify(fe.model)); next.sections = [next.sections[0]]; const s = next.sections[0]; s.rows = { ...W.rows }; s.blocks = []; s.phoneFollows = true; delete s.phoneStop; delete s.phoneEdited; fe.setBp('desktop'); fe.load(next); await sleep(300); fe.addBlock(s.id, 'Scrolling', true); await sleep(300); if (text) for (let k = 1; k < W.blocks.length; k++) { fe.addBlock(s.id, kind, true); await sleep(300); } const m = JSON.parse(JSON.stringify(fe.model)), t = m.sections[0]; t.rows = { ...W.rows }; t.blocks.forEach((b, k) => { b.layout.desktop.area = W.blocks[k].desktop; b.layout.mobile.area = W.blocks[k].mobile; }); fe.load(m); await sleep(300); fe.addSection(); await sleep(300); return JSON.stringify(t.blocks.map((b) => b.id));`);
  };
  // The blocks by the ids build gave them as added: a phone stack that turns puts the section's blocks in another order, and
  // two Scrolling blocks look alike (Es, Fs, Gs).
  let ids = [];
  const OURS = () => `const s = fe.model.sections[0], [a, t, ...rest] = ${JSON.stringify(ids)}.map((id) => s.blocks.find((b) => b.id === id)), d = document.getElementById('site-frame').contentDocument, el = d.getElementById('block-' + a.id), r = (v) => Math.round(v * 10) / 10; return JSON.stringify({ view: fe.bp, rows: s.rows[fe.bp], me: [a.layout.desktop.area.join('/'), a.layout.mobile.area.join('/')], other: t ? [t.layout.desktop.area.join('/'), t.layout.mobile.area.join('/')] : null, more: rest.map((b) => [b.layout.desktop.area.join('/'), b.layout.mobile.area.join('/')]), line: r(el.querySelector('.marquee').getBoundingClientRect().height), undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled], sel: [a, t].map((b) => (b ? d.querySelector('.fe-block[data-block-id="' + b.id + '"]')?.dataset.isSelected === 'true' : null)), wave: (() => { const p = document.getElementById('block-panel'), w = p.querySelector('[data-scr-range="wave"]'); return !p.hidden && w ? w.value : null; })(), focus: (() => { const w = document.querySelector('#block-panel [data-scr-range="wave"]'); return !!w && document.activeElement === w; })() });`;
  const ours = () => qs(OURS());
  // picked: the row also holds the selection (each block's sel) and the panel (its Wave Intensity value, null when closed)
  // to the read, as E's escape held row: the oracle reads the block let go and the panel closed there.
  // w: ours read already (the held rows read it in the drag's own session).
  const same = (what, read, picked = false, w = ours()) => {
    const o = read.layout, me = o.all.find((b) => b.me), [other, ...more] = o.all.filter((b) => !b.me), two = (b) => (b ? [b.desktop, b.phone].join() : null);
    // W: a third block and more, in the order added.
    const areas = two({ desktop: w.me[0], phone: w.me[1] }) === two(me) && (w.other ? two({ desktop: w.other[0], phone: w.other[1] }) : null) === two(other) && w.rows === o.rows
      && JSON.stringify(w.more.map(([d, ph]) => two({ desktop: d, phone: ph }))) === JSON.stringify(more.map(two));
    const sel = [me.sel, other ? other.sel : null], wave = read.wave ? read.wave[0] : null;
    // A read taken in the drag's session also holds the range's value (zd, zp).
    const ok = areas && near1(w.line, o.marquee[1]) && w.undo[0] === o.undo[0] && (o.undo[1] === null || w.undo[1] === o.undo[1]) && (!picked || (w.sel[0] === sel[0] && w.sel[1] === sel[1] && w.wave === wave))
      && (read.value == null || w.wave === read.value) && (read.focus == null || w.focus === read.focus);
    add(what, ok, `${JSON.stringify({ ...(picked || read.value != null ? w : { ...w, sel: undefined, wave: undefined }), focus: read.focus == null ? undefined : w.focus })} (oracle ${JSON.stringify({ rows: o.rows, me: [me.desktop, me.phone], other: other ? [other.desktop, other.phone] : null, more: more.map((b) => [b.desktop, b.phone]), line: o.marquee[1], undo: o.undo, ...(picked ? { sel, wave } : {}), ...(read.value != null ? { wave: read.value } : {}), ...(read.focus != null ? { focus: read.focus } : {}) })})`);
  };
  const rangeX = (v) => qs(`const e = document.querySelector('#block-panel [data-scr-range="wave"]'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width * ${Math.min(0.995, Math.max(0.005, v / 180))}, r.top + r.height / 2]);`);
  // A row on an oracle state that holds the range (st: its value and focus): a state with no value or no focus is a red row,
  // not one that passes on the areas alone (the mid, undoHeld and key rows; the held rows' heldRow below is the same test).
  const stRow = (what, read, st, w) => {
    if (st?.value == null || typeof st?.focus?.isRange !== 'boolean') add(what, false, `the oracle's state has no range value or focus (st ${JSON.stringify(st ?? null)}) to check ours' ${JSON.stringify(w ? { wave: w.wave, focus: w.focus } : null)} against`);
    else same(what, { ...read, value: st.value, focus: st.focus.isRange }, false, w);
  };
  for (const [P, p] of Object.entries(PLANS)) {
    ids = build(P);
    if (p.phone) qs(`fe.setBp('mobile'); await sleep(800); return 'true';`);
    const [sid, bid] = [qs(`return JSON.stringify(fe.model.sections[0].id);`), ids[0]];
    qs(`fe.select(${JSON.stringify(sid)}, ${JSON.stringify(bid)}); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(600); return 'true';`);
    await press('#block-panel [data-btab="Design"]');
    // W: no press first; its drag starts at the 0 the block was added with.
    let k = `${p.phone ? 'mobile>' : ''}open${p.start ? '' : '>90'}`;
    if (!p.start) { await press('#block-panel [data-scr-range="wave"]', 0.5); await pause(300); }
    if (!p.noOpen) same(`Drag ${P}: ${k}`, read(P, k));
    // The drag: a press on the range at its first value, a move to each next value gap ms apart, let go gap ms after the last.
    const xs = p.vals.map((v) => rangeX(v)), y = xs[0][1], c = await session(S);
    // X: the same by touch, and a touchCancel (a pointercancel, no pointerup) in place of the let go.
    const touch = (type, i) => c.send('Input.dispatchTouchEvent', { type, touchPoints: i == null ? [] : [{ x: xs[i][0], y }] });
    // Q, R, V, A: a second pointer (pointerId 2) by dispatched pointer events. Q and R: its down and its end a third and two
    // thirds into the wait before the last value; V: down before the press, lifted halfway into that wait; A: lifted after the go.
    const other = (type) => c.send('Runtime.evaluate', { expression: `document.body.dispatchEvent(new PointerEvent('${type}', { pointerId: 2, pointerType: 'touch', isPrimary: false, bubbles: true, cancelable: true, clientX: 10, clientY: 10 })), 'ok'` });
    try {
      // h, i: a row held at each offset after each move, read through the drag's own session as the oracle's was.
      const states = p.held || p.undoHeld ? Object.fromEntries((p.short ? SHORT : p.fall ? FALL : HELD).inputs[`R2 ${p.od} ${p.pre || ''}${k}>drag ${p.name}`].states) : p.mid ? Object.fromEntries(MIDS[mr(p)].inputs[`${mr(p)} ${p.od} ${k}>drag ${p.name}`].states) : null;
      const oursIn = async () => JSON.parse((await c.send('Runtime.evaluate', { expression: `(async () => { ${OURS()} })()`, awaitPromise: true, returnByValue: true })).result.result.value);
      if (p.mid) {
        // The tap's point: the label's left third, or the stage beside the frame and the panel near the window's foot.
        const tp = p.where === 'label' ? qs(`const e = document.querySelector('#block-panel .bp-scr-wave .sp-label'), r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width * 0.3, r.top + r.height / 2]);`)
          : qs(`const p = document.getElementById('block-panel').getBoundingClientRect(), f = document.getElementById('site-frame').getBoundingClientRect(); const x = Math.max(p.right, f.right) + 20 < innerWidth ? Math.max(p.right, f.right) + 20 : p.left - 20; return JSON.stringify([x, innerHeight - 60]);`);
        const row = async (n) => stRow(`Drag ${P}: ${k}>drag ${p.name} ${n}`, { layout: states[n].L }, states[n].st, await oursIn());
        const [n0, n1] = p.mid === 'tap' ? ['held before tap', 'tap +80'] : ['held before blur', 'blur +80'];
        await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[0][0], y, button: 'none', buttons: 0 }); await sleep(200);
        await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: xs[0][0], y, button: 'left', buttons: 1, clickCount: 1 });
        for (let i = 1; i < xs.length; i++) {
          if (i < xs.length - 1 || p.mid === 'after') await sleep(p.gap);
          else if (p.mid === 'tap') {
            await row(n0); await sleep(100);
            await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tp[0], y: tp[1], id: 7, radiusX: 2, radiusY: 2, force: 1 }] }); await sleep(100);
            await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(80); await row(n1);
          } else {
            await sleep(p.gap / 2); await row(n0);
            await c.send('Runtime.evaluate', { expression: `document.activeElement?.blur(), 'ok'` }); await sleep(80); await row(n1);
            await sleep(p.gap / 2 - 80);
          }
          await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[i][0], y, button: 'left', buttons: 1 });
        }
        if (p.mid === 'after') {
          await sleep(p.gap / 2); await row(n0);
          await c.send('Runtime.evaluate', { expression: `document.activeElement?.blur(), 'ok'` }); await sleep(80); await row(n1);
          await sleep(p.gap / 2 - 80);
        } else { await sleep(p.gap); await row('held last'); }
        await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xs.at(-1)[0], y, button: 'left', buttons: 0, clickCount: 1 });
        await sleep(80); await row('up +80');
      } else if (p.undoHeld) {
        await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[0][0], y, button: 'none', buttons: 0 }); await sleep(200);
        await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: xs[0][0], y, button: 'left', buttons: 1, clickCount: 1 });
        for (let i = 1; i < xs.length; i++) { await sleep(p.gap); await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[i][0], y, button: 'left', buttons: 1 }); }
        await sleep(p.gap);
        const row = async (n) => stRow(`Drag ${P}: ${k}>drag ${p.name} ${n}`, { layout: states[n].L }, states[n].st, await oursIn());
        await row('held');
        const Z = { key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 4 };
        await c.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...Z, commands: ['undo'] });
        await c.send('Input.dispatchKeyEvent', { type: 'keyUp', ...Z });
        await sleep(80); await row('cmd+z held +80');
        await sleep(720); await row('cmd+z held +800');
        await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xs.at(-1)[0], y, button: 'left', buttons: 0, clickCount: 1 });
        await sleep(80); await row('up +80');
      } else if (p.held) {
        // A held row checks the range's value as well as the areas: a state the oracle read with no value is a red row, not one
        // that passes on the areas alone.
        const heldRow = async (n) => {
          const what = `Drag ${P}: ${k}>drag ${p.name} ${n}`, w = await oursIn(), v = states[n].st?.value;
          if (v == null) add(what, false, `the oracle's state '${n}' has no range value (st.value) to check ours' ${JSON.stringify(w.wave)} against`);
          else same(what, { layout: states[n].L, value: v }, false, w);
        };
        if (p.touch) await c.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
        await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[0][0], y, button: 'none', buttons: 0 }); await sleep(200);
        await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: xs[0][0], y, button: 'left', buttons: 1, clickCount: 1 });
        await sleep(p.gap);
        for (let i = 1; i < xs.length; i++) {
          await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[i][0], y, button: 'left', buttons: 1 });
          let t = 0;
          for (const o of i === xs.length - 1 ? p.held.end : p.held.each) {
            await sleep(o - t); t = o;
            const n = `held ${i} ${p.vals[i]} +${o}`;
            // The range's value too (the oracle's st.value), as the jumps module's held rows check it: a range left behind while
            // held is a miss.
            await heldRow(n);
          }
          // Wl: half a gap after the move to vals[tapAt], a real touch tap (touch emulation on) on the Wave Intensity label,
          // as the oracle's; rows before it and 80 ms after its touchEnd. Wt (noTap): the same rows, a 100 ms wait for the tap.
          if (p.tapAt === i) {
            const tp = qs(`const e = document.querySelector('#block-panel .bp-scr-wave .sp-label'), r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width * 0.3, r.top + r.height / 2]);`);
            await sleep(p.gap / 2 - t); t = p.gap / 2;
            await heldRow('held before tap');
            if (p.noTap) await sleep(100);
            else {
              await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tp[0], y: tp[1], id: 7, radiusX: 2, radiusY: 2, force: 1 }] }); await sleep(100);
              await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            }
            await sleep(80); t += 180;
            await heldRow('tap +80');
          }
          if (i < xs.length - 1) await sleep(Math.max(0, p.gap - t));
        }
        await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xs.at(-1)[0], y, button: 'left', buttons: 0, clickCount: 1 });
      } else if (p.cancel) {
        await touch('touchStart', 0);
        for (let i = 1; i < xs.length; i++) { await sleep(p.gap); await touch('touchMove', i); }
        await sleep(p.gap);
        await touch('touchCancel');
      } else {
        await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[0][0], y, button: 'none', buttons: 0 }); await sleep(200);
        if (p.first) { await other('pointerdown'); await sleep(100); }
        await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: xs[0][0], y, button: 'left', buttons: 1, clickCount: 1 });
        // J: between two values the pointer moves 3 px either way every jiggle ms, the value staying.
        const wait = async (x, i) => { if (p.second && i === xs.length - 1) { await sleep(p.gap / 3); await other('pointerdown'); await sleep(p.gap / 3); await other(p.second); return sleep(p.gap / 3); } if (p.first === 'mid' && i === xs.length - 1) { await sleep(p.gap / 2); await other('pointerup'); return sleep(p.gap / 2); } if (!p.jiggle) return sleep(p.gap); for (let t = p.jiggle, n = 0; t <= p.gap; t += p.jiggle, n++) { await sleep(p.jiggle); await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + (n % 2 ? -3 : 3), y, button: 'left', buttons: 1 }); } };
        for (let i = 1; i < xs.length; i++) { await wait(xs[i - 1][0], i); await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[i][0], y, button: 'left', buttons: 1 }); }
        await wait(xs.at(-1)[0]);
        // E: a row held gap ms after the last move, then a real Escape, the pointer still held, and a row after it that also
        // holds the selection and the panel (the oracle's: nothing selected, the panel closed).
        if (p.escape) {
          // The range's value too, from the held read's wave (the oracle's 90 there), as the other held rows check it.
          { const q = read(P, `${k}>drag ${p.name} held`); same(`Drag ${P}: ${k}>drag ${p.name} held`, { ...q, value: q.wave[0] }); }
          await c.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
          await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
          await sleep(800);
          same(`Drag ${P}: ${k}>drag ${p.name} escape held`, read(P, `${k}>drag ${p.name} escape held`), true);
        }
        await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xs.at(-1)[0], y, button: 'left', buttons: 0, clickCount: 1 });
      }
    } finally { if (p.touch) await c.send('Emulation.setTouchEmulationEnabled', { enabled: false }); c.close(); }
    await pause(600);
    k += `>drag ${p.name}`;
    same(`Drag ${P}: ${k}`, read(P, k));
    // bk, bo, bl, bn: the key row also holds the range's value and its focus to the oracle's state 1.2 s after the key (the
    // value stays, the focus on the page).
    if (p.key) {
      browser(S, 'press', p.key); await pause(1200); k += `>${p.key} x1 1200`;
      const st = p.mid ? MIDS[mr(p)].keys[`${mr(p)} ${p.od} ${k}`].states.find(([t]) => t === `${p.key} 1`)[1] : null;
      if (p.mid) stRow(`Drag ${P}: ${k}`, read(P, k), st, ours()); else same(`Drag ${P}: ${k}`, read(P, k));
    }
    qs(`fe.select(null); await sleep(300); return 'true';`);
    k += '>go';
    same(`Drag ${P}: ${k}`, read(P, k));
    if (p.first === 'go') qs(`document.body.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, pointerType: 'touch', isPrimary: false, bubbles: true, cancelable: true, clientX: 10, clientY: 10 })); await sleep(300); return 'true';`);
    for (let i = 0; i < p.z; i++) {
      qs(`document.activeElement?.blur?.(); return 'true';`); mouse(S, 'move', 10, 10); browser(S, 'press', 'Meta+z'); await pause(400);
      k += '>z';
      same(`Drag ${P}: ${k}`, read(P, k));
    }
    qs(`fe.select(null); fe.setBp('desktop'); await sleep(400); return 'true';`);
  }
}
