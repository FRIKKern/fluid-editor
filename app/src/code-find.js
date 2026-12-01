// Find in the Code Editor view (ours, not read on the oracle): Cmd+F opens a bar at the top of the view, typing marks every
// match under the text and shows "2 of 5", Enter and Shift+Enter select the next and previous match, opening a fold over
// it, and Escape shuts the bar before the view. Cmd+F over a one-line selection in the code starts from those words, and
// Cmd+G and Cmd+Shift+G step from the code too, leaving the focus there. Its Replace box swaps the picked match (Enter, or
// Replace) and steps on, or every match (Cmd+Enter, or Replace All), as one edit of the field that one undo takes back.
// editor.js takes codeLines from here, so its painter draws the marks.
import { codeLines as look, gutterWidth } from './code-look.js';
import { FOLD_MARK, fullOf, realOf, showRange } from './code-fold.js';
import { write } from './code-keys.js';

export { gutterWidth };
let bar = null, hits = [], at = 0;
const live = () => !!bar?.isConnected && !bar.closest('[hidden]');
const field = () => bar.closest('.code-modal-box')?.querySelector('.bp-code textarea');
const query = () => bar.querySelector('.code-find-q').value;

// Every place the words start, any case.
function search(text) {
  const q = query(), low = text.toLowerCase(), same = low.length === text.length, hay = same ? low : text, needle = same ? q.toLowerCase() : q;
  hits = [];
  if (needle) for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) hits.push(i);
  at = Math.max(0, Math.min(at, hits.length - 1));
  bar.querySelector('.code-find-count').textContent = hits.length ? `${at + 1} of ${hits.length}` : q ? 'No results' : '';
}
// The view's text while the bar is open: each match marked, the picked one more.
export function codeLines(text, lang, head = null) {
  const f = live() && field(), n = f ? query().length : 0;
  if (!n || text !== fullOf(f)) return look(text, lang, head);
  search(text);
  return look(text, lang, head, hits.map((h, k) => [h, h + n, k === at ? 'c-find c-find-on' : 'c-find']));
}

// The picked match selected and in sight; the field's input event has editor.js paint it all again.
function go(step) {
  const f = field();
  if (!f) return;
  search(fullOf(f));
  if (hits.length) { at = (at + step + hits.length) % hits.length; showRange(f, hits[at], hits[at] + query().length); }
  f.dispatchEvent(new Event('input', { bubbles: true }));
  search(fullOf(f));
  const r = hits.length && f.closest('.bp-code').querySelector('.bp-code-sel > div');
  if (!r) return;
  const top = parseFloat(r.style.top), left = parseFloat(r.style.left);
  if (top < f.scrollTop || top + 22 > f.scrollTop + f.clientHeight) f.scrollTop = Math.max(0, top - f.clientHeight / 3);
  if (left < f.scrollLeft || left + parseFloat(r.style.width) > f.scrollLeft + f.clientWidth) f.scrollLeft = Math.max(0, left - f.clientWidth / 2);
}
// The picked match, or every match, swapped for the Replace box's words in one edit; a fold over a match opens first.
// Replace steps on to the next match after the new words, so words holding the match are not found again.
function replace(all) {
  const f = field();
  if (!f) return;
  search(fullOf(f));
  if (!hits.length) return;
  const n = query().length, put = bar.querySelector('.code-find-with').value, list = all ? hits : [hits[at]];
  for (const h of list) showRange(f, h, h + n);
  let value = fullOf(f);
  for (const h of [...list].reverse()) value = value.slice(0, h) + put + value.slice(h + n);
  const end = list.at(-1) + (put.length - n) * (list.length - 1) + put.length, back = document.activeElement;
  if (value !== fullOf(f)) { f.focus(); write(f, { value, start: end, end }, 'none'); back?.focus(); }
  search(fullOf(f));
  at = all ? 0 : Math.max(0, hits.findIndex((h) => h >= end));
  if (!all) go(0); else search(fullOf(f));
}
// The words selected in the code, in the text's own places, when they sit on one line.
function picked(f) {
  const a = realOf(f, f.selectionStart), b = realOf(f, f.selectionEnd), words = fullOf(f).slice(a, b);
  return words && !/[\n\r]/.test(words) && !f.value.slice(f.selectionStart, f.selectionEnd).includes(FOLD_MARK) ? { a, words } : null;
}
function openBar(modal, from = null) {
  if (!live() || !modal.contains(bar)) {
    bar?.remove();
    bar = document.createElement('div');
    bar.className = 'code-find';
    bar.setAttribute('role', 'search');
    bar.innerHTML = '<input type="text" class="code-find-q" aria-label="Find" placeholder="Find" spellcheck="false"><span class="code-find-count" aria-live="polite"></span>'
      + '<input type="text" class="code-find-with" aria-label="Replace" placeholder="Replace" spellcheck="false"><button type="button" data-find-replace="one">Replace</button><button type="button" data-find-replace="all">Replace All</button>';
    modal.querySelector('.code-modal-head').append(bar);
    bar.querySelector('.code-find-q').addEventListener('input', () => { at = 0; go(0); });
    bar.addEventListener('click', (e) => { const b = e.target.closest('[data-find-replace]'); if (b) replace(b.dataset.findReplace === 'all'); });
    at = 0;
  }
  const sel = from && picked(from);
  if (sel) {
    bar.querySelector('.code-find-q').value = sel.words;
    search(fullOf(from));
    at = Math.max(0, hits.findIndex((h) => h >= sel.a));
    go(0);
  }
  bar.querySelector('.code-find-q').focus();
  bar.querySelector('.code-find-q').select();
}
function closeBar() {
  const f = field();
  bar.remove();
  bar = null;
  hits = [];
  if (!f) return;
  f.focus();
  f.dispatchEvent(new Event('input', { bubbles: true }));
}

if (typeof document !== 'undefined') document.addEventListener('keydown', (e) => {
  const modal = e.target.closest?.('#code-modal');
  if (!modal) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && !e.altKey && !e.shiftKey && e.key?.toLowerCase() === 'f') { e.preventDefault(); e.stopPropagation(); openBar(modal, e.target.matches?.('.bp-code textarea') ? e.target : null); return; }
  if (!live()) return;
  if (mod && !e.altKey && e.key?.toLowerCase() === 'g') { e.preventDefault(); e.stopPropagation(); go(e.shiftKey ? -1 : 1); return; }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeBar(); return; }
  if (e.key === 'Enter' && !e.altKey && e.target.matches?.('.code-find-with')) { e.preventDefault(); e.stopPropagation(); replace(mod); return; }
  if (e.key === 'Enter' && !mod && !e.altKey && e.target.matches?.('.code-find-q')) { e.preventDefault(); e.stopPropagation(); go(e.shiftKey ? -1 : 1); }
}, true);
