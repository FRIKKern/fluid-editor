// Find in the Code Editor view (ours, not read on the oracle): Cmd+F opens a bar at the top of the view, typing marks every
// match under the text and shows "2 of 5", Enter and Shift+Enter select the next and previous match, opening a fold over
// it, and Escape shuts the bar before the view. editor.js takes codeLines from here, so its painter draws the marks.
import { codeLines as look, gutterWidth } from './code-look.js';
import { fullOf, showRange } from './code-fold.js';

export { gutterWidth };
let bar = null, hits = [], at = 0;
const live = () => !!bar?.isConnected && !bar.closest('[hidden]');
const field = () => bar.closest('.code-modal-box')?.querySelector('.bp-code textarea');
const query = () => bar.querySelector('input').value;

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
function openBar(modal) {
  if (!live() || !modal.contains(bar)) {
    bar?.remove();
    bar = document.createElement('div');
    bar.className = 'code-find';
    bar.setAttribute('role', 'search');
    bar.innerHTML = '<input type="text" aria-label="Find" placeholder="Find" spellcheck="false"><span class="code-find-count" aria-live="polite"></span>';
    modal.querySelector('.code-modal-head').append(bar);
    bar.querySelector('input').addEventListener('input', () => { at = 0; go(0); });
    at = 0;
  }
  bar.querySelector('input').focus();
  bar.querySelector('input').select();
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
  if (mod && !e.altKey && !e.shiftKey && e.key?.toLowerCase() === 'f') { e.preventDefault(); e.stopPropagation(); openBar(modal); return; }
  if (!live()) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeBar(); return; }
  if (e.key === 'Enter' && !mod && !e.altKey && bar.contains(e.target)) { e.preventDefault(); e.stopPropagation(); go(e.shiftKey ? -1 : 1); }
}, true);
