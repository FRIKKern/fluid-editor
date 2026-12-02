// The Custom ease's graph, under its ( x1, y1, x2, y2 ) box (ours, not read on the oracle): 120 by 120, the curve from 0,0 to
// 1,1 and a round handle on a thin line for each control point. A drag on a handle rewrites the box as it moves (x held to
// 0..1, y to -1..2, two places); its let go is the box's own change (editor.js), so one drag is one undo step, and Escape
// puts the box back. A focused handle moves 0.01 a key, 0.1 with Shift. Typing in the box moves the handles; a pasted
// cubic-bezier() or CSS ease name becomes its four numbers (ease-paste.js), stored on the box's change like typing.
// Copy CSS puts the curve on the clipboard as cubic-bezier(...) and changes nothing.
import { readEase, easeCss } from './ease-paste.js';
const SIZE = 120;
const BAD = 'Use four numbers, or cubic-bezier(...)', HELD = 'Held to x 0 to 1 and y -1 to 2';
let heldAt = null; // the curve a paste was held to: its note stays when the panel draws again
const X = (x) => (x * SIZE).toFixed(1), Y = (y) => ((1 - y) * SIZE).toFixed(1);
export const parseCustom = (s) => { const c = String(s ?? '0, 0, 1, 1').split(',').map(Number); return c.length === 4 && c.every(Number.isFinite) ? c : null; };
const show = (c) => c.join(', ');
const hold = (v, axis) => Math.min(axis ? 2 : 1, Math.max(axis ? -1 : 0, v)); // axis 0 is an x, 1 a y

const lines = ([x1, y1, x2, y2]) => `<rect width="${SIZE}" height="${SIZE}" rx="3" fill="#f2f2f2"/><path d="M0 ${SIZE}L${SIZE} 0" stroke="#d6d6d6" stroke-dasharray="2 3"/><path d="M0 ${SIZE}L${X(x1)} ${Y(y1)}M${SIZE} 0L${X(x2)} ${Y(y2)}" stroke="#9a9a9a"/><path d="M0 ${SIZE}C${X(x1)} ${Y(y1)} ${X(x2)} ${Y(y2)} ${SIZE} 0" stroke="#0e0e0e" stroke-width="2" stroke-linecap="round"/>`;
const at = (c, h) => `left:${X(c[h * 2])}px;top:${Y(c[h * 2 + 1])}px`;
export function easeGraphHtml(custom) {
  const c = parseCustom(custom) || [0, 0, 1, 1];
  return `<p class="an-cnote" role="status">${heldAt === show(c) ? HELD : ''}</p><div class="an-cgraph" data-c="${show(c)}"><svg width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" fill="none" aria-hidden="true">${lines(c)}</svg>${[0, 1].map((h) => `<button type="button" class="an-ch" data-ch="${h}" aria-label="${h ? 'Second' : 'First'} control point" style="${at(c, h)}"></button>`).join('')}<button type="button" class="an-ccopy">Copy CSS</button></div>`;
}
function paint(g, c) {
  g.dataset.c = show(c);
  g.querySelector('svg').innerHTML = lines(c);
  g.querySelectorAll('.an-ch').forEach((b) => { b.style.cssText = at(c, Number(b.dataset.ch)); });
}
const boxOf = (g) => g.closest('.an-editor')?.querySelector('input[data-afield="custom"]');
const numbersOf = (g, input) => parseCustom(input.value) || parseCustom(g.dataset.c) || [0, 0, 1, 1];
// The box's change stores it (one undo step) and draws the panel again: the focus comes back to the handle.
function store(input, h) {
  input.dispatchEvent(new Event('change', { bubbles: true }));
  document.querySelector(`.an-editor .an-ch[data-ch="${h}"]`)?.focus();
}

const STEP = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowDown: [1, -1], ArrowUp: [1, 1] };
if (typeof document !== 'undefined') {
  document.head.insertAdjacentHTML('beforeend', `<style>
.an-cgraph { position: relative; width: ${SIZE}px; height: ${SIZE}px; margin: 18px auto 18px; }
.an-cgraph svg { display: block; overflow: visible; }
.an-ch { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; padding: 0; box-sizing: border-box; border: 2px solid #0e0e0e; border-radius: 50%; background: #fff; cursor: grab; touch-action: none; }
.an-ch:focus-visible, .an-ch.is-drag { outline: 0; box-shadow: 0 0 0 3px rgba(14, 14, 14, 0.25); }
.an-ch.is-drag { cursor: grabbing; }
.an-ccopy { position: absolute; left: 100%; bottom: 0; margin-left: 10px; padding: 4px 8px; border: 1px solid #d6d6d6; border-radius: 3px; background: #fff; font: 500 12px "Helvetica Neue", Helvetica, Arial, sans-serif; color: #0e0e0e; white-space: nowrap; cursor: pointer; }
.an-cnote { margin: 6px 0 0; font: 12px "Helvetica Neue", Helvetica, Arial, sans-serif; color: #6b6b6b; }
.an-cnote:empty { display: none; }
.an-cbox input[aria-invalid="true"], .an-cnote.is-bad { color: #c4122f; }
</style>`);
  document.addEventListener('pointerdown', (e) => {
    const b = e.button === 0 && e.target.closest?.('.an-editor .an-ch'), g = b && b.closest('.an-cgraph'), input = g && boxOf(g);
    if (!input) return;
    e.preventDefault();
    b.focus();
    const h = Number(b.dataset.ch), was = input.value;
    let c = numbersOf(g, input);
    const move = (m) => {
      const r = g.querySelector('svg').getBoundingClientRect(), xy = [(m.clientX - r.left) / r.width, 1 - (m.clientY - r.top) / r.height];
      c = [...c];
      for (const k of [0, 1]) c[h * 2 + k] = hold(Math.round(xy[k] * 100) / 100, k);
      input.value = show(c);
      paint(g, c);
    };
    const end = (m) => {
      if (m.type === 'keydown' && m.key !== 'Escape') return;
      for (const [t, f] of on) window.removeEventListener(t, f, true);
      b.classList.remove('is-drag');
      if (m.type === 'pointerup') { if (input.value !== was) store(input, h); return; }
      if (m.type === 'keydown') { m.preventDefault(); m.stopImmediatePropagation(); }
      input.value = was;
      paint(g, numbersOf(g, input));
    };
    b.classList.add('is-drag');
    try { b.setPointerCapture(e.pointerId); } catch {}
    const on = [['pointermove', move], ['pointerup', end], ['pointercancel', end], ['keydown', end]];
    for (const [t, f] of on) window.addEventListener(t, f, true);
  });
  // A key on a handle is the handle's: it doesn't move the block (onKey, editor.js).
  document.addEventListener('keydown', (e) => {
    const b = e.target.closest?.('.an-editor .an-ch'), s = b && !e.metaKey && !e.ctrlKey && !e.altKey && STEP[e.key], g = s && b.closest('.an-cgraph'), input = g && boxOf(g);
    if (!input) return;
    e.preventDefault(); e.stopPropagation();
    const h = Number(b.dataset.ch), c = [...numbersOf(g, input)], k = h * 2 + s[0];
    c[k] = hold(Number((c[k] + s[1] * (e.shiftKey ? 0.1 : 0.01)).toFixed(3)), s[0]);
    input.value = show(c);
    paint(g, c);
    store(input, h);
  }, true);
  document.addEventListener('input', (e) => {
    const input = e.target.closest?.('.an-editor input[data-afield="custom"]'), ed = input?.closest('.an-editor'), g = ed?.querySelector('.an-cgraph');
    if (!g) return;
    const r = readEase(input.value), note = ed.querySelector('.an-cnote');
    if (r && (r.held || !parseCustom(input.value))) input.value = show(r.c); // a paste becomes four numbers; plain typing is left as typed
    if (r) paint(g, r.c);
    heldAt = r?.held ? show(r.c) : null;
    if (r) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', 'true');
    if (note) { note.textContent = !r ? BAD : r.held ? HELD : ''; note.classList.toggle('is-bad', !r); }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('.an-editor .an-ccopy'), g = b?.closest('.an-cgraph');
    if (!g) return;
    const text = easeCss(parseCustom(g.dataset.c) || [0, 0, 1, 1]), said = (t) => { b.textContent = t; setTimeout(() => { b.textContent = 'Copy CSS'; }, 1500); };
    const old = () => { const put = (c) => { c.clipboardData?.setData('text/plain', text); c.preventDefault(); }; document.addEventListener('copy', put, { once: true }); const ok = document.execCommand?.('copy'); document.removeEventListener('copy', put); return ok; };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => said('Copied'), () => said(old() ? 'Copied' : 'Copy failed'));
    else said(old() ? 'Copied' : 'Copy failed');
  });
}
