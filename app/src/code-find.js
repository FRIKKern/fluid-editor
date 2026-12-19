// Find in the Code Editor view (ours, not read on the oracle): Cmd+F opens a bar at the top of the view, typing marks every
// match under the text and shows "2 of 5", Enter and Shift+Enter select the next and previous match, opening a fold over
// it, and Escape shuts the bar before the view. Cmd+F over a one-line selection in the code starts from those words, and
// Cmd+G and Cmd+Shift+G step from the code too, leaving the focus there. Its Replace box swaps the picked match (Enter, or
// Replace) and steps on, or every match (Cmd+Enter, or Replace All), as one edit of the field that one undo takes back.
// editor.js takes codeLines from here, so its painter draws the marks.
import { codeLines as look, gutterWidth } from './code-look.js';
import { FOLD_MARK, fullOf, realOf, showRange } from './code-fold.js';
import { write } from './code-keys.js';
import { sameMarks } from './code-same.js'; // a selected word's other uses (code-same.js)
import './code-goto.js'; // Go to line: its keys go first, so Ctrl+G on a Mac is not Find next

export { gutterWidth };
let bar = null, hits = [], at = 0;
const live = () => !!bar?.isConnected && !bar.closest('[hidden]');
const field = () => bar.closest('.code-modal-box')?.querySelector('.bp-code textarea');
const query = () => bar.querySelector('.code-find-q').value;

// Every place q starts in text: any case unless matchCase (and only the same case where lower-casing changes the
// text's length), and with wholeWord only where no letter, digit or underscore touches it on either side.
const WORD = /[\p{L}\p{N}_]/u;
export function matchesOf(text, q, { matchCase = false, wholeWord = false } = {}) {
  const fold = !matchCase && text.toLowerCase().length === text.length, hay = fold ? text.toLowerCase() : text, needle = fold ? q.toLowerCase() : q, out = [];
  if (!needle) return out;
  for (let i = hay.indexOf(needle); i >= 0;) {
    const ok = !wholeWord || (!WORD.test(text[i - 1] ?? '') && !WORD.test(text[i + needle.length] ?? ''));
    if (ok) out.push(i);
    i = hay.indexOf(needle, i + (ok ? needle.length : 1));
  }
  return out;
}
// The bar's Match Case and Whole Word switches.
const pressed = (k) => bar.querySelector(`[data-find-opt="${k}"]`)?.getAttribute('aria-pressed') === 'true';
function toggle(k) {
  const b = bar.querySelector(`[data-find-opt="${k}"]`);
  b.setAttribute('aria-pressed', String(!pressed(k)));
  at = 0;
  go(0);
}
function search(text) {
  const q = query();
  hits = matchesOf(text, q, { matchCase: pressed('matchCase'), wholeWord: pressed('wholeWord') });
  at = Math.max(0, Math.min(at, hits.length - 1));
  bar.querySelector('.code-find-count').textContent = hits.length ? `${at + 1} of ${hits.length}` : q ? 'No results' : '';
}
// The view's text while the bar is open: each match marked, the picked one more.
export function codeLines(text, lang, head = null) {
  const f = live() && field(), n = f ? query().length : 0;
  if (!n || text !== fullOf(f)) return look(text, lang, head, sameMarks(text));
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
// Text with each match (n long, at each place in list) swapped for put, built in one pass: re-slicing the whole text
// for each match, last first, grew with the square of the matches (100,000 took about 4 s). Places in order that never
// overlap and end inside the text, as matchesOf gives them, join as the last-to-first slicing left them; any other list
// is still sliced that way.
export function swapMatches(value, list, n, put) {
  // One read of the places, as the old [...list] took: a getter or an iterator is not asked twice.
  const at = [...list];
  let ordered = typeof value === 'string' && typeof put === 'string' && Number.isSafeInteger(n) && n >= 0;
  for (let i = 0, last = 0; ordered && i < at.length; i++) {
    const h = at[i];
    // Only plain numbers are added to, so no valueOf or toString runs before the old loop takes over.
    ordered = Number.isSafeInteger(h) && h >= last && h + n <= value.length;
    if (ordered) last = h + n;
  }
  if (!ordered) {
    for (const h of at.reverse()) value = value.slice(0, h) + put + value.slice(h + n);
    return value;
  }
  let out = '', from = 0;
  for (const h of at) {
    out += value.slice(from, h) + put;
    from = h + n;
  }
  return out + value.slice(from);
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
  const value = swapMatches(fullOf(f), list, n, put);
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
    bar.innerHTML = '<input type="text" class="code-find-q" aria-label="Find" placeholder="Find" spellcheck="false">'
      + '<button type="button" class="code-find-opt" data-find-opt="matchCase" aria-pressed="false" aria-label="Match Case" title="Match Case (Alt+C)">Aa</button>'
      + '<button type="button" class="code-find-opt" data-find-opt="wholeWord" aria-pressed="false" aria-label="Whole Word" title="Whole Word (Alt+W)">ab|</button><span class="code-find-count" aria-live="polite"></span>'
      + '<input type="text" class="code-find-with" aria-label="Replace" placeholder="Replace" spellcheck="false"><button type="button" data-find-replace="one">Replace</button><button type="button" data-find-replace="all">Replace All</button>';
    modal.querySelector('.code-modal-head').append(bar);
    bar.querySelector('.code-find-q').addEventListener('input', () => { at = 0; go(0); });
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-find-replace]'), o = e.target.closest('[data-find-opt]');
      if (b) replace(b.dataset.findReplace === 'all');
      if (o) toggle(o.dataset.findOpt);
    });
    // A switch pressed with the mouse leaves the focus in the Find box.
    bar.addEventListener('mousedown', (e) => { if (e.target.closest('[data-find-opt]')) e.preventDefault(); });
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
  if (e.altKey && !mod && !e.shiftKey && bar.contains(e.target) && (e.code === 'KeyC' || e.code === 'KeyW')) { e.preventDefault(); e.stopPropagation(); toggle(e.code === 'KeyC' ? 'matchCase' : 'wholeWord'); return; }
  if (e.key === 'Enter' && !e.altKey && e.target.matches?.('.code-find-with')) { e.preventDefault(); e.stopPropagation(); replace(mod); return; }
  if (e.key === 'Enter' && !mod && !e.altKey && e.target.matches?.('.code-find-q')) { e.preventDefault(); e.stopPropagation(); go(e.shiftKey ? -1 : 1); }
}, true);
