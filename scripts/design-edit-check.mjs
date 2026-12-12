// T15: set each value the DESIGN probe set on the oracle (parity/findings/DESIGN.json) in our
// editor's Edit > Design group, on the same block, and compare the computed styles the oracle
// changed: opacity, transform, backdrop filter, block background. Writes
// parity/design-edit-check.json. Usage: npm run design-edit-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, requireSameEngine } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
const CASES = 15; // the rows design-edit-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/DESIGN.json', import.meta.url)));
requireSameEngine(S, 'design-edit-check', F);
const KEY = { Opacity: 'opacity', Rotate: 'rotate', '#9': 'sx', '#10': 'sy', '#11': 'tx', '#12': 'ty', '#13': 'kx', '#14': 'ky', Background: 'background', Blur: 'blur' };
ensureVisible(S);
viewport(S, 1600, 1000);
const [si, bi] = F.block;
let pass = 0, total = 0;
const results = [];
for (const [label, c] of Object.entries(F.changes)) {
  if (!c.diff) continue;
  goto(S, `${BASE}/index.html`); await pause(1200);
  evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(2000);
  const k = KEY[label];
  const r = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const s = fe.model.sections[${si}]; const bid = [...d.querySelectorAll('section[data-section-id="' + s.id + '"] .fe-block')].map((e) => e.dataset.blockId)[${bi}];
    fe.select(s.id, bid); await sleep(150);
    document.querySelector('#block-toolbar button[data-tb="edit"]').click(); await sleep(150);
    const input = document.querySelector('#block-panel input[data-design="${k}"]');
    if (input.type === 'checkbox') input.checked = true; else input.value = ${JSON.stringify(c.set)};
    input.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250);
    const el = d.querySelector('.fe-block[data-block-id="' + bid + '"]'); const cs = W.getComputedStyle(el);
    return JSON.stringify({ opacity: cs.opacity, transform: cs.transform, backdrop: cs.backdropFilter, bg: W.getComputedStyle(el.querySelector('.sqs-block')).backgroundColor }); })()`);
  const want = c.diff.find((x) => x.el === 'fe-block') || {};
  const wantBg = c.diff.find((x) => x.bg)?.bg;
  const checks = [];
  if (want.opacity) checks.push(['opacity', want.opacity, r.opacity]);
  if (want.transform) checks.push(['transform', want.transform, r.transform]);
  if (want.backdrop) checks.push(['backdrop', want.backdrop, r.backdrop]);
  if (wantBg) checks.push(['background', wantBg, r.bg]);
  for (const [what, a, b] of checks) {
    total++;
    const ok = a === b;
    if (ok) pass++;
    results.push({ label, what, oracle: a, ours: b, ok });
    console.log(`${label.padEnd(10)} ${what.padEnd(10)} ${ok ? 'match' : `DIFF oracle ${a} ours ${b}`}`);
  }
}
// The Rotate dial (ours, rotate-dial.js): on a Text block, a drag of its mark from 12 to 3 o'clock is 90° on the field and
// the block, one undo step; Shift snaps a drag to about 50° to 45°; a double-click puts it back to 0°.
{
  goto(S, `${BASE}/index.html`); await pause(1200);
  evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(2000);
  const r = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const s = fe.model.sections.find((x) => x.blocks?.some((b) => b.type === 'text')); const bid = s.blocks.find((b) => b.type === 'text').id;
    fe.select(s.id, bid); await sleep(150);
    document.querySelector('#block-toolbar button[data-tb="edit"]').click(); await sleep(150);
    document.querySelector('#block-panel [data-btab="Design"]')?.click(); await sleep(150);
    const dial = () => document.querySelector('#block-panel [data-rotate-dial]'), field = () => document.querySelector('#block-panel input[data-design="rotate"]').value;
    const turned = () => { const t = W.getComputedStyle(d.querySelector('.fe-block[data-block-id="' + bid + '"]')).transform; if (t === 'none') return 0; const [a, b] = t.match(/-?[\\d.]+(?:e-?\\d+)?/g).map(Number); return Math.round(Math.atan2(b, a) * 180 / Math.PI); };
    const ev = (el, type, x, y, shift) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, shiftKey: !!shift }));
    const drag = async (deg, shift) => { const el = dial(); el.scrollIntoView({ block: 'center' }); await sleep(80); const q = el.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2, R = 12, rad = deg * Math.PI / 180, x = cx + R * Math.sin(rad), y = cy - R * Math.cos(rad);
      ev(el, 'pointerdown', cx, cy - R); await sleep(30); ev(el, 'pointermove', (cx + x) / 2, (cy - R + y) / 2, shift); await sleep(30); ev(el, 'pointermove', x, y, shift); await sleep(80);
      const live = [field(), turned()]; ev(el, 'pointerup', x, y, shift); await sleep(250); return live; };
    const depth0 = fe.undoDepth, out = {};
    out.live = await drag(90); out.quarter = [field(), turned(), fe.undoDepth - depth0];
    fe.undo(); await sleep(250); out.undone = [field(), turned()];
    await drag(50, true); out.snapped = [field(), turned()];
    dial().dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })); await sleep(250); out.zero = [field(), turned()];
    return JSON.stringify(out); })()`);
  const cases = [
    ['live while held', JSON.stringify(r.live), JSON.stringify(['90°', 90])],
    ['quarter turn, one step', JSON.stringify(r.quarter), JSON.stringify(['90°', 90, 1])],
    ['one undo', JSON.stringify(r.undone), JSON.stringify(['0°', 0])],
    ['Shift snaps 50 to 45', JSON.stringify(r.snapped), JSON.stringify(['45°', 45])],
    ['double-click to 0', JSON.stringify(r.zero), JSON.stringify(['0°', 0])],
  ];
  for (const [what, ours, want] of cases) {
    total++;
    const ok = ours === want;
    if (ok) pass++;
    results.push({ label: 'rotate dial', what, oracle: want, ours, ok });
    console.log(`${'rotate dial'.padEnd(10)} ${what.padEnd(24)} ${ok ? 'match' : `DIFF want ${want} ours ${ours}`}`);
  }
}
console.log(`Block design: ${pass} of ${total} styles match`);
writeFileSync(new URL('../parity/design-edit-check.json', import.meta.url), JSON.stringify({ check: 'block design in the editor', pass, total, results }, null, 2) + '\n');
process.exit(total && pass === total ? 0 : 1);
