// The Keyboard Shortcuts sheet (ours, not on the oracle): ? (Shift+/) on the canvas or in the editor, with no text being
// written and no field focused, or Keyboard Shortcuts in the top bar's developer menu, opens a modal dialog listing the
// editor's shortcuts by group. Escape or Close shuts it and gives the focus back where it was; Tab stays inside; no other
// key reaches the editor behind it. Mod is Cmd on a Mac and Ctrl elsewhere, Alt is Option on a Mac.
// A new shortcut is one row in SHORTCUTS.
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
  ['Writing', 'Bold', 'Mod+B'],
  ['Writing', 'Italic', 'Mod+I'],
  ['Writing', 'Heading 1 to 4', 'Mod+Alt+6 5 4 3'],
  ['Writing', 'Paragraph 1 to 3', 'Mod+Alt+2 1 0'],
  ['Writing', 'Monospace', 'Mod+Alt+M'],
  ['Code', 'Find', 'Mod+F'],
  ['Code', 'Indent', 'Mod+]'],
  ['Code', 'Outdent', 'Mod+['],
  ['Page', 'Undo', 'Mod+Z'],
  ['Page', 'Redo', 'Mod+Shift+Z'],
  ['Page', 'Save', 'Mod+S'],
  ['Page', 'Preview', 'Mod+Shift+P'],
  ['Page', 'Show grid', "Mod+'"],
  ['Keyboard reach', 'Toolbar', 'Alt+F10'],
  ['Keyboard reach', 'Block actions menu', 'Shift+F10'],
  ['Keyboard reach', "Section's buttons", 'Alt+Shift+E'],
  ['Keyboard reach', 'This sheet', '?'],
].map(([group, label, keys]) => ({ group, label, keys }));

const MAC = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
// 'Mod+Shift+Z' as its keys on this system, one <kbd> each: ⌘ ⇧ Z on a Mac, Ctrl Shift Z elsewhere.
export const keysOf = (keys, mac = MAC) => {
  const names = mac ? { Mod: '⌘', Alt: '⌥', Shift: '⇧' } : { Mod: 'Ctrl', Alt: 'Alt', Shift: 'Shift' };
  return keys.split('+').map((k) => names[k] ?? k);
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function sheetHtml(rows = SHORTCUTS) {
  const groups = [...new Set(rows.map((r) => r.group))];
  return `<div class="ks-head"><h2 class="ks-title" id="ks-title">Keyboard Shortcuts</h2><button type="button" class="ks-close" data-ks-close>Close</button></div>
<div class="ks-body">${groups.map((g) => `<section class="ks-group" aria-label="${esc(g)}"><h3>${esc(g)}</h3><dl>${rows.filter((r) => r.group === g).map((r) => `<div class="ks-row"><dt>${esc(r.label)}</dt><dd>${keysOf(r.keys).map((k) => `<kbd>${esc(k)}</kbd>`).join('')}</dd></div>`).join('')}</dl></section>`).join('')}</div>`;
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

export const isSheetOpen = () => !sheet.hidden;
export function openSheet() {
  if (!sheet.hidden) return;
  const outer = document.activeElement;
  back = [outer, outer === frame ? frame.contentDocument?.activeElement : null];
  veil.hidden = sheet.hidden = false;
  sheet.querySelector('[data-ks-close]').focus();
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
    const all = [...sheet.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    if (at < 0 || (e.shiftKey ? at === 0 : at === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-ks-close]')) return;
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
sheet.addEventListener('click', (e) => { if (e.target.closest('[data-ks-close]')) closeSheet(); });
veil.addEventListener('click', closeSheet);
// The developer menu's Keyboard Shortcuts: the menu closes and the focus goes back to its button on close.
document.getElementById('shortcuts-open')?.addEventListener('click', () => {
  const pop = document.getElementById('dev-pop'), toggle = document.getElementById('dev-toggle');
  if (pop) pop.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.focus();
  openSheet();
});
