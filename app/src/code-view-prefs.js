// The Code Editor view's Wrap and text size (ours, not read on the oracle). The status line holds a Wrap toggle and the
// size with − and + beside it; Cmd+= and Cmd+- (Ctrl off a Mac) step the size through VIEW_SIZES, Cmd+0 goes back to 13.
// Both are kept in this browser for every Code, Markdown and Embed block, never in the page, so there is no undo step.
// Wrap breaks long lines at the view's width; line numbers, Go to line, folds and find still count real lines.
const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
const KEY = 'fe-code-view';
export const VIEW_SIZES = [11, 12, 13, 14, 16, 18, 20];
const DEFAULT = { wrap: false, size: 13 };

// What this browser keeps; anything unreadable, or a store that throws, gives the default.
export function keptView(store) {
  try {
    const v = JSON.parse((store ?? globalThis.localStorage).getItem(KEY) || 'null');
    if (!v || typeof v !== 'object') return { ...DEFAULT };
    return { wrap: v.wrap === true, size: VIEW_SIZES.includes(v.size) ? v.size : DEFAULT.size };
  } catch { return { ...DEFAULT }; }
}
const keep = (v) => { try { globalThis.localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage shut */ } };

// The size one step up (by 1) or down (by -1), stopping at either end: stepSize(13, 1) is 14, stepSize(20, 1) is 20.
export function stepSize(size, by) {
  const at = VIEW_SIZES.indexOf(size), i = at < 0 ? VIEW_SIZES.indexOf(DEFAULT.size) : at;
  return VIEW_SIZES[Math.min(VIEW_SIZES.length - 1, Math.max(0, i + Math.sign(by)))];
}
// The row grows with the text, never under the view's 22.
const rowOf = (size) => Math.max(22, Math.round(size * 1.6));
// The view's code box style: its text size and row, and how the code and its colours break.
export const viewStyle = ({ wrap, size }) => `font-size: ${size}px; line-height: ${rowOf(size)}px; --code-row: ${rowOf(size)}px; --code-wrap: ${wrap ? 'pre-wrap' : 'pre'}`;

export const viewPrefsHtml = (v = keptView()) => `<div class="code-view-prefs"><button type="button" class="code-view-wrap" data-code-view="wrap" aria-pressed="${v.wrap}">Wrap</button><button type="button" data-code-view="-1" aria-label="Smaller text" title="Smaller text (${MAC ? '⌘-' : 'Ctrl+-'})">−</button><span class="code-view-size" title="Text size (${MAC ? '⌘0' : 'Ctrl+0'} resets)">${v.size} px</span><button type="button" data-code-view="1" aria-label="Larger text" title="Larger text (${MAC ? '⌘=' : 'Ctrl+='})">+</button></div>`;

// The kept look on the open view's code; the lines are drawn anew (an unchanged input, as a fold does) when it changed.
function apply(modal, force = false) {
  const code = modal?.querySelector('.bp-code'), v = keptView();
  if (!code) return;
  const style = viewStyle(v);
  if (!force && code.dataset.view === style) return;
  code.dataset.view = style;
  for (const d of style.split('; ')) { const at = d.indexOf(': '); code.style.setProperty(d.slice(0, at), d.slice(at + 2)); }
  code.classList.add('is-view');
  code.classList.toggle('is-view-wrap', v.wrap);
  const wrapBtn = modal.querySelector('.code-view-wrap'), out = modal.querySelector('.code-view-size');
  if (wrapBtn) wrapBtn.setAttribute('aria-pressed', String(v.wrap));
  if (out) out.textContent = `${v.size} px`;
  modal.querySelector('.bp-code textarea')?.dispatchEvent(new Event('input', { bubbles: true }));
}
function change(modal, next) {
  keep(next);
  apply(modal, true);
}

if (typeof document !== 'undefined') {
  const open = () => { const m = document.getElementById('code-modal'); return m && !m.hidden ? m : null; };
  // The view is drawn anew on a Mode change: the kept look goes back on.
  const watch = (m) => { if (m && !m.dataset.viewWatch) { m.dataset.viewWatch = '1'; new MutationObserver(() => apply(m)).observe(m, { childList: true }); } };
  document.addEventListener('focusin', (e) => { const m = e.target.closest?.('#code-modal'); if (m) { watch(m); apply(m); } }, true);
  document.addEventListener('keydown', (e) => {
    const m = e.target.closest?.('#code-modal');
    if (!m || e.altKey || e.shiftKey && e.key !== '+') return;
    if (!(MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey)) return;
    const v = keptView(), by = e.key === '=' || e.key === '+' || e.code === 'Equal' ? 1 : e.key === '-' || e.code === 'Minus' ? -1 : 0;
    if (!by && e.key !== '0' && e.code !== 'Digit0') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    change(m, { ...v, size: by ? stepSize(v.size, by) : DEFAULT.size });
  }, true);
  // The view stops a click before it reaches the document, so the press is heard on the way down.
  document.addEventListener('click', (e) => {
    const m = open(), b = m && e.target.closest?.('#code-modal [data-code-view]');
    if (!b) return;
    const v = keptView(), what = b.dataset.codeView;
    change(m, what === 'wrap' ? { ...v, wrap: !v.wrap } : { ...v, size: stepSize(v.size, Number(what)) });
  }, true);
}
