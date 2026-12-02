// The Code Editor view's status line and Go to line (ours, not read on the oracle). The line at the view's foot reads
// Ln 12, Col 5 for the caret, with (3 selected) while letters are selected, and the Mode's name at the right. Ctrl+G on a
// Mac (Alt+G elsewhere; Cmd+G stays Find next, code-find.js), or a press on the line, opens a box over the code: 40 and Enter
// put the caret at line 40's start, opening a fold over it, and 40:7 at its column 7. Escape shuts the box and gives the
// focus back to the code. Nothing changes the text, so there is no undo step.
import { fullOf, realOf, showRange } from './code-fold.js';
import { paintSwatch, swatchHtml } from './code-colors.js';
import { countText } from './md-count.js';
import { usesIn } from './code-same.js';
import { viewPrefsHtml } from './code-view-prefs.js'; // Wrap and text size, beside the swatch

const MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '');

// The 1-based line and column of an offset in text: lineCol('a\nbc', 3) is [2, 2].
export function lineCol(text, offset) {
  const before = String(text).slice(0, offset);
  return [before.split('\n').length, before.length - before.lastIndexOf('\n')];
}
// The offset of a 1-based line and column; past the end of either goes to the last line, or that line's end.
export function offsetOf(text, line, col = 1) {
  const lines = String(text).split('\n'), n = Math.min(Math.max(1, line), lines.length) - 1;
  let at = 0;
  for (let i = 0; i < n; i++) at += lines[i].length + 1;
  return at + Math.min(Math.max(1, col), lines[n].length + 1) - 1;
}
// words: a Markdown text's view, whose line also counts its words beside the caret's place (md-count.js).
export const codeStatusHtml = (mode, words = false) => `<button type="button" class="code-status" data-code-goto title="Go to line (${MAC ? '⌃G' : 'Alt+G'})"><span class="code-status-at">Ln 1, Col 1</span><span class="code-status-uses"></span>${words ? '<span class="code-status-words"></span>' : ''}<span class="code-status-mode">${mode}</span></button>${swatchHtml()}${viewPrefsHtml()}`;

const fieldOf = (modal) => modal.querySelector('.bp-code textarea');
function paint(modal) {
  const f = fieldOf(modal), out = modal.querySelector('.code-status-at');
  if (!f || !out) return;
  const s = realOf(f, f.selectionStart), e = realOf(f, f.selectionEnd), [ln, col] = lineCol(fullOf(f), f.selectionDirection === 'backward' ? s : e);
  out.textContent = `Ln ${ln}, Col ${col}${e > s ? ` (${e - s} selected)` : ''}`;
  const uses = modal.querySelector('.code-status-uses'), u = usesIn(f);
  if (uses) uses.textContent = u ? `${u} uses` : '';
  const words = modal.querySelector('.code-status-words');
  if (words) words.textContent = countText(fullOf(f), s, e);
  paintSwatch(modal);
}

let box = null;
// The focus goes back to the code before the box goes: removing the focused input blurs it, and the focus then fell
// to the page's body, not the code.
function closeBox(back) {
  if (!box) return;
  const b = box, modal = b.closest('#code-modal');
  box = null;
  if (back && modal) fieldOf(modal)?.focus();
  b.remove();
}
function openBox(modal) {
  const code = modal.querySelector('.bp-code');
  if (!code) return;
  if (!box || !code.contains(box)) {
    closeBox(false);
    box = document.createElement('div');
    box.className = 'code-goto';
    box.innerHTML = '<input type="text" aria-label="Go to line" placeholder="Line, or line:column" spellcheck="false" autocomplete="off">';
    code.append(box);
    const b = box;
    b.querySelector('input').addEventListener('blur', () => { if (box === b) closeBox(false); });
  }
  box.querySelector('input').focus();
  box.querySelector('input').select();
}
// The caret at the typed place, a fold over it opened, and its line a third of the way down the code.
function go(modal, typed) {
  const m = /^\s*(\d+)\s*(?:[:,]\s*(\d+)\s*)?$/.exec(typed), f = fieldOf(modal);
  if (!m || !f) return;
  const at = offsetOf(fullOf(f), Number(m[1]), Number(m[2] || 1));
  closeBox(true);
  showRange(f, at, at);
  f.dispatchEvent(new Event('input', { bubbles: true }));
  const shown = f.value.slice(0, f.selectionStart).split('\n').length - 1, row = f.closest('.bp-code').querySelector('.bp-code-hl')?.children[shown];
  f.scrollTop = Math.max(0, (row ? row.offsetTop : shown * 22) - f.clientHeight / 3);
  paint(modal);
}

if (typeof document !== 'undefined') {
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  // Registered before code-find.js's keys (it imports this file first), so Ctrl+G on a Mac is ours and not Find next.
  document.addEventListener('keydown', (e) => {
    const modal = e.target.closest?.('#code-modal');
    if (!modal) return;
    if (box?.contains(e.target) && e.key === 'Escape') { stop(e); closeBox(true); return; }
    if (box?.contains(e.target) && e.key === 'Enter') { stop(e); go(modal, e.target.value); return; }
    const keys = MAC ? e.ctrlKey && !e.metaKey && !e.altKey : e.altKey && !e.ctrlKey && !e.metaKey;
    if (keys && !e.shiftKey && (e.code === 'KeyG' || e.key?.toLowerCase() === 'g')) { stop(e); openBox(modal); }
  }, true);
  // The view stops a click before it reaches the document, so the press is heard on the way down.
  document.addEventListener('click', (e) => { const modal = e.target.closest?.('#code-modal'); if (modal && e.target.closest('[data-code-goto]')) openBox(modal); }, true);
  // Any of these while the view is open, even one from a Mode list the view has just drawn anew.
  const repaint = () => { const modal = document.getElementById('code-modal'); if (modal && !modal.hidden) paint(modal); };
  for (const t of ['selectionchange', 'input', 'change', 'focusin', 'keyup', 'mouseup']) document.addEventListener(t, repaint);
}
