// The Keyboard Shortcuts sheet (ours, not on the oracle): ? (Shift+/) on the canvas or in the editor, with no text being
// written and no field focused, or Keyboard Shortcuts in the top bar's developer menu, opens a modal dialog listing the
// editor's shortcuts by group. Escape or Close shuts it and gives the focus back where it was; Tab stays inside; no other
// key reaches the editor behind it. Mod is Cmd on a Mac and Ctrl elsewhere, Alt is Option on a Mac.
// It opens on a Search shortcuts box: typed words keep the rows whose name or keys hold them all ('dupl', 'cmd+/'),
// ArrowUp and ArrowDown move the highlight, and Enter (or a press on a row) shuts the sheet, gives the focus back and
// presses the row's keys there. A row of more than one key set, or 'hold' (a key held with the pointer), is not run.
// The Mac / Windows switch beside the box shows the keys as either system writes them, starting on the one in use and
// kept in this browser; the search follows it. Print prints the sheet alone (printSheetHtml). A press on a row still runs
// its keys for the system in use. The rows and their keys are in shortcuts-os.js.
import { SHORTCUTS, SYSTEM, SYSTEMS, keysOf, rowKeyText, matches, esc, kbdHtml, printSheetHtml } from './shortcuts-os.js';
export { SHORTCUTS, keysOf, matches };

const MAC = SYSTEM === 'mac';
const SYSTEM_KEY = 'fe-ks-system';
let system = (() => { try { const v = localStorage.getItem(SYSTEM_KEY); return Object.hasOwn(SYSTEMS, v ?? '') ? v : SYSTEM; } catch { return SYSTEM; } })();
// The keydown a row presses, or null: one key set only, never a held one. Mod+Shift+D gives Cmd (Ctrl) Shift D on KeyD.
const CODES = { '.': 'Period', '[': 'BracketLeft', ']': 'BracketRight', '/': 'Slash', "'": 'Quote', '\\': 'Backslash' };
export function pressOf(row, mac = MAC) {
  if (row.hold) return null;
  const parts = rowKeyText(row, mac ? 'mac' : 'win').split('+'), key = parts.pop();
  if (!parts.every((p) => p === 'Mod' || p === 'Shift' || p === 'Alt' || p === 'Ctrl')) return null;
  const code = /^[A-Z]$/.test(key) ? `Key${key}` : /^\d$/.test(key) ? `Digit${key}` : CODES[key] || (/^(F\d+|Delete|Escape|Enter)$/.test(key) ? key : null);
  if (!code) return null;
  const has = (p) => parts.includes(p), mod = has('Mod');
  return { key: /^[A-Z]$/.test(key) && !has('Shift') ? key.toLowerCase() : key, code, metaKey: mod && mac, ctrlKey: (mod && !mac) || has('Ctrl'), shiftKey: has('Shift'), altKey: has('Alt') };
}

const osHtml = (on) => `<div class="ks-os" role="group" aria-label="Keys for">${Object.entries(SYSTEMS).map(([k, name]) => `<button type="button" data-ks-os="${k}" aria-pressed="${k === on}">${name}</button>`).join('')}</div>`;
export function sheetHtml(rows = SHORTCUTS, on = system) {
  const groups = [...new Set(rows.map((r) => r.group))];
  return `<div class="ks-head"><h2 class="ks-title" id="ks-title">Keyboard Shortcuts</h2><button type="button" class="ks-print" data-ks-print>Print</button><button type="button" class="ks-close" data-ks-close>Close</button></div>
<div class="ks-tools"><input type="search" class="ks-search" placeholder="Search shortcuts" aria-label="Search shortcuts" autocomplete="off" spellcheck="false" aria-controls="ks-list">${osHtml(on)}</div>
<p class="ks-none" hidden>No shortcut matches.</p>
<div class="ks-body" id="ks-list">${groups.map((g) => `<section class="ks-group" aria-label="${esc(g)}"><h3>${esc(g)}</h3><dl>${rows.map((r, i) => [r, i]).filter(([r]) => r.group === g).map(([r, i]) => `<div class="ks-row" id="ks-row-${i}" data-ks-row="${i}"${pressOf(r) ? '' : ' data-ks-shown-only'}><dt>${esc(r.label)}</dt><dd>${kbdHtml(r, on)}</dd></div>`).join('')}</dl></section>`).join('')}</div>`;
}

const veil = document.createElement('div');
veil.className = 'ks-veil';
veil.hidden = true;
const sheet = document.createElement('div');
Object.assign(sheet, { className: 'ks-sheet', id: 'shortcuts-sheet', hidden: true, tabIndex: -1 });
sheet.setAttribute('role', 'dialog');
sheet.setAttribute('aria-modal', 'true');
sheet.setAttribute('aria-labelledby', 'ks-title');
sheet.innerHTML = sheetHtml();
document.body.append(veil, sheet);
const frame = document.getElementById('site-frame');
let back = null; // where the focus was: [outer, inner in the canvas]
const search = sheet.querySelector('.ks-search'), none = sheet.querySelector('.ks-none');
const rowEls = [...sheet.querySelectorAll('[data-ks-row]')];
const shown = () => rowEls.filter((r) => !r.hidden);
let lit = null; // the highlighted row
function light(el) {
  lit?.classList.remove('is-lit');
  lit = el || null;
  lit?.classList.add('is-lit');
  if (lit) { search.setAttribute('aria-activedescendant', lit.id); lit.scrollIntoView({ block: 'nearest' }); } else search.removeAttribute('aria-activedescendant');
}
function filter() {
  for (const el of rowEls) el.hidden = !matches(SHORTCUTS[+el.dataset.ksRow], search.value, system);
  for (const g of sheet.querySelectorAll('.ks-group')) g.hidden = !g.querySelector('[data-ks-row]:not([hidden])');
  none.hidden = shown().length > 0;
  light(search.value.trim() ? shown()[0] : null);
}
search.addEventListener('input', (e) => { e.stopPropagation(); filter(); });
// The switch redraws the keys and searches again; nothing in the page changes, so there is no undo step.
function setSystem(on) {
  if (!Object.hasOwn(SYSTEMS, on ?? '')) return;
  system = on;
  try { localStorage.setItem(SYSTEM_KEY, on); } catch { /* kept for this visit only */ }
  for (const b of sheet.querySelectorAll('[data-ks-os]')) b.setAttribute('aria-pressed', String(b.dataset.ksOs === on));
  for (const el of rowEls) el.querySelector('dd').innerHTML = kbdHtml(SHORTCUTS[+el.dataset.ksRow], on);
  filter();
}
// Print: the sheet alone, in a frame of its own that goes once printed; the focus comes back to Print.
function printSheet() {
  document.querySelectorAll('.ks-print-frame').forEach((x) => x.remove());
  const f = document.createElement('iframe');
  f.className = 'ks-print-frame';
  f.setAttribute('aria-hidden', 'true');
  f.tabIndex = -1;
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  f.addEventListener('load', () => {
    const w = f.contentWindow;
    if (!w) return f.remove();
    w.addEventListener('afterprint', () => setTimeout(() => { f.remove(); if (!sheet.hidden) sheet.querySelector('[data-ks-print]')?.focus(); }, 0));
    w.focus();
    w.print();
  }, { once: true });
  f.srcdoc = printSheetHtml(SHORTCUTS, system);
  document.body.append(f);
}
// The row's keys, pressed where the focus went back to: the page's own listeners take them as from the keyboard.
function runRow(el) {
  const press = el && pressOf(SHORTCUTS[+el.dataset.ksRow]);
  if (!press) return;
  closeSheet();
  const inner = document.activeElement === frame ? frame.contentDocument?.activeElement : null;
  const at = inner || document.activeElement || document.body, KE = at.ownerDocument.defaultView.KeyboardEvent;
  for (const type of ['keydown', 'keyup']) at.dispatchEvent(new KE(type, { ...press, bubbles: true, cancelable: true, composed: true }));
}

export const isSheetOpen = () => !sheet.hidden;
export function openSheet() {
  if (!sheet.hidden) return;
  const outer = document.activeElement;
  back = [outer, outer === frame ? frame.contentDocument?.activeElement : null];
  veil.hidden = sheet.hidden = false;
  search.value = '';
  filter();
  search.focus();
}
export function closeSheet() {
  if (sheet.hidden) return;
  veil.hidden = sheet.hidden = true;
  const [outer, inner] = back || [];
  back = null;
  if (outer === frame) { frame.contentWindow?.focus(); if (inner && inner !== frame.contentDocument?.body) inner.focus?.({ preventScroll: true }); } else if (outer?.isConnected && outer !== document.body) outer.focus?.({ preventScroll: true });
}

const typing = (t) => !!t?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]') || !!t?.isContentEditable;
const opens = (e) => e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && !typing(e.target);
// Registered before the editor's own listeners (imported first): while open, no key goes past the sheet.
window.addEventListener('keydown', (e) => {
  if (sheet.hidden) return;
  e.stopImmediatePropagation();
  if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
  if (e.key === 'Tab') {
    const all = [...sheet.querySelectorAll('input, button')], at = all.indexOf(document.activeElement);
    if (at < 0 || (e.shiftKey ? at === 0 : at === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-ks-close], [data-ks-os], [data-ks-print]')) return;
  if (e.target === search) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const all = shown(), at = all.indexOf(lit);
      light(all[at < 0 ? (e.key === 'ArrowDown' ? 0 : all.length - 1) : (at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]);
      return;
    }
    if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !e.isComposing) runRow(lit); return; }
    return; // the box takes the rest: letters, the caret keys, Cmd+A
  }
  if (e.key !== 'Shift' && e.key !== 'Control' && e.key !== 'Alt' && e.key !== 'Meta') e.preventDefault();
}, true);
const onKey = (e) => { if (sheet.hidden && opens(e) && !document.querySelector('.exit-dialog:not([hidden])')) { e.preventDefault(); e.stopImmediatePropagation(); openSheet(); } };
document.addEventListener('keydown', onKey, true);
function bindFrame() {
  const d = frame?.contentDocument;
  if (!d || d.__ksBound) return;
  d.__ksBound = true;
  d.addEventListener('keydown', onKey, true);
}
frame?.addEventListener('load', bindFrame);
bindFrame();
sheet.addEventListener('click', (e) => { if (e.target.closest('[data-ks-close]')) closeSheet(); else if (e.target.closest('[data-ks-os]')) setSystem(e.target.closest('[data-ks-os]').dataset.ksOs); else if (e.target.closest('[data-ks-print]')) printSheet(); else if (e.target.closest('[data-ks-row]')) runRow(e.target.closest('[data-ks-row]')); });
veil.addEventListener('click', closeSheet);
// The developer menu's Keyboard Shortcuts: the menu closes and the focus goes back to its button on close.
document.getElementById('shortcuts-open')?.addEventListener('click', () => {
  const pop = document.getElementById('dev-pop'), toggle = document.getElementById('dev-toggle');
  if (pop) pop.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.focus();
  openSheet();
});
