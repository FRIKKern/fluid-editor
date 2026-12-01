// The Keyboard Shortcuts sheet (ours, not on the oracle): ? (Shift+/) on the canvas or in the editor, with no text being
// written and no field focused, or Keyboard Shortcuts in the top bar's developer menu, opens a modal dialog listing the
// editor's shortcuts by group. Escape or Close shuts it and gives the focus back where it was; Tab stays inside; no other
// key reaches the editor behind it. Mod is Cmd on a Mac and Ctrl elsewhere, Alt is Option on a Mac.
// It opens on a Search shortcuts box: typed words keep the rows whose name or keys hold them all ('dupl', 'cmd+/'),
// ArrowUp and ArrowDown move the highlight, and Enter (or a press on a row) shuts the sheet, gives the focus back and
// presses the row's keys there. A row of more than one key set, or 'hold' (a key held with the pointer), is not run.
// A Mac / Windows switch beside the box shows either system's keys (kept in this browser; shortcuts-os.js), and Print
// prints every group as a list. A press on a row still presses the keys of the system in use.
// A new shortcut is one row in SHORTCUTS.
import { SYSTEMS, keysFor, rowKeys, rowMatches, esc, kbdHtml, printSheetHtml } from './shortcuts-os.js';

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
const HERE = MAC ? 'mac' : 'win';
// 'Mod+Shift+Z' as its keys on this system, one <kbd> each: ⌘ ⇧ Z on a Mac, Ctrl Shift Z elsewhere.
export const keysOf = (keys, mac = MAC) => rowKeys({ keys }, mac ? 'mac' : 'win');
// The keydown a row presses, or null: one key set only, never a held one. Mod+Shift+D gives Cmd (Ctrl) Shift D on KeyD.
const CODES = { '.': 'Period', '[': 'BracketLeft', ']': 'BracketRight', '/': 'Slash', "'": 'Quote', '\\': 'Backslash' };
export function pressOf(row, mac = MAC) {
  if (row.hold) return null;
  const parts = keysFor(row, mac ? 'mac' : 'win').split('+'), key = parts.pop();
  if (!parts.every((p) => p === 'Mod' || p === 'Shift' || p === 'Alt' || p === 'Ctrl')) return null;
  const code = /^[A-Z]$/.test(key) ? `Key${key}` : /^\d$/.test(key) ? `Digit${key}` : CODES[key] || (/^(F\d+|Delete|Escape|Enter)$/.test(key) ? key : null);
  if (!code) return null;
  const has = (p) => parts.includes(p), mod = has('Mod');
  return { key: /^[A-Z]$/.test(key) && !has('Shift') ? key.toLowerCase() : key, code, metaKey: mod && mac, ctrlKey: (mod && !mac) || has('Ctrl'), shiftKey: has('Shift'), altKey: has('Alt') };
}
// A search finds the name and the keys as written, as Cmd, Ctrl, Option, the Mac's signs and as the shown system writes them.
export const matches = (row, q, system = HERE) => rowMatches(row, q, system);
// The system the sheet shows: the one kept in this browser, else the one in use.
const OS_KEY = 'fe-shortcuts-system';
let system = HERE;
try { const kept = localStorage.getItem(OS_KEY); if (Object.hasOwn(SYSTEMS, kept ?? '')) system = kept; } catch {}

export function sheetHtml(rows = SHORTCUTS, sys = system) {
  const groups = [...new Set(rows.map((r) => r.group))];
  return `<div class="ks-head"><h2 class="ks-title" id="ks-title">Keyboard Shortcuts</h2><button type="button" class="ks-close" data-ks-close>Close</button></div>
<div class="ks-tools"><input type="search" class="ks-search" placeholder="Search shortcuts" aria-label="Search shortcuts" autocomplete="off" spellcheck="false" aria-controls="ks-list"><span class="ks-os" role="group" aria-label="Keys for">${Object.entries(SYSTEMS).map(([k, n]) => `<button type="button" data-ks-os="${k}" aria-pressed="${k === sys}">${n}</button>`).join('')}</span><button type="button" class="ks-print-button" data-ks-print>Print</button></div>
<p class="ks-none" hidden>No shortcut matches.</p>
<div class="ks-body" id="ks-list">${groups.map((g) => `<section class="ks-group" aria-label="${esc(g)}"><h3>${esc(g)}</h3><dl>${rows.map((r, i) => [r, i]).filter(([r]) => r.group === g).map(([r, i]) => `<div class="ks-row" id="ks-row-${i}" data-ks-row="${i}"${pressOf(r) ? '' : ' data-ks-shown-only'}><dt>${esc(r.label)}</dt><dd>${kbdHtml(r, sys)}</dd></div>`).join('')}</dl></section>`).join('')}</div>`;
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
// The printed copy: on screen never, in print alone (editor-shell.css), drawn for the system shown at each Print.
const printed = document.createElement('div');
printed.className = 'ks-print';
document.body.append(veil, sheet, printed);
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
// The switch: the rows' keys and the search follow the system shown; nothing in the page changes, so no undo step.
function showSystem(sys) {
  if (!Object.hasOwn(SYSTEMS, sys)) return;
  system = sys;
  try { localStorage.setItem(OS_KEY, sys); } catch {}
  for (const b of sheet.querySelectorAll('[data-ks-os]')) b.setAttribute('aria-pressed', String(b.dataset.ksOs === sys));
  for (const el of rowEls) el.querySelector('dd').innerHTML = kbdHtml(SHORTCUTS[+el.dataset.ksRow], sys);
  filter();
}
function printSheet() {
  printed.innerHTML = printSheetHtml(SHORTCUTS, system);
  document.body.classList.add('is-ks-printing');
  window.addEventListener('afterprint', () => document.body.classList.remove('is-ks-printing'), { once: true });
  window.print();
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
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button')) return;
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
  if (e.target.closest('[data-ks-close]')) closeSheet();
  else if (e.target.closest('[data-ks-os]')) showSystem(e.target.closest('[data-ks-os]').dataset.ksOs);
  else if (e.target.closest('[data-ks-print]')) printSheet();
  else if (e.target.closest('[data-ks-row]')) runRow(e.target.closest('[data-ks-row]'));
});
veil.addEventListener('click', closeSheet);
// The developer menu's Keyboard Shortcuts: the menu closes and the focus goes back to its button on close.
document.getElementById('shortcuts-open')?.addEventListener('click', () => {
  const pop = document.getElementById('dev-pop'), toggle = document.getElementById('dev-toggle');
  if (pop) pop.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.focus();
  openSheet();
});
