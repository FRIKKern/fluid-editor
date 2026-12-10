// The feel scorecard: our editor's own feel, measured the same way every time, so a new editor can be held to it.
//   UNDO-1  every trace's gesture adds one undo step; one Cmd+Z gives the trace's afterUndo, Cmd+Shift+Z its after.
//   KEY-1   every drag or resize trace's end state is reached from before by arrow keys alone (Arrow moves, Cmd+Arrow
//           the end edges, Cmd+Shift+Arrow the start edges). A trace whose target ends where it began is trivial, apart.
//   LAT-1   frames missed per pointer move during a drag, at 4x CPU on a page of about 200 blocks (the demo repeated).
//   LAT-2   frames missed per keystroke in a Text there.
// Frames missed: the input's frame and the frame that paints its change, counted on the display's own frame clock
// (rAF timestamps in the canvas); missed = present - input - 1, at least 0. p95 and p99 per gesture kind.
// Local headless Chrome (CDP_PORT, default 9333) and our dev server (npm run dev); never the oracle.
// Usage: node scripts/feel-scorecard.mjs [--out feel-scorecard.json] [--traces traces/] [--url http://127.0.0.1:5178/index.html?replay]
// Exits 1 when the traces folder holds none, when a law measured nothing, or when a law fails.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffStates } from './lib/trace.mjs';
import { modelFor } from './lib/trace-model.mjs';
import { startChrome, stopOwnedChrome } from './lib/chrome.mjs';
import { throttleCpu } from './lib/cpu-throttle.mjs';
import { BASE } from './lib/base.mjs';
import { DEMO } from '../app/src/demo-data.js';

const args = process.argv.slice(2), opts = {};
const refuse = (why) => { console.error(`feel-scorecard refused, nothing ran: ${why}`); process.exit(2); };
for (let i = 0; i < args.length; i++) {
  if (!['--out', '--traces', '--url'].includes(args[i])) refuse(`unknown argument ${args[i]}; known: --out, --traces, --url`);
  const v = args[i + 1];
  if (!v || v.startsWith('--')) refuse(`${args[i]} needs a value`);
  opts[args[i++].slice(2)] = v;
}
const root = fileURLToPath(new URL('..', import.meta.url));
const dir = resolve(opts.traces || `${root}traces`);
const traces = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
if (!traces.length) { console.error(`feel-scorecard: no trace in ${dir}, nothing to measure`); process.exit(1); }
const url = opts.url || `${BASE}/index.html?replay`;
if (!(await fetch(url).then((r) => r.ok, () => false))) refuse(`our dev server does not answer at ${url}; start it with npm run dev`);
const port = Number(process.env.CDP_PORT || 9333);
const pid = await startChrome(port);

// One DevTools session for the whole run: the viewport and the CPU throttle hold only while their session is open.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = list.find((t) => t.type === 'page' && !t.url.startsWith('chrome://')) || await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  // Leaving an edited page asks "Leave site?"; going on discards the edits, it never saves.
  if (msg.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
};
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq, timer = setTimeout(() => { pending.delete(id); rej(new Error(`${method} had no answer in 60 s`)); }, 60000);
  pending.set(id, (msg) => { clearTimeout(timer); msg.error ? rej(new Error(`${method}: ${msg.error.message}`)) : res(msg.result); });
  ws.send(JSON.stringify({ id, method, params }));
});
const ev = async (js) => {
  const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`in page: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
  return r.result.value;
};
await send('Page.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });

// Open the editor with the site frame exactly `width` wide (as replay.mjs: the viewport can land a pixel off).
async function open(width) {
  for (let k = 0, w = width; k < 5; k++) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 1000, deviceScaleFactor: 1, mobile: false });
    // The page before keeps its fe until the new one commits, so it is marked first and never read as booted.
    if (k === 0) { await ev('window.__feelOld = true').catch(() => {}); await send('Page.navigate', { url }); }
    for (let end = Date.now() + 20000; !(await ev('!window.__feelOld && !!window.fe && !!document.getElementById("site-frame")?.contentDocument?.body').catch(() => false)); await sleep(200)) if (Date.now() > end) throw new Error('the editor did not boot');
    const got = await ev('document.getElementById("site-frame").clientWidth');
    if (got === width) return;
    w += width - got;
    await sleep(300);
  }
  throw new Error(`the site frame never came to ${width}px`);
}
const FRAME = `const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;`;
const fonts = () => ev(`(async () => { ${FRAME} await d.fonts.ready; await d.fonts.load('400 16px Poppins'); await new Promise((r) => setTimeout(r, 300)); return true; })()`);

// The section's state in Gate C's shape (scripts/replay.mjs READ), for diffStates.
const READ = (sid) => `(() => {
  const all = fe.model.sections, s = all.find((x) => x.id === ${JSON.stringify(sid)}), blocks = {}, dupes = [], others = [], sections = [];
  for (const b of s.blocks) { if (Object.hasOwn(blocks, b.id)) dupes.push(b.id); blocks[b.id] = { area: b.layout[fe.bp].area, z: b.layout[fe.bp].z }; }
  for (const o of all) if (o !== s) { sections.push(o.id); for (const b of o.blocks) for (const k of [b, ...(b.children || [])]) others.push(o.id + '/' + k.id); }
  return { rows: s.rows[fe.bp], blocks, dupes, others, sections };
})()`;
// A press on the block, Shift to add it to the selection; a recorded view puts it at the trace's height.
const SELECT = (id, shift, view) => `(() => { ${FRAME}
  const b = d.querySelector('.fe-block[data-block-id=${JSON.stringify(id)}]');
  ${view === 'keep' ? '' : view ? `W.scrollTo(0, W.scrollY + b.getBoundingClientRect().top - ${view.blockTop});` : `b.scrollIntoView({ block: 'center' });`}
  const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, pointerId: 1, isPrimary: true, shiftKey: ${shift} };
  b.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, buttons: 1 }));
  d.documentElement.dispatchEvent(new W.PointerEvent('pointerup', { ...o, buttons: 0 }));
  return true;
})()`;
// The recorder's drag (replay.mjs POINTER): 12 moves 25 ms apart, held 700 ms, then let go.
const POINTER = (sid, g) => `(async () => { ${FRAME}
  const m = fe.measure(${JSON.stringify(sid)}), dx = ${g.by?.cols || 0} * (m.colStart[2] - m.colStart[1]), dy = ${g.by?.rows || 0} * m.pitch;
  const el = ${g.kind === 'resize' ? `d.querySelector('.fe-handle[data-dir="${g.handle}"]')` : `d.querySelector('.fe-block[data-block-id=${JSON.stringify(g.target)}]')`};
  if (!el) throw new Error('nothing to press for ${g.kind} ${g.target}');
  const q = el.getBoundingClientRect(), fx = ${g.kind === 'resize' ? 0.5 : (g.grab?.[0] ?? 0.5)}, fy = ${g.kind === 'resize' ? 0.5 : (g.grab?.[1] ?? 0.5)};
  const x = q.left + q.width * fx, y = q.top + q.height * fy, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, shiftKey: ${!!g.shift}, altKey: ${!!g.alt} };
  el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, clientX: x, clientY: y, buttons: 1 }));
  for (let k = 1; k <= 12; k++) { d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x + dx * k / 12, clientY: y + dy * k / 12, buttons: 1 })); await sleep(25); }
  await sleep(700);
  d.dispatchEvent(new W.PointerEvent('pointerup', { ...o, clientX: x + dx, clientY: y + dy, buttons: 0 }));
  return true;
})()`;
const KEY = ({ key, meta = false, shift = false }) => `(() => { ${FRAME}
  d.dispatchEvent(new W.KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, code: ${JSON.stringify(key.length === 1 ? `Key${key.toUpperCase()}` : key)}, metaKey: ${meta}, shiftKey: ${shift}, bubbles: true, cancelable: true }));
  return true;
})()`;
const BUTTONS = { 'Move Forward': 'z+', 'Move Backward': 'z-', 'Move Up': 'up', 'Move Down': 'down',
  ...Object.fromEntries([['Left', 'left'], ['Right', 'right'], ['Horizontal Center', 'hcenter'], ['Top', 'top'], ['Vertical Center', 'vcenter'], ['Bottom', 'bottom']]
    .map(([l, k]) => [`Align Group>Align ${l}`, ['align-menu', `align:${k}`]])) };

// The trace's section alone, at its frame width and layout, fonts in, the target (and any `also`) selected.
async function load(t) {
  await open(t.oracle.frameWidth);
  await ev(`fe.load(${JSON.stringify(modelFor(t))})`);
  if (t.view) await ev(`(() => { ${FRAME} d.body.style.padding = '1000px 0'; return true; })()`);
  if (t.layout !== 'desktop') await ev(`fe.setBp(${JSON.stringify(t.layout)}), true`);
  await fonts();
  await ev(SELECT(t.gesture.target, false, t.view));
  for (const id of t.gesture.also || []) await ev(SELECT(id, true, t.view ? 'keep' : null));
}
async function perform(t) {
  const g = t.gesture;
  if (g.kind === 'key') for (const key of g.keys) { await ev(KEY({ key })); await sleep(200); }
  else if (g.kind === 'drag' || g.kind === 'resize') { await ev(POINTER(t.section.id, g)); await sleep(400); }
  else {
    const sel = BUTTONS[g.button];
    if (!sel) throw new Error(`no button in our editor for "${g.button}"`);
    for (const one of [].concat(sel)) await ev(`(() => { const b = document.querySelector('#block-toolbar [data-tb="${one}"]'); if (!b) throw new Error('no button ${one}'); b.click(); return true; })()`);
    await sleep(300);
  }
}

// The keys that carry an area to another: plain arrows when the size holds, else the edges one by one; an end edge
// that moves out goes first, so the start edge has room to follow it.
function keyPath([r0, c0, r1, c1], [R0, C0, R1, C1]) {
  const rep = (n, pos, neg, mods) => Array.from({ length: Math.abs(n) }, () => ({ key: n > 0 ? pos : neg, ...mods }));
  if (R1 - R0 === r1 - r0 && C1 - C0 === c1 - c0) return [...rep(C0 - c0, 'ArrowRight', 'ArrowLeft', {}), ...rep(R0 - r0, 'ArrowDown', 'ArrowUp', {})];
  const end = [...rep(C1 - c1, 'ArrowRight', 'ArrowLeft', { meta: true }), ...rep(R1 - r1, 'ArrowDown', 'ArrowUp', { meta: true })];
  const start = [...rep(C0 - c0, 'ArrowRight', 'ArrowLeft', { meta: true, shift: true }), ...rep(R0 - r0, 'ArrowDown', 'ArrowUp', { meta: true, shift: true })];
  return R1 > r1 || C1 > c1 ? [...end, ...start] : [...start, ...end];
}
const pct = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.max(0, Math.ceil(q * s.length) - 1)] : null; };

// UNDO-1
const undo = [];
for (const t of traces) {
  await load(t);
  const d0 = await ev('fe.undoDepth');
  await perform(t);
  const steps = (await ev('fe.undoDepth')) - d0;
  await ev(KEY({ key: 'z', meta: true })); await sleep(200);
  const u = diffStates(t.undo.afterUndo, await ev(READ(t.section.id)));
  await ev(KEY({ key: 'z', meta: true, shift: true })); await sleep(200);
  const r = diffStates(t.after, await ev(READ(t.section.id)));
  const why = [...(steps === 1 ? [] : [`${steps} undo steps`]), ...u.map((x) => `undo: ${x}`), ...r.map((x) => `redo: ${x}`)];
  undo.push({ trace: t.id, pass: !why.length, why });
}

// KEY-1
const keys = [], trivial = [];
for (const t of traces.filter((x) => x.gesture.kind === 'drag' || x.gesture.kind === 'resize')) {
  const from = t.before.blocks[t.gesture.target].area, to = t.after.blocks[t.gesture.target]?.area;
  if (!to || from.join('/') === to.join('/')) { trivial.push(t.id); continue; }
  await load(t);
  const path = keyPath(from, to);
  for (const k of path) { await ev(KEY(k)); await sleep(80); }
  const why = diffStates(t.after, await ev(READ(t.section.id)));
  keys.push({ trace: t.id, keys: path.map((k) => `${k.meta ? 'Cmd+' : ''}${k.shift ? 'Shift+' : ''}${k.key}`).join(' '), pass: !why.length, why });
}

// LAT-1 and LAT-2: the demo's sections again and again, each copy with new ids, until about 200 blocks.
const sections = [];
for (let k = 0; sections.reduce((n, s) => n + s.blocks.length, 0) < 200; k++) {
  for (const s of DEMO.sections) {
    const c = JSON.parse(JSON.stringify(s));
    sections.push({ ...c, id: `${s.id}-f${k}`, blocks: c.blocks.map((b) => ({ ...b, id: `${b.id}-f${k}`, ...(b.children && { children: b.children.map((x) => ({ ...x, id: `${x.id}-f${k}` })) }) })) });
  }
}
const blockCount = sections.reduce((n, s) => n + s.blocks.length, 0);
// The probe in the canvas: each trusted input's timestamp waits until something in the canvas changes after it; the
// next frame paints that change. Frames are counted on the rAF clock, its interval measured, never assumed.
const PROBE = (type) => `(async () => { ${FRAME}
  const ts = []; for (let k = 0; k < 12; k++) ts.push(await new Promise((r) => W.requestAnimationFrame(r)));
  const gaps = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b), F = gaps[gaps.length >> 1], base = ts[ts.length - 1];
  const at = (t) => Math.floor((t - base) / F), p = W.__feel = { F, inputs: [], batch: [], missed: [], raf: 0 };
  p.on = (e) => { if (e.isTrusted) p.inputs.push(e.timeStamp); };
  d.addEventListener(${JSON.stringify(type)}, p.on, true);
  p.mo = new W.MutationObserver(() => {
    if (!p.inputs.length) return;
    p.batch.push(...p.inputs.splice(0));
    if (!p.raf) p.raf = W.requestAnimationFrame((now) => { p.raf = 0; for (const t of p.batch.splice(0)) p.missed.push(Math.max(0, at(now) - at(t) - 1)); });
  });
  p.mo.observe(d, { subtree: true, childList: true, attributes: true, characterData: true });
  return F;
})()`;
const STOP = (type) => `(async () => { ${FRAME} const p = W.__feel; await new Promise((r) => W.requestAnimationFrame(() => W.requestAnimationFrame(r)));
  p.mo.disconnect(); d.removeEventListener(${JSON.stringify(type)}, p.on, true); return p.missed; })()`;
// pick: the first wanted block from the middle section on. centre: scroll a block to the middle of the canvas, its point in page coordinates.
const pick = (want) => {
  for (const s of [...sections.slice(sections.length >> 1), ...sections]) { const b = s.blocks.find(want); if (b) return { sid: s.id, bid: b.id }; }
  throw new Error('the demo has no block to measure');
};
const centre = ({ bid }) => ev(`(() => { ${FRAME} const b = d.querySelector('.fe-block[data-block-id=${JSON.stringify(bid)}]');
  b.scrollIntoView({ block: 'center' }); const q = f.getBoundingClientRect(), r = b.getBoundingClientRect();
  return { x: q.left + r.left + r.width / 2, y: q.top + r.top + Math.min(r.height / 2, 40) }; })()`);
async function bigPage() {
  await open(1600);
  await ev(`fe.load(${JSON.stringify({ ...DEMO, sections })})`);
  await fonts();
}

await bigPage();
const throttle = await throttleCpu(`cdp:${port}`, 4);
// LAT-1: three real mouse drags of a non-Text block, 40 moves each, over and back.
const dragged = pick((b) => b.type !== 'text');
const mouse = (type, x, y, buttons) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
let drag = [];
for (let rep = 0; rep < 3; rep++) {
  await ev(`fe.select(${JSON.stringify(dragged.sid)}, ${JSON.stringify(dragged.bid)})`);
  const { x, y } = await centre(dragged), dir = rep % 2 ? -1 : 1;
  await ev(PROBE('pointermove'));
  await mouse('mousePressed', x, y, 1);
  for (let k = 1; k <= 40; k++) { await mouse('mouseMoved', x + dir * k * 6, y + dir * k * 2, 1); await sleep(16); }
  await sleep(700);
  await mouse('mouseReleased', x + dir * 240, y + dir * 80, 0);
  drag = drag.concat(await ev(STOP('pointermove')));
  await sleep(500);
}
// LAT-2: 60 real keystrokes typed into a Text.
const typed = pick((b) => b.type === 'text');
await ev(`fe.select(null, null)`);
await centre(typed);
if (!(await ev(`fe.edit(${JSON.stringify(typed.sid)}, ${JSON.stringify(typed.bid)})`))) throw new Error(`${typed.bid} would not open for typing`);
await ev(PROBE('keydown'));
for (let k = 0; k < 60; k++) {
  const ch = 'feel'[k % 4];
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, code: `Key${ch.toUpperCase()}`, text: ch, windowsVirtualKeyCode: ch.toUpperCase().charCodeAt(0) });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code: `Key${ch.toUpperCase()}`, windowsVirtualKeyCode: ch.toUpperCase().charCodeAt(0) });
  await sleep(30);
}
const typing = await ev(STOP('keydown'));
await ev('fe.finishEdit()');
const held = await throttle.check();
await throttle.close();
ws.close();
await stopOwnedChrome(port, pid);

// The scorecard.
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const LAT = { p95: 1, p99: 2 };
const lat = (law, xs, what) => {
  const value = { p95: pct(xs, 0.95), p99: pct(xs, 0.99) };
  return { law, value, n: xs.length, threshold: LAT, pass: held && xs.length > 0 && value.p95 <= LAT.p95 && value.p99 <= LAT.p99,
    method: `frames missed per ${what} at 4x CPU (Emulation.setCPUThrottlingRate${held ? '' : ', lost before the end'}) on a ${blockCount}-block page, desktop 1600px: the input's trusted event timestamp and the rAF frame after the first canvas change it caused, on the rAF clock; missed = present - input - 1, at least 0` };
};
const okUndo = undo.filter((r) => r.pass).length, okKeys = keys.filter((r) => r.pass).length;
const card = [
  { law: 'UNDO-1', value: `${okUndo}/${undo.length}`, n: undo.length, threshold: 'every trace', pass: okUndo === undo.length,
    method: 'per trace: the gesture adds one fe.undoDepth step; one Cmd+Z reads as undo.afterUndo, Cmd+Shift+Z as after (diffStates)', failures: undo.filter((r) => !r.pass) },
  { law: 'KEY-1', value: `${okKeys}/${keys.length}`, n: keys.length, threshold: 'every non-trivial pointer trace', pass: keys.length > 0 && okKeys === keys.length,
    method: 'per drag or resize trace, from before: Arrow, Cmd+Arrow (end edges) and Cmd+Shift+Arrow (start edges) for the target\'s area delta, then diffStates with after', trivial, failures: keys.filter((r) => !r.pass) },
  lat('LAT-1', drag, 'pointer move during a drag'),
  lat('LAT-2', typing, 'keystroke in a Text'),
].map((row) => ({ ...row, commit }));
const out = resolve(opts.out || `${root}feel-scorecard.json`);
writeFileSync(out, JSON.stringify({ measured: new Date().toISOString(), commit, laws: card }, null, 2) + '\n');
for (const r of card) {
  const v = typeof r.value === 'string' ? r.value : `p95 ${r.value.p95} p99 ${r.value.p99} frames missed`;
  console.log(`${r.law} ${v} n=${r.n} ${r.pass ? 'pass' : 'FAIL'}${r.trivial?.length ? ` (${r.trivial.length} trivial: ${r.trivial.join(', ')})` : ''}`);
  for (const f of r.failures || []) console.log(`  ${f.trace}: ${f.why.join('; ')}`);
}
console.log(`wrote ${out}`);
if (card.some((r) => !r.n || !r.pass)) process.exitCode = 1;
