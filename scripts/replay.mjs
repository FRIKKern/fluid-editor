// H7 and Gate C: replay every trace in our editor through cmux and compare the
// end state with the oracle's. Writes parity/gate-c.json.
// Usage: FLUID_SURFACE=<ref> node scripts/replay.mjs [--surface <ref> (default FLUID_SURFACE)] [--url http://127.0.0.1:5178/index.html?replay] [trace ids…]
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, waitFor, goto, viewport, resetViewport, pause } from './lib/cmux.mjs';
import { ensureVisible } from './lib/cmux.mjs';
import { diffStates } from './lib/trace.mjs';
import { modelFor } from './lib/trace-model.mjs';
import { BASE } from './lib/base.mjs';
import { tracesSha, traceFiles } from './lib/gate-c.mjs';
const GATE_C_CASES = 23; // the rows gate-c runs: scripts/lib/cases-count.mjs

// Arguments are checked before any browser call: surface refs change between sessions, so there is no default
// surface, and a misspelt flag or a flag with no value is refused instead of being read as a trace id or skipped.
const args = process.argv.slice(2);
const refuse = (why) => { console.error(`replay refused, nothing ran: ${why}`); process.exit(2); };
const opts = {}, only = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith('--')) { only.push(a); continue; }
  if (a !== '--surface' && a !== '--url') refuse(`unknown flag ${a}; known: --surface, --url`);
  const v = args[++i];
  if (!v || v.startsWith('--')) refuse(`${a} needs a value`);
  opts[a.slice(2)] = v;
}
const surface = opts.surface || process.env.FLUID_SURFACE;
if (!surface) refuse('set FLUID_SURFACE (eval "$(node scripts/surfaces.mjs)") or pass --surface.');
const url = opts.url || `${BASE}/index.html?replay`;
const dir = new URL('../traces/', import.meta.url);
const traces = traceFiles(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'))).filter((t) => !only.length || only.includes(t.id));
// A misspelt id would be dropped silently and the run would pass on the rest, so every given id must name a trace.
const unknown = only.filter((id) => !traces.some((t) => t.id === id));
if (unknown.length) {
  console.error(`replay: no trace in traces/ for ${unknown.join(', ')}`);
  process.exit(1);
}

const READ = (sid) => `(() => {
  const all = fe.model.sections, s = all.find((x) => x.id === '${sid}');
  const blocks = {}, dupes = [];
  // Blocks are keyed by id, so a second block with an id already read is named in dupes, not folded into the first.
  for (const b of s.blocks) {
    if (Object.hasOwn(blocks, b.id)) dupes.push(b.id);
    blocks[b.id] = { area: b.layout[fe.bp].area, z: b.layout[fe.bp].z };
  }
  // The trace loads its section alone (lib/trace-model.mjs), so any other section is a stray the gesture left, with
  // or without blocks: each one is named in sections, and each block in it in others.
  const others = [], sections = [];
  for (const o of all) if (o !== s) {
    sections.push(o.id);
    for (const b of o.blocks) for (const k of [b, ...(b.children || [])]) others.push(o.id + '/' + k.id);
  }
  return JSON.stringify({ rows: s.rows[fe.bp], blocks, dupes, others, sections });
})()`;

// A trace with a recorded view puts the target at the same height in the canvas window as on
// the oracle; older traces center it.
const SELECT = (id, shift = false, view = null) => `(() => {
  const f = document.getElementById('site-frame'); const d = f.contentDocument; const W = f.contentWindow;
  const b = d.querySelector('.fe-block[data-block-id="${id}"]');
  ${view === 'keep' ? '' : view ? `W.scrollTo(0, W.scrollY + b.getBoundingClientRect().top - ${view.blockTop});` : `b.scrollIntoView({ block: 'center' });`}
  const r = b.getBoundingClientRect();
  const o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, pointerId: 1, isPrimary: true, shiftKey: ${shift} };
  b.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, buttons: 1 }));
  d.documentElement.dispatchEvent(new W.PointerEvent('pointerup', { ...o, buttons: 0 }));
  return JSON.stringify(true);
})()`;

// A drag of the block, or of one of our resize handles, by whole or fractional grid units.
const POINTER = (sid, g) => `(async () => {
  const f = document.getElementById('site-frame'); const d = f.contentDocument; const W = f.contentWindow;
  const m = fe.measure('${sid}');
  const colPitch = m.colStart[2] - m.colStart[1];
  const dx = ${g.by?.cols || 0} * colPitch, dy = ${g.by?.rows || 0} * m.pitch;
  const b = d.querySelector('.fe-block[data-block-id="${g.target}"]');
  const el = ${g.kind === 'resize' ? `d.querySelector('.fe-handle[data-dir="${g.handle}"]')` : 'b'};
  if (!el) return JSON.stringify('no element');
  const q = el.getBoundingClientRect();
  const fx = ${g.kind === 'resize' ? 0.5 : (g.grab?.[0] ?? 0.5)}, fy = ${g.kind === 'resize' ? 0.5 : (g.grab?.[1] ?? 0.5)};
  const x = q.left + q.width * fx, y = q.top + q.height * fy;
  const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, shiftKey: ${!!g.shift}, altKey: ${!!g.alt} };
  el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, clientX: x, clientY: y, buttons: 1 }));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // The recorder's timing (scripts/oracle/ui.mjs hold): 12 moves 25ms apart, then the pointer
  // stays put for at least 500ms before release, long enough for auto-scroll to finish (G7).
  for (let k = 1; k <= 12; k++) { d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x + dx * k / 12, clientY: y + dy * k / 12, buttons: 1 })); await sleep(25); }
  await sleep(700);
  d.dispatchEvent(new W.PointerEvent('pointerup', { ...o, clientX: x + dx, clientY: y + dy, buttons: 0 }));
  return JSON.stringify(true);
})()`;

const KEY = (key) => `(() => {
  const f = document.getElementById('site-frame');
  f.contentDocument.dispatchEvent(new f.contentWindow.KeyboardEvent('keydown', { key: '${key}', bubbles: true, cancelable: true }));
  return JSON.stringify(true);
})()`;

if (ensureVisible(surface)) console.log(`${surface} was hidden; moved it to its own pane`);
const results = [];
for (const t of traces) {
  ensureVisible(surface);
  viewport(surface, t.oracle.frameWidth, 1000);
  goto(surface, url);
  waitFor(surface, `(() => !!window.fe)()`, 20);
  // Viewport emulation in a small pane can land a pixel off; nudge until exact.
  let w = t.oracle.frameWidth;
  for (let k = 0; k < 4; k++) {
    const got = evalJs(surface, `(() => JSON.stringify(document.getElementById('site-frame').clientWidth))()`);
    if (got === t.oracle.frameWidth) break;
    w += t.oracle.frameWidth - got;
    viewport(surface, w, 1000);
    await pause(400);
  }
  waitFor(surface, `(() => document.getElementById('site-frame').clientWidth === ${t.oracle.frameWidth})()`, 10);
  evalJs(surface, `JSON.stringify(fe.load(${JSON.stringify(modelFor(t))}))`);
  // A trace with a recorded view needs room to scroll the target to its recorded height.
  if (t.view) evalJs(surface, `(() => { document.getElementById('site-frame').contentDocument.body.style.padding = '1000px 0'; return 'true'; })()`);
  if (t.layout !== 'desktop') evalJs(surface, `(() => { fe.setBp('${t.layout}'); return 'true'; })()`);
  // Text height decides row stretch, so wait until the canvas has its fonts.
  const fonts = evalJs(surface, `(async () => { const d = document.getElementById('site-frame').contentDocument; await d.fonts.ready; await d.fonts.load('400 16px Poppins'); await d.fonts.load('500 16px Poppins'); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify(d.fonts.check('400 16px Poppins')); })()`);
  if (fonts !== true) throw new Error('Poppins did not load in the editor canvas');
  // The canvas gets the oracle's height as well as its width: the recorded view's, else 945 (the oracle's 1000-tall window
  // under its 55-px bar, as T0010 and T0016 recorded). Ours is 945 at 1600, but in a phone's 428-px window our bar stacks
  // (bar-fit.js, #2045) and the Desktop View note takes a strip (view-fit.js), so a 1000-tall window left the canvas 755 tall.
  const frameH = t.view?.innerHeight ?? 945;
  for (let k = 0, h = 1000; k < 4; k++) {
    const got = evalJs(surface, `(() => JSON.stringify(document.getElementById('site-frame').contentWindow.innerHeight))()`);
    if (got === frameH) break;
    h += frameH - got;
    viewport(surface, w, h);
    await pause(400);
  }
  waitFor(surface, `(() => document.getElementById('site-frame').contentWindow.innerHeight === ${frameH} && document.getElementById('site-frame').clientWidth === ${t.oracle.frameWidth})()`, 10);
  const g = t.gesture;
  evalJs(surface, SELECT(g.target, false, t.view));
  if (only.length) console.log('  start', evalJs(surface, `(() => { const f = document.getElementById('site-frame'); const b = f.contentDocument.querySelector('.fe-block[data-block-id="${g.target}"]'); return JSON.stringify({ top: Math.round(b.getBoundingClientRect().top * 10) / 10, h: f.contentWindow.innerHeight, scrollY: f.contentWindow.scrollY }); })()`));
  // Shift-added blocks are selected where they are, so the target keeps its recorded place.
  for (const id of g.also || []) evalJs(surface, SELECT(id, true, t.view ? 'keep' : null));
  if (g.kind === 'key') {
    for (const k of g.keys || []) {
      evalJs(surface, KEY(k));
      await pause(200);
    }
  } else if (g.kind === 'drag' || g.kind === 'resize') {
    evalJs(surface, POINTER(t.section.id, g));
    await pause(400);
  } else if (g.kind === 'button') {
    // Our panel names: Bring forward (z+) and Send backward (z-).
    // Buttons are pressed on the floating block and group toolbars, as on the oracle.
    const map = { 'Move Forward': '#block-toolbar button[data-tb="z+"]', 'Move Backward': '#block-toolbar button[data-tb="z-"]', 'Move Up': '#block-toolbar button[data-tb="up"]', 'Move Down': '#block-toolbar button[data-tb="down"]',
      ...Object.fromEntries([['Left', 'left'], ['Right', 'right'], ['Horizontal Center', 'hcenter'], ['Top', 'top'], ['Vertical Center', 'vcenter'], ['Bottom', 'bottom']]
        .map(([l, k]) => [`Align Group>Align ${l}`, ['#block-toolbar [data-tb="align-menu"]', `#block-toolbar [data-tb="align:${k}"]`]])) };
    const sel = map[g.button];
    if (!sel) throw new Error(`no button in our editor for "${g.button}"`);
    // A button, or a menu button and then its item.
    for (const one of [].concat(sel)) evalJs(surface, `(() => { const b = document.querySelector(${JSON.stringify(one)}); if (!b) throw new Error('no button ' + ${JSON.stringify(one)}); b.click(); return 'true'; })()`);
    await pause(300);
  }
  const after = evalJs(surface, READ(t.section.id));
  const diffs = diffStates(t.after, after);
  let undoDiffs = null;
  if (t.undo?.afterUndo) {
    evalJs(surface, `(() => { fe.undo(); return 'true'; })()`);
    await pause(200);
    undoDiffs = diffStates(t.undo.afterUndo, evalJs(surface, READ(t.section.id)));
  }
  // A block the replay made (not in the trace) gets a new random id each run; name it by its kind, so two runs that
  // find the same compare equal (scripts/ci-count.mjs compares the whole file).
  const stable = (list) => list && list.map((d) => d.replace(/^([a-z]+)-[a-z0-9]{6,}: extra/, '$1 (made by the replay): extra'));
  results.push({ trace: t.id, pass: diffs.length === 0, diffs: stable(diffs), undoPass: undoDiffs ? undoDiffs.length === 0 : null, undoDiffs: stable(undoDiffs) || [] });
  console.log(`${diffs.length ? 'FAIL' : 'pass'} ${t.id}${diffs.length ? '\n  ' + diffs.join('\n  ') : ''}`);
  if (undoDiffs) console.log(`  undo: ${undoDiffs.length ? 'FAIL\n    ' + undoDiffs.join('\n    ') : 'pass'}`);
}
resetViewport(surface);

const pass = results.filter((r) => r.pass).length;
console.log(`Gate C, trace replay: ${pass} of ${results.length} traces match`);
// Replaying some traces by id is for debugging: it never replaces the gate's full result.
if (only.length) console.log('(a filtered run; parity/gate-c.json is unchanged)');
else {
  // The traces' hash lets scripts/check-gate-c.mjs tell a stored result from one for other traces (a stale file). No commit
  // or time goes in, so two runs that find the same compare equal (scripts/ci-count.mjs).
  writeFileSync(new URL('../parity/gate-c.json', import.meta.url), JSON.stringify({ gate: 'C', pass, total: results.length, results, inputs: { tracesSha: tracesSha() } }, null, 2) + '\n');
}
if (!results.length) {
  console.error('Gate C: no traces, nothing to replay');
  process.exitCode = 1;
}
// A failed trace or a failed undo fails the run, so a script reading the exit code never takes it as green.
const undoFailed = results.filter((r) => r.undoPass === false).length;
if (pass < results.length || undoFailed) {
  console.error(`Gate C failed: ${results.length - pass} of ${results.length} traces differ, ${undoFailed} undo${undoFailed === 1 ? '' : 's'} differ`);
  process.exitCode = 1;
}
