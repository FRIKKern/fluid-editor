// Changes in the Code Editor view (ours, not read on the oracle). The view keeps the text it had when it opened; the
// Changes button in its status line, beside Wrap, turns on a band in the gutter: green for a line added, blue for a line
// changed, a small red wedge where lines were taken out, and says how many (Changes 3). Pointing at a blue or red mark
// shows the old line or lines in a small box with Put back, which writes them back in place as one edit of the field, so
// the view's own typing undo takes it back. The marks sit on real lines, so folds and Wrap keep them. The kept text goes
// when the view closes; nothing reaches the page, Preview or Export HTML.
import { fullOf } from './code-fold.js';
import { write } from './code-keys.js';

// The line pairs both texts share in order, between the common head and tail; a middle too big to compare is one block.
function sameLines(a, b) {
  const n = a.length, m = b.length;
  if (n * m > 4e6) return [];
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = [];
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === b[j]) { out.push([i, j]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  return out;
}
// Each line of after that is new or changed since before, and each place lines were taken out: 1-based lines of after,
// a removed row sitting after its line (0: before the first). lineChanges('a\nb', 'a') is [{ line: 1, kind: 'removed', old: 'b' }].
export function lineChanges(before, after) {
  const a = String(before).split('\n'), b = String(after).split('\n'), out = [];
  let head = 0, tail = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const midA = a.slice(head, a.length - tail), midB = b.slice(head, b.length - tail);
  let i = 0, j = 0;
  for (const [si, sj] of [...sameLines(midA, midB), [midA.length, midB.length]]) {
    const olds = midA.slice(i, si), news = midB.slice(j, sj), both = Math.min(olds.length, news.length);
    for (let k = 0; k < news.length; k++) out.push(k < both ? { line: head + j + k + 1, kind: 'changed', old: olds[k] } : { line: head + j + k + 1, kind: 'added' });
    if (olds.length > both) out.push({ line: head + j + both, kind: 'removed', old: olds.slice(both).join('\n') });
    i = si + 1; j = sj + 1;
  }
  return out;
}
// The button's words: Changes, and how many with any.
export const changesLabel = (list) => (list.length ? `Changes ${list.length}` : 'Changes');
// after with one change undone: a changed line's old text in its place, removed lines back after theirs, an added line out.
// before is the kept text the change was read against; the change carries its own old lines, so it is not read again.
export function putBack(after, change, before) {
  const lines = String(after).split('\n'), at = change.line;
  if (change.kind === 'changed') lines.splice(at - 1, 1, ...change.old.split('\n'));
  else if (change.kind === 'removed') lines.splice(at, 0, ...change.old.split('\n'));
  else if (change.kind === 'added' && lines.length > 1) lines.splice(at - 1, 1);
  return lines.join('\n');
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The view's band and box: modal is #code-modal, shown by un-hiding it and drawn anew after a Mode pick, Undo or Redo.
export function bindCodeChanges(modal) {
  let kept = null, on = false, seen = null, list = [], box = null, hideAt = 0;
  const field = () => modal.querySelector('.bp-code textarea');
  const changesNow = () => {
    const f = field(), text = f ? fullOf(f) : null;
    if (kept === null || text === null) return [];
    if (text !== seen) { seen = text; list = lineChanges(kept, text); }
    return list;
  };
  const closeBox = () => { box?.remove(); box = null; };
  // The marks on the gutter's rows, each row's real line read from its number; the button's count.
  const paint = () => {
    const btn = modal.querySelector('[data-code-changes]'), rows = changesNow();
    if (btn && btn.textContent !== changesLabel(rows)) btn.textContent = changesLabel(rows); // only when new: a write is seen again
    btn?.setAttribute('aria-pressed', String(on));
    const by = new Map();
    if (on) for (const c of rows) { const r = by.get(c.line) || {}; if (c.kind === 'removed') r.cut = c; else r.mark = c; by.set(c.line, r); }
    for (const n of modal.querySelectorAll('.bp-code-n')) {
      const line = parseInt(n.firstChild?.textContent, 10), r = by.get(line), top = line === 1 && by.get(0);
      n.classList.toggle('is-chg-added', r?.mark?.kind === 'added');
      n.classList.toggle('is-chg-changed', r?.mark?.kind === 'changed');
      n.classList.toggle('is-chg-cut', !!r?.cut);
      n.classList.toggle('is-chg-cut-top', !!top?.cut);
    }
  };
  // The box beside a row: the old line or lines, and Put back.
  const openBox = (n) => {
    const line = parseInt(n.firstChild?.textContent, 10), rows = changesNow();
    const c = (n.classList.contains('is-chg-changed') && rows.find((x) => x.line === line && x.kind === 'changed'))
      || (n.classList.contains('is-chg-cut') && rows.find((x) => x.line === line && x.kind === 'removed'))
      || (n.classList.contains('is-chg-cut-top') && rows.find((x) => x.line === 0 && x.kind === 'removed'));
    const code = n.closest('.bp-code');
    if (!c || !code || (box?.row === n && box.isConnected)) return;
    closeBox();
    box = document.createElement('div');
    box.className = 'code-changes-box';
    box.innerHTML = `<pre>${esc(c.old)}</pre><button type="button" data-code-put-back>Put back</button>`;
    box.change = c;
    box.row = n;
    const q = n.getBoundingClientRect(), base = code.getBoundingClientRect();
    box.style.top = `${q.bottom - base.top}px`;
    box.style.left = `${q.right - base.left + 4}px`;
    code.append(box);
  };
  const putBackNow = () => {
    const f = field(), c = box?.change;
    if (!f || !c || kept === null) return;
    const text = fullOf(f), next = putBack(text, c, kept);
    closeBox();
    if (next === text) return;
    const at = Math.min(next.length, next.split('\n').slice(0, c.kind === 'removed' ? c.line : c.line - 1).reduce((s, l) => s + l.length + 1, 0)); // the old line's start
    f.focus();
    write(f, { value: next, start: at, end: at });
  };

  // Shown: the text as it opens is kept; hidden: it goes. A new drawing of the gutter gets the marks again.
  new MutationObserver(() => {
    if (modal.hidden) { kept = null; seen = null; list = []; on = false; closeBox(); return; }
    if (kept === null && field()) kept = fullOf(field());
    paint();
  }).observe(modal, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
  modal.addEventListener('mousedown', (e) => { if (e.target.closest('[data-code-changes], [data-code-put-back]')) e.preventDefault(); });
  modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-code-changes]')) { on = !on; if (!on) closeBox(); paint(); return; }
    if (e.target.closest('[data-code-put-back]')) { putBackNow(); return; }
    const n = on && e.target.closest('.bp-code-n:is(.is-chg-changed, .is-chg-cut, .is-chg-cut-top)');
    if (n) openBox(n);
  });
  modal.addEventListener('mouseover', (e) => {
    if (!on) return;
    if (e.target.closest('.code-changes-box')) { clearTimeout(hideAt); return; }
    const n = e.target.closest('.bp-code-n:is(.is-chg-changed, .is-chg-cut, .is-chg-cut-top)');
    if (n) { clearTimeout(hideAt); openBox(n); return; }
    if (box) { clearTimeout(hideAt); hideAt = setTimeout(closeBox, 400); }
  });
  modal.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box) { e.preventDefault(); e.stopImmediatePropagation(); closeBox(); field()?.focus(); } }, true);
}
