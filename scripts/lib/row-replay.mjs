// Z3: replays a finding's rowWalk and rowPath steps in our Layers panel with the real mouse and compares
// each px: where the row would land, the other rows' order, and how far the ghost has moved. The oracle's
// blue slot takes a moment to arrive, so its place is read from the rows that made way.
import { evalJs, goto, pause, mouse, browser, viewport, waitFor } from './cmux.mjs';
import { BASE } from './base.mjs';

// A frame of the oracle's seen list: [rows top to bottom, * for the slot; the ghost's y from where it was
// pressed]. Before the drag starts: [rows, null].
function oracleFrame(frame, label, pressed) {
  if (!frame.slots.length) return [[...frame.texts].sort((a, b) => a[2] - b[2]).map((t) => t[0]), null];
  const others = frame.texts.filter((t) => t[0] !== label);
  const rows = pressed.texts.map((t) => t[2]).sort((a, b) => a - b).map((y) => others.find((t) => t[2] === y)?.[0] ?? '*');
  return [rows, frame.texts.find((t) => t[0] === label)[2] - pressed.texts.find((t) => t[0] === label)[2]];
}
const ROW = (label) => `[...document.querySelectorAll('#layers-panel li[data-layer]')].find((r) => r.textContent.trim() === ${JSON.stringify(label)})`;
const place = (S, label) => evalJs(S, `(() => { const q = ${ROW(label)}.getBoundingClientRect(); return JSON.stringify([q.left + q.width / 2, q.top + q.height / 2, q.top]); })()`);
const ours = (S, top) => evalJs(S, `(() => { const g = document.querySelector('.lp-ghost'); return JSON.stringify([document.getElementById('layers-panel').hidden ? [] : [...document.querySelectorAll('#layers-panel li[data-layer]')].map((r) => (r.classList.contains('is-slot') ? '*' : r.textContent.trim())), g ? g.getBoundingClientRect().top - ${top} : null]); })()`);

// Frames: for each row, the slot and a ghost, how it got from its first top to its last: 'still', 'jump' in one
// frame, or 'slide' with how long it took; and when it was drawn: 'always', 'appears', 'goes' or 'never'.
// The 600 ms of frames start at the move (or the let go) itself, after one frame of how it was before: started at the
// sample's own call, a node start for the move under load ate the slide's ~200 ms (a 1.1 s gap read 'still', 14 of 22).
const FRAME_NAMES = ['Line', 'Button', 'Shape'];
const SAMPLE = (on) => `(() => { const N = ${JSON.stringify(FRAME_NAMES)}; const out = window.__fxFrames = []; let t0 = performance.now(); const frame = () => { const slot = [...document.querySelectorAll('*')].find((e) => getComputedStyle(e).backgroundColor === 'rgb(72, 148, 255)' && e.getBoundingClientRect().width > 100); out.push([Math.round(performance.now() - t0), slot ? Math.round(slot.getBoundingClientRect().top * 10) / 10 : null, [...document.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && N.includes(e.textContent.trim()) && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => [e.textContent.trim(), Math.round(e.getBoundingClientRect().top * 10) / 10])]); }; const tick = () => { frame(); if (performance.now() - t0 < 600) requestAnimationFrame(tick); }; frame(); addEventListener('${on}', () => { t0 = performance.now(); requestAnimationFrame(tick); }, { capture: true, once: true }); return 1; })()`;
function howItMoved(frames, held) {
  const series = { slot: frames.map((f) => [f[0], f[1]]) };
  for (const n of FRAME_NAMES) if (n !== held) series[n] = frames.map((f) => [f[0], f[2].find((t) => t[0] === n)?.[1] ?? null]);
  // The ghost is the last text with the held row's name, once the slot has gone it can be on top of the row.
  series.ghost = frames.map((f) => [f[0], f[2].filter((t) => t[0] === held).at(-1)?.[1] ?? null]);
  const out = {};
  for (const [name, list] of Object.entries(series)) {
    const seen = list.filter(([, y]) => y !== null);
    const steps = seen.filter(([, y], k) => k && y !== seen[k - 1][1]);
    // The ghost's own 1px step to the last place isn't a move of its own.
    const big = steps.length === 1 ? (Math.abs(steps[0][1] - seen[seen.findIndex((x) => x === steps[0]) - 1][1]) <= 1 ? [] : steps) : steps;
    out[name] = !big.length ? 'still' : big.length === 1 ? 'jump' : `slide ${big.at(-1)[0] - big[0][0]}`;
    // When it starts: the first big step, or the first frame it's drawn or not drawn as before.
    const drawn = list.findIndex(([, y], k) => k && (y === null) !== (list[k - 1][1] === null));
    const at = [big[0]?.[0], list[drawn]?.[0]].filter((t) => t !== undefined);
    out[`${name} at`] = at.length ? Math.min(...at) : null;
    // And whether it was drawn: the moves above skip the frames without it, so a slot that never came, or one that
    // stayed after the drop, would read 'still' as the oracle's does. The oracle's slot appears on the move that starts
    // the drag (CAP-Z3PATH Line to 9) and goes at the drop (CAP-Z3SCORE dropped reads).
    const runs = list.map(([, y]) => (y === null ? 'N' : 'v')).join('').replace(/(.)\1+/g, '$1');
    out[`${name} shown`] = { v: 'always', N: 'never', Nv: 'appears', vN: 'goes' }[runs] ?? runs;
  }
  return out;
}
const closeTo = (a, b) => { const [p, q] = [a, b].map((x) => x.split(' ')); return p[0] === q[0] && (p[0] !== 'slide' || Math.abs(p[1] - q[1]) <= 60); };
// The oracle's times run from its sampler's call, and the move comes one node start after it (oracle-capture.mjs
// rowFrames), so its start after the move is at most its time, and at least its time less the read's first change
// of anything (the move came before that). Ours run from the move. One of the oracle's frames either way, for the
// frame each side first sees it in. A drop whose slot goes 400 ms late read 'goes' and passed before.
// A read timed from the event itself (t0 'event', the -EV reads) has its start after the move as ours do: then the window
// is three of its frames early and two late. Ours sat 33 ms early to 9 ms late locally and 24 early to 12 late on hosted
// CI (row-check's Starts line). At two frames late, a drop whose slot goes 40 ms late fails 'Shape down 100, dropped' in
// every run; three let that read pass, and caught the drop only now and then on another read, at the edge.
function startsIn(oracle, t0) {
  const gaps = oracle.slice(1).map((f, j) => f[0] - oracle[j][0]).sort((a, b) => a - b), frame = gaps[Math.floor(gaps.length / 2)];
  if (t0 === 'event') return { lo: 3 * frame, hi: 2 * frame };
  const firsts = [];
  for (const k of [1, 2]) {
    const key = (f) => JSON.stringify(f[k]);
    const i = oracle.findIndex((f, j) => j && key(f) !== key(oracle[j - 1]));
    if (i > 0) firsts.push(oracle[i][0]);
  }
  return { lo: Math.min(...firsts) + frame, hi: frame };
}
const onTime = (want, have, { lo, hi }) => want === null || have === null || (have >= want - lo && have <= want + hi);
// An event-timed read's starts, from its first frame after the event. A drop's first frame waits for the drop's own work: the
// oracle's came 32, 62, 71 and 20 ms after the let go of 'frames, Line dropped up 30' in four sessions (CAP-Z3PATH2-EV to -EV4),
// with the slot gone on it every time and the ghost's fly a frame later. A move's comes at 1 ms either side. So each side's
// starts count from its own first frame, and ours' first frame may come no later than the oracle's plus the window's late
// end: a drop that holds the page 100 ms fails on that, a slot or ghost late after the first frame on its start.
const fromFirst = (moved, t) => { const out = { ...moved }; for (const k of Object.keys(out)) if (k.endsWith(' at') && out[k] !== null) out[k] -= t; return out; };

// A let-go row's ghost flies home for 250 ms. A press before it has gone would read that ghost as its own.
const ghostGone = (S) => waitFor(S, `!document.querySelector('.lp-ghost')`, 5);

async function frames(S, label, dy, pre, drop) {
  ghostGone(S);
  const [cx, cy] = place(S, label);
  mouse(S, 'move', cx, cy); mouse(S, 'down', cx, cy, { buttons: 1 }); await pause(40);
  let y = 0;
  const to = (v) => { while (y !== v) { y += Math.sign(v - y); mouse(S, 'move', cx, cy + y, { buttons: 1 }); } };
  for (const v of pre) to(v);
  to(dy - (drop ? 0 : Math.sign(dy - y)));
  await pause(400);
  evalJs(S, SAMPLE(drop ? 'pointerup' : 'pointermove'));
  if (drop) mouse(S, 'up', cx, cy + y); else to(dy);
  await pause(800);
  const got = evalJs(S, `JSON.stringify(window.__fxFrames)`);
  if (!drop) { to(0); await pause(100); mouse(S, 'up', cx, cy); await pause(100); }
  return got;
}

async function walk(S, label, path, drop) {
  ghostGone(S);
  const [cx, cy, top] = place(S, label);
  mouse(S, 'move', cx, cy); mouse(S, 'down', cx, cy, { buttons: 1 }); await pause(40);
  const out = []; let x = 0, y = 0;
  const go = () => { mouse(S, 'move', cx + x, cy + y, { buttons: 1 }); out.push([`${x},${y}`, ours(S, top)]); };
  for (const p of path) {
    if (p[0] === 'esc') { browser(S, 'press', 'Escape'); await pause(100); out.push([`esc,${x},${y}`, ours(S, top)]); continue; }
    if (p[2] === 'jump') { [x, y] = p; go(); await pause(100); out.push([`${x},${y},settled`, ours(S, top)]); continue; }
    while (x !== p[0]) { x += Math.sign(p[0] - x); go(); }
    while (y !== p[1]) { y += Math.sign(p[1] - y); go(); }
  }
  if (drop) { mouse(S, 'up', cx + x, cy + y); await pause(100); } else { mouse(S, 'move', cx, cy, { buttons: 1 }); await pause(30); mouse(S, 'up', cx, cy); await pause(100); }
  return out;
}

const pressEscape = (S) => browser(S, 'press', 'Escape');
const openLayers = (S) => evalJs(S, `(() => { const s = fe.model.sections[1]; fe.select(s.id, s.blocks[0].id); document.querySelector('button[data-sc="layers"]').click(); return 1; })()`);
// How far each start of an event-timed read sits from the oracle's, ours less the oracle's in ms, for row-check to print.
export const startGaps = [];
// How much later ours' first frame after the event could come before an event-timed read fails on it, in ms, per read and
// session (the oracle's first frame plus the window's late end, less ours'), so row-check can print the least of them.
export const firstRooms = [];
// add(name, ok, detail). With no reads, as for predictions, ok is undefined and detail is what ours did.
export async function rowReplay(S, finding, add) {
  viewport(S, 1600, 945);
  goto(S, `${BASE}/index.html`); await pause(1200);
  evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks = []; next.sections[1].rows = { desktop: 40, mobile: 40 }; fe.load(next); await new Promise((r) => setTimeout(r, 300)); const s = fe.model.sections[1].id; for (const t of ['Line', 'Button', 'Shape']) fe.addBlock(s, t); const id = fe.model.sections[1].blocks[0].id; document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"]').scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 150)); fe.select(s, id); document.querySelector('button[data-sc="layers"]').click(); await new Promise((r) => setTimeout(r, 200)); return 1; })()`);
  // The oracle's zs are in its DOM order, the last added first.
  const zs = () => evalJs(S, `JSON.stringify(['shape', 'button', 'line'].map((t) => String(fe.model.sections[1].blocks.find((b) => b.type === t).layout.desktop.z)))`);
  for (const [op, ...a] of finding.steps) {
    if (op === 'rowWalk' || op === 'rowPath') {
      const [label] = a, name = op === 'rowWalk' ? a[4] : a[3], drop = (op === 'rowWalk' ? a[5] : a[4]) ?? true;
      const r = finding.reads[name];
      // A step the finding has in its errors never ran.
      if (!r && Object.keys(finding.reads).length) continue;
      const got = await walk(S, label, op === 'rowWalk' ? [[a[2], 0], [a[2], a[3]]] : a[2], drop);
      if (!r) { add(name, undefined, got); continue; }
      const pressed = r.seen[0][1];
      let next = 1, want = oracleFrame(pressed, label, pressed), bad = '';
      for (const [key, have] of got) {
        // Each px holds what the oracle last changed to.
        if (r.seen[next]?.[0].join() === key) want = oracleFrame(r.seen[next++][1], label, pressed);
        // Rows on their way make more than one gap in the oracle's frame: only the ghost says anything there.
        const moving = want[0].filter((x) => x === '*').length > 1;
        if (want[1] !== have[1] || (!moving && JSON.stringify(want[0]) !== JSON.stringify(have[0]))) { bad = `at ${key}: oracle ${JSON.stringify(want)}, ours ${JSON.stringify(have)}`; break; }
      }
      const shown = evalJs(S, `JSON.stringify(document.getElementById('layers-panel').hidden ? [] : [...document.querySelectorAll('#layers-panel li[data-layer]')].map((e) => e.textContent.trim()))`);
      const after = [...r.after.texts].sort((p, q) => p[2] - q[2]).map((t) => t[0]);
      if (!bad && JSON.stringify(shown) !== JSON.stringify(after)) bad = `after: oracle ${after}, ours ${shown}`;
      add(name, !bad, bad);
    } else if (op === 'rowFrames') {
      const [label, , dy, name, pre = [], drop = false] = a, r = finding.reads[name];
      if (!r && Object.keys(finding.reads).length) continue;
      const got = await frames(S, label, dy, pre, drop), moved = howItMoved(got, label);
      if (!r) { add(name, undefined, JSON.stringify(moved)); continue; }
      // The read in each stored session of these steps (the finding's own first, then its -EV2, -EV3 ...): ours must match every one.
      // A later session without this read is a mistake in the files, not a pass.
      const lost = (finding.again || []).map((g, j) => (g.reads[name]?.frames ? null : `session ${j + 2} has no such read`)).filter(Boolean);
      let bad = [...lost], detail = [];
      for (const [k, x] of [r, ...(finding.again || []).map((g) => g.reads[name]).filter((x) => x?.frames)].entries()) {
        const event = x.t0 === 'event', [o1, h1] = [x.frames, got].map((f) => (event ? f[1]?.[0] ?? 0 : 0));
        const want = fromFirst(howItMoved(x.frames, label), o1), have = fromFirst(moved, h1), win = startsIn(x.frames, x.t0);
        bad = bad.concat(Object.keys(want).filter((q) => (q.endsWith(' at') ? !onTime(want[q], have[q], win) : !closeTo(want[q], have[q]))).map((q) => `${k ? `session ${k + 1} ` : ''}${q}`));
        if (h1 > o1 + win.hi) bad.push(`${k ? `session ${k + 1} ` : ''}first frame (oracle ${o1}, ours ${h1})`);
        if (event) firstRooms.push([o1 + win.hi - h1, `${name}${k ? ` (session ${k + 1})` : ''}: limit ${o1 + win.hi}, ours ${h1}`]);
        if (event && !k) for (const q of Object.keys(want)) if (q.endsWith(' at') && want[q] !== null && have[q] !== null) startGaps.push([have[q] - want[q], `${name}: ${q}`]);
        detail.push(`oracle${k ? ` (session ${k + 1})` : ''} ${JSON.stringify(want)}`);
        if (!k) detail.push(`ours ${JSON.stringify(have)}`);
      }
      add(name, !bad.length, `${bad.length ? `off: ${bad.join(', ')}; ` : ''}${detail.join(', ')}`);
    } else if (op === 'press' && a[0] === 'Escape') { pressEscape(S);
    } else if (op === 'click' && a[0] === 'Open Layers Panel') { openLayers(S); await pause(200);
    } else if (op === 'read' && finding.reads[a[0]]?.zs) {
      add(a[0], JSON.stringify(zs()) === JSON.stringify(finding.reads[a[0]].zs), `oracle ${finding.reads[a[0]].zs}, ours ${zs()}`);
    } else if (op === 'read' && !finding.reads[a[0]] && a[1]?.zs) add(a[0], undefined, zs());
  }
}
