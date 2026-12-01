// Key hints (ours, not read on the oracle): holding Cmd (Ctrl off a Mac) for 0.7 s with no other key, no text being written
// and no field focused puts a small key label on every shown button that has a shortcut: the block and group toolbars'
// Duplicate, Remove, Move Forward and Backward, the top bar's Undo, Redo, Save, Preview and Show Hidden. Letting go hides
// them; another key hides them and does its work as usual. The keys come from the Keyboard Shortcuts sheet's rows, so the
// two always match. The labels are aria-hidden: the buttons' own names and tips already say the keys.
// While a Text is being written (its text bar shown), held Cmd labels only the text bar's Bold, Italic and list buttons
// (WRITING_HINTS); Keyboard Shortcuts in the open developer menu is labelled too (key-hints-more.js).
import { SHORTCUTS, isSheetOpen } from './shortcuts-sheet.js';
import { MORE_HINTS, WRITING_HINTS, hintIn } from './key-hints-more.js';

const WAIT = 700;
// [the buttons, the sheet row's label, which of 'Shift+↑ ↓' (0 or 1) when the row holds two keys]
export const HINTS = [
  ['#block-toolbar [data-tb="duplicate"], #block-toolbar [data-tb="gduplicate"]', 'Duplicate'],
  ['#block-toolbar [data-tb="remove"], #block-toolbar [data-tb="gremove"]', 'Delete'],
  ['#block-toolbar [data-tb="z+"]', 'One step forward or backward', 0],
  ['#block-toolbar [data-tb="z-"]', 'One step forward or backward', 1],
  ['#undo', 'Undo'],
  ['#redo', 'Redo'],
  ['#save', 'Save'],
  ['#preview', 'Preview'],
  ['#hidden-toggle', 'Show hidden blocks'],
  ...MORE_HINTS,
];
const MAC = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
// A row's keys as one short label: 'Mod+D' → '⌘D' on a Mac, 'Ctrl+D' elsewhere; Delete is ⌫ on a Mac.
export const hintOf = (label, pick, mac = MAC) => hintIn(SHORTCUTS, label, pick, mac);

const layer = document.createElement('div');
layer.className = 'key-hints';
layer.setAttribute('aria-hidden', 'true');
layer.hidden = true;
document.body.append(layer);
let timer = 0, rows = HINTS;

const shown = (el) => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
function show() {
  timer = 0;
  if (isSheetOpen()) return;
  layer.textContent = '';
  for (const [sel, label, pick] of rows) {
    const text = hintOf(label, pick);
    for (const btn of document.querySelectorAll(sel)) {
      if (!text || !shown(btn)) continue;
      const r = btn.getBoundingClientRect(), tag = document.createElement('span');
      tag.className = 'key-hint';
      tag.textContent = text;
      tag.dataset.for = btn.id || btn.dataset.tb || btn.dataset.fmt;
      tag.style.left = `${Math.round(r.left + r.width / 2)}px`;
      tag.style.top = `${Math.round(r.bottom - 6)}px`;
      layer.append(tag);
    }
  }
  layer.hidden = !layer.childElementCount;
}
export function hideHints() {
  clearTimeout(timer);
  timer = 0;
  layer.hidden = true;
  layer.textContent = '';
}
export const hintsShown = () => !layer.hidden;

const typing = (t) => !!t?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]') || !!t?.isContentEditable;
// Writing in a Text: the caret in editable text (not a field) with the text bar on screen.
const writing = (t) => typing(t) && !t.closest?.('input, textarea, select') && shown(document.getElementById('text-bar'));
const isMod = (e) => e.key === 'Meta' || e.key === 'Control';
function onDown(e) {
  if (isMod(e) && !e.repeat && !e.shiftKey && !e.altKey && !(e.key === 'Meta' ? e.ctrlKey : e.metaKey) && (!typing(e.target) || writing(e.target)) && !isSheetOpen()) {
    hideHints();
    rows = typing(e.target) ? WRITING_HINTS : HINTS;
    timer = setTimeout(show, WAIT);
    return;
  }
  if (isMod(e) && e.repeat) return; // the held key's own repeats keep the labels
  hideHints(); // any other key: no labels, and the key does its work
}
const onUp = () => hideHints();
for (const [t, type, fn] of [[window, 'keydown', onDown], [window, 'keyup', onUp], [window, 'blur', onUp], [window, 'pointerdown', onUp]]) t.addEventListener(type, fn, true);
const frame = document.getElementById('site-frame');
function bindFrame() {
  const d = frame?.contentDocument;
  if (!d || d.__khBound) return;
  d.__khBound = true;
  d.addEventListener('keydown', onDown, true);
  d.addEventListener('keyup', onUp, true);
  d.addEventListener('pointerdown', onUp, true);
}
frame?.addEventListener('load', bindFrame);
bindFrame();
