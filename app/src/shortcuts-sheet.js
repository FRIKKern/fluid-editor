// The Keyboard Shortcuts sheet (ours, not on the oracle): ? (Shift+/) on the canvas or in the editor, with no text being
// written and no field focused, or Keyboard Shortcuts in the top bar's developer menu, opens a modal dialog listing the
// editor's shortcuts by group. Escape or Close shuts it and gives the focus back where it was; Tab stays inside; no other
// key reaches the editor behind it. Mod is Cmd on a Mac and Ctrl elsewhere, Alt is Option on a Mac.
// It opens on a Search shortcuts box: typed words keep the rows whose name or keys hold them all ('dupl', 'cmd+/'),
// ArrowUp and ArrowDown move the highlight, and Enter (or a press on a row) shuts the sheet, gives the focus back and
// presses the row's keys there. A row of more than one key set, or 'hold' (a key held with the pointer), is not run.
// Beside the box a Mac / Windows switch shows the keys as either system writes them (shortcuts-os.js), starting on the
// system in use and kept in this browser; a press on a row still runs it for the system in use. Print prints the sheet
// as a page of its own. A new shortcut is one row in SHORTCUTS.
import { SYSTEMS, keysIn, namesOf, rowKeys, rowFinds, printSheetHtml } from './shortcuts-os.js';

export const SHORTCUTS = [
  ['Blocks', 'Copy', 'Mod+C'],
  ['Blocks', 'Cut', 'Mod+X'],
  ['Blocks', 'Paste', 'Mod+V'],
  ['Blocks', 'Duplicate', 'Mod+D'],
  ['Blocks', 'Delete', 'Delete'],
  ['Blocks', 'Move', '↑ ↓ ← →'],
  ['Blocks', 'Move the end edges', 'Mod+Arrow'],
  ['Blocks', 'Move the start edges', 'Mod+Shift+Arrow'],
  ['Blocks', 'One step forward or backward', 'Shift+↑ ↓'],
  ['Blocks', 'To the front or back', 'Alt+Shift+↑ ↓'],
  ['Blocks', "Select the section's blocks", 'Mod+A'],
  ['Blocks', 'Stack', 'Shift+S'],
  ['Blocks', 'Hide on desktop', 'Mod+Shift+H'],
  ['Blocks', 'Hide on mobile', 'Mod+Alt+H'],
  ['Blocks', 'Copy Transforms', 'Mod+Alt+C'],
  ['Blocks', 'Paste Transforms', 'Mod+Alt+V'],
  ['Blocks', 'Lock or unlock', 'Mod+Shift+L'],
  ['Blocks', 'Copy while dragging', 'Alt+drag', 'hold'],
  ['Blocks', 'Keep a drag on one line', 'Shift+drag', 'hold'],
  ['Blocks', 'Add to the selection', 'Shift+click', 'hold'],
  ['Blocks', 'Add the focused block to the selection', 'Shift+Enter'],
  ['Blocks', 'Let the block go', 'Escape'],
  ['Writing', 'Bold', 'Mod+B'],
  ['Writing', 'Italic', 'Mod+I'],
  ['Writing', 'Heading 1 to 4', 'Mod+Alt+6 5 4 3'],
  ['Writing', 'Paragraph 1 to 3', 'Mod+Alt+2 1 0'],
  ['Writing', 'Raise Markdown headings a level', 'Mod+Alt+='],
  ['Writing', 'Lower Markdown headings a level', 'Mod+Alt+-'],
  ['Writing', 'Monospace', 'Mod+Alt+M'],
  ['Writing', 'Bulleted list', 'Mod+Shift+8'],
  ['Writing', 'Numbered list', 'Mod+Shift+7'],
  ['Writing', 'Strikethrough', 'Mod+Shift+X'],
  ['Writing', 'Paste as plain text', 'Mod+Shift+V'],
  ['Code', 'Find', 'Mod+F'],
  ['Code', 'Indent', 'Mod+]'],
  ['Code', 'Outdent', 'Mod+['],
  ['Code', 'Comment or uncomment', 'Mod+/'],
  ['Code', 'Move lines up or down', 'Alt+↑ ↓'],
  ['Code', 'Next match', 'Mod+G'],
  ['Code', 'Go to line', 'Ctrl+G'],
  ['Code', 'Fold', 'Mod+Alt+['],
  ['Code', 'Unfold', 'Mod+Alt+]'],
  ['Code', 'To the matching bracket', 'Mod+Shift+\\'],
  ['Page', 'Undo', 'Mod+Z'],
  ['Page', 'Redo', 'Mod+Shift+Z'],
  ['Page', 'Save', 'Mod+S'],
  ['Page', 'Preview', 'Mod+Shift+P'],
  ['Page', 'Show grid', "Mod+'"],
  ['Page', 'Show hidden blocks', 'Mod+Shift+.'],
  ['Page', 'Desktop or Mobile view', 'Alt+Shift+M'],
  ['Keyboard reach', 'Toolbar', 'Alt+F10'],
  ['Keyboard reach', 'Block actions menu', 'Shift+F10'],
  ['Keyboard reach', "Section's buttons", 'Alt+Shift+E'],
  ['Keyboard reach', 'This sheet', '?'],
].map(([group, label, keys, hold]) => ({ group, label, keys, hold: hold === 'hold' }));

const MAC = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
const IN_USE = MAC ? 'mac' : 'win', KEPT = 'fe-shortcuts-system';
let system = (() => { try { const v = localStorage.getItem(KEPT); return v in SYSTEMS ? v : IN_USE; } catch { return IN_USE; } })();
// 'Mod+Shift+Z' as its keys on this system, one <kbd> each: ⌘ ⇧ Z on a Mac, Ctrl Shift Z elsewhere.
export const keysOf = (keys, mac = MAC) => namesOf(keys, mac ? 'mac' : 'win');
// The keydown a row presses, or null: one key set only, never a held one. Mod+Shift+D gives Cmd (Ctrl) Shift D on KeyD.
const CODES = { '.': 'Period', '[': 'BracketLeft', ']': 'BracketRight', '/': 'Slash', "'": 'Quote', '\\': 'Backslash' };
export function pressOf(row, mac = MAC) {
  if (row.hold) return null;
  const parts = keysIn(row, mac ? 'mac' : 'win').split('+'), key = parts.pop();
  if (!parts.every((p) => p === 'Mod' || p === 'Ctrl' || p === 'Shift' || p === 'Alt')) return null;
  const code = /^[A-Z]$/.test(key) ? `Key${key}` : /^\d$/.test(key) ? `Digit${key}` : CODES[key] || (/^(F\d+|Delete|Escape|Enter)$/.test(key) ? key : null);
  if (!code) return null;
  const has = (p) => parts.includes(p), mod = has('Mod');
  return { key: /^[A-Z]$/.test(key) && !has('Shift') ? key.toLowerCase() : key, code, metaKey: mod && mac, ctrlKey: (mod && !mac) || has('Ctrl'), shiftKey: has('Shift'), altKey: has('Alt') };
}
// What a search looks in: the name and the keys as the shown system writes them, and as Cmd, Ctrl and Option.
export const matches = (row, q, sys = system) => rowFinds(row, q, sys);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const kbds = (row, sys) => rowKeys(row, sys).map((k) => `<kbd>${esc(k)}</kbd>`).join('');
export function sheetHtml(rows = SHORTCUTS, sys = system) {
  const groups = [...new Set(rows.map((r) => r.group))];
  return `<div class="ks-head"><h2 class="ks-title" id="ks-title">Keyboard Shortcuts</h2><span><button type="button" class="ks-close" data-ks-print>Print</button><button type="button" class="ks-close" data-ks-close>Close</button></span></div>
<div class="ks-find"><input type="search" class="ks-search" placeholder="Search shortcuts" aria-label="Search shortcuts" autocomplete="off" spellcheck="false" aria-controls="ks-list"><span class="ks-os" role="group" aria-label="Keys for">${Object.entries(SYSTEMS).map(([k, name]) => `<button type="button" data-ks-os="${k}" aria-pressed="${k === sys}">${name}</button>`).join('')}</span></div>
<p class="ks-none" hidden>No shortcut matches.</p>
<div class="ks-body" id="ks-list">${groups.map((g) => `<section class="ks-group" aria-label="${esc(g)}"><h3>${esc(g)}</h3><dl>${rows.map((r, i) => [r, i]).filter(([r]) => r.group === g).map(([r, i]) => `<div class="ks-row" id="ks-row-${i}" data-ks-row="${i}"${pressOf(r) ? '' : ' data-ks-shown-only'}><dt>${esc(r.label)}</dt><dd>${kbds(r, sys)}</dd></div>`).join('')}</dl></section>`).join('')}</div>`;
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
  for (const el of rowEls) el.hidden = !matches(SHORTCUTS[+el.dataset.ksRow], search.value);
  for (const g of sheet.querySelectorAll('.ks-group')) g.hidden = !g.querySelector('[data-ks-row]:not([hidden])');
  none.hidden = shown().length > 0;
  light(search.value.trim() ? shown()[0] : null);
}
search.addEventListener('input', (e) => { e.stopPropagation(); filter(); });
// The switch: every row's keys as that system writes them, kept in this browser. The page is not touched: no undo step.
function showSystem(sys) {
  system = sys;
  try { localStorage.setItem(KEPT, sys); } catch { /* storage off: kept for this page only */ }
  for (const b of sheet.querySelectorAll('[data-ks-os]')) b.setAttribute('aria-pressed', String(b.dataset.ksOs === sys));
  for (const el of rowEls) el.querySelector('dd').innerHTML = kbds(SHORTCUTS[+el.dataset.ksRow], sys);
  const at = lit;
  filter();
  if (at && !at.hidden && search.value.trim()) light(at);
}
// Print: the sheet as a page of its own in a frame nobody sees, printed from there, so the editor is not printed.
function printSheet() {
  document.querySelector('.ks-print-frame')?.remove();
  const f = document.createElement('iframe');
  f.className = 'ks-print-frame';
  f.tabIndex = -1;
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 0; height: 0; border: 0; visibility: hidden;';
  f.addEventListener('load', () => { f.contentWindow.addEventListener('afterprint', () => f.remove()); f.contentWindow.print(); }, { once: true });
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
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-ks-close], [data-ks-print], [data-ks-os]')) return;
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
sheet.addEventListener('click', (e) => {
  const os = e.target.closest('[data-ks-os]');
  if (os) showSystem(os.dataset.ksOs); else if (e.target.closest('[data-ks-print]')) printSheet(); else if (e.target.closest('[data-ks-close]')) closeSheet(); else if (e.target.closest('[data-ks-row]')) runRow(e.target.closest('[data-ks-row]')); });
veil.addEventListener('click', closeSheet);
// The developer menu's Keyboard Shortcuts: the menu closes and the focus goes back to its button on close.
document.getElementById('shortcuts-open')?.addEventListener('click', () => {
  const pop = document.getElementById('dev-pop'), toggle = document.getElementById('dev-toggle');
  if (pop) pop.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.focus();
  openSheet();
});
