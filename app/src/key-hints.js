// Key hints (ours, not read on the oracle): Cmd (Ctrl off a Mac) held for 0.7 s on its own, with no text being written
// and no field focused, puts a small key label under every shown button that has a shortcut: the block and group
// toolbars' Duplicate, Remove and Move Forward and Backward, and the top bar's Undo, Redo, Preview and Save. Letting go,
// or any other key (which then does its own work as usual), takes them away. The keys come from the Keyboard Shortcuts
// sheet's rows, so the two always agree; the labels are aria-hidden, the buttons' own names and tips already say them.
import { SHORTCUTS, keysOf, isSheetOpen } from './shortcuts-sheet.js';

export const HOLD_MS = 700;
const MAC = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
const MOD = MAC ? 'Meta' : 'Control';
// Button → [the sheet row's name, which of its keys when the row has two ('Shift+↑ ↓')].
const BUTTONS = [
  ['#block-toolbar [data-tb="duplicate"], #block-toolbar [data-tb="gduplicate"]', 'Duplicate'],
  ['#block-toolbar [data-tb="remove"], #block-toolbar [data-tb="gremove"]', 'Delete'],
  ['#block-toolbar [data-tb="z+"]', 'One step forward or backward', 0],
  ['#block-toolbar [data-tb="z-"]', 'One step forward or backward', 1],
  ['#undo', 'Undo'], ['#redo', 'Redo'], ['#preview', 'Preview'], ['#save', 'Save'],
];
const SIGNS = MAC ? { Delete: '⌫' } : {};
// The label a sheet row gives: '⌘D' on a Mac, 'Ctrl+D' elsewhere; nth picks one of a row's spaced keys.
export function hintOf(label, nth, mac = MAC) {
  const row = SHORTCUTS.find((r) => r.label === label);
  if (!row) return null;
  const keys = keysOf(row.keys, mac).map((k) => SIGNS[k] ?? k);
  if (nth != null) keys[keys.length - 1] = keys[keys.length - 1].split(' ')[nth];
  return keys.join(mac ? '' : '+');
}

const layer = document.createElement('div');
layer.className = 'key-hints';
layer.setAttribute('aria-hidden', 'true');
layer.hidden = true;
Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '2147483000' });
document.body.append(layer);
const shown = (el) => el.getClientRects().length > 0 && !el.closest('[hidden]') && (el.checkVisibility?.({ visibilityProperty: true }) ?? true);

function show() {
  const out = [];
  for (const [sel, label, nth] of BUTTONS) {
    const text = hintOf(label, nth);
    for (const btn of text ? document.querySelectorAll(sel) : []) {
      if (!shown(btn)) continue;
      const q = btn.getBoundingClientRect(), el = document.createElement('span');
      el.className = 'key-hint';
      el.dataset.for = btn.id || `tb:${btn.dataset.tb}`;
      el.textContent = text;
      Object.assign(el.style, { position: 'fixed', left: `${q.left + q.width / 2}px`, top: `${q.bottom - 8}px`, transform: 'translateX(-50%)', padding: '1px 4px', borderRadius: '3px', background: '#1f1f1f', color: '#fff', font: '500 10px/14px "Helvetica Neue", Helvetica, Arial, sans-serif', whiteSpace: 'nowrap', boxShadow: '0 1px 3px rgba(0,0,0,.25)' });
      out.push(el);
    }
  }
  layer.replaceChildren(...out);
  layer.hidden = !out.length;
}
let timer = 0;
export function hideHints() {
  clearTimeout(timer);
  timer = 0;
  if (!layer.hidden || layer.firstChild) { layer.hidden = true; layer.replaceChildren(); }
}
const typing = (t) => !!t?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]') || !!t?.isContentEditable;
function onDown(e) {
  if (e.repeat && e.key === MOD) return; // a held Cmd repeats; the wait goes on
  hideHints();
  if (e.key !== MOD || e.shiftKey || e.altKey || (MAC ? e.ctrlKey : e.metaKey) || e.isComposing || typing(e.target) || isSheetOpen()) return;
  timer = setTimeout(show, HOLD_MS);
}
document.addEventListener('keydown', onDown, true);
document.addEventListener('keyup', hideHints, true);
for (const ev of ['blur', 'pointerdown', 'wheel', 'resize']) window.addEventListener(ev, hideHints);
const frame = document.getElementById('site-frame');
function bindFrame() {
  const d = frame?.contentDocument;
  if (!d || d.__khBound) return;
  d.__khBound = true;
  d.addEventListener('keydown', onDown, true);
  d.addEventListener('keyup', hideHints, true);
  d.addEventListener('pointerdown', hideHints, true);
  d.addEventListener('wheel', hideHints, true);
}
frame?.addEventListener('load', bindFrame);
bindFrame();
