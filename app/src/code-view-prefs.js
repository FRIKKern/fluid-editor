// The Code Editor view's Wrap and text size (ours, not read on the oracle). The status line holds a Wrap toggle and the
// size with − and + (code-goto.js draws them); Cmd+= and Cmd+- (Ctrl off a Mac) step the size, Cmd+0 goes back to 13.
// Wrap on breaks long lines at the view's width; line numbers, Go to line, folds and find still count real lines. Both
// are kept in this browser for every Code, Markdown and Embed block, never in the page, so there is no undo step.
export const VIEW_SIZES = [11, 12, 13, 14, 16, 18, 20];
const BASE = 13, KEY = 'fluid.codeView';
const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');

// The next size up (by 1) or down (by -1), held at either end: stepSize(13, 1) is 14, stepSize(20, 1) is 20.
export function stepSize(size, by) {
  const at = VIEW_SIZES.indexOf(size), i = at < 0 ? VIEW_SIZES.indexOf(BASE) : at;
  return VIEW_SIZES[Math.min(VIEW_SIZES.length - 1, Math.max(0, i + Math.sign(by)))];
}
// What this browser keeps, or Wrap off at 13 when it keeps nothing, something else, or cannot be read.
export function keptView(store) {
  try {
    const v = JSON.parse(store.getItem(KEY) || '{}');
    return { wrap: v?.wrap === true, size: VIEW_SIZES.includes(v?.size) ? v.size : BASE };
  } catch { return { wrap: false, size: BASE }; }
}
function keep(store, v) { try { store.setItem(KEY, JSON.stringify(v)); } catch { /* storage shut */ } }
// The style on the view's code, gutter and colour layer. 13 is the view's own look, so it adds nothing; the line height
// keeps its 22 at 14 in step with the size, and --code-line holds each row to it.
export function viewStyle({ wrap, size }) {
  const line = Math.round(size * 22 / 14), sized = size !== BASE ? `font-size:${size}px;line-height:${line}px;--code-line:${line}px;` : '';
  return sized + (wrap ? 'white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;' : '');
}
const wrapLabel = (on) => `Wrap: ${on ? 'On' : 'Off'}`;
export const viewPrefsHtml = () => `<div class="code-view"><button type="button" class="code-view-wrap" data-code-view="wrap" aria-pressed="false" title="Wrap long lines">${wrapLabel(false)}</button><button type="button" data-code-view="-1" aria-label="Smaller text" title="Smaller text (${MAC ? '⌘-' : 'Ctrl+-'})">−</button><span class="code-view-size">13px</span><button type="button" data-code-view="1" aria-label="Larger text" title="Larger text (${MAC ? '⌘=' : 'Ctrl+='})">+</button></div>`;

const storeOf = () => { try { return localStorage; } catch { return null; } };
const kept = () => { const s = storeOf(); return s ? keptView(s) : { wrap: false, size: BASE }; };
// The kept look on the open view, and its controls' readout. Cheap, so it runs with every repaint of the status line;
// a view drawn anew (a Mode change) takes it there.
export function applyView(modal) {
  const v = kept(), code = modal.querySelector('.bp-code'), css = viewStyle(v);
  let moved = false;
  if (code) for (const el of code.querySelectorAll('textarea, .bp-code-hl, .bp-code-lines')) {
    if ((el.dataset.viewStyle ?? '') === css) continue; // a view at 13 with Wrap off is as drawn
    for (const k of ['font-size', 'line-height', '--code-line', 'white-space', 'overflow-wrap', 'word-break']) el.style.removeProperty(k);
    for (const [k, val] of css.split(';').filter(Boolean).map((d) => d.split(':'))) if (!el.matches('.bp-code-lines') || /^(font-size|line-height)$/.test(k)) el.style.setProperty(k, val);
    el.dataset.viewStyle = css;
    moved = true;
  }
  const w = modal.querySelector('.code-view-wrap');
  if (w) { w.textContent = wrapLabel(v.wrap); w.setAttribute('aria-pressed', String(v.wrap)); }
  const s = modal.querySelector('.code-view-size');
  if (s) s.textContent = `${v.size}px`;
  // The colours, numbers and caret band are measured anew at the new size or width (the field's input repaints them).
  if (moved) code.querySelector('textarea')?.dispatchEvent(new Event('input', { bubbles: true }));
}
function change(modal, fn) {
  const s = storeOf();
  if (!s) return;
  keep(s, fn(keptView(s)));
  applyView(modal);
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    const modal = e.target.closest?.('#code-modal');
    if (!modal || !(MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey) || e.altKey) return;
    const by = e.key === '=' || e.key === '+' || e.code === 'Equal' ? 1 : (e.key === '-' || e.code === 'Minus') && !e.shiftKey ? -1 : e.key === '0' || e.code === 'Digit0' ? 0 : null;
    if (by === null) return;
    e.preventDefault(); e.stopImmediatePropagation();
    change(modal, (v) => ({ ...v, size: by ? stepSize(v.size, by) : BASE }));
  }, true);
  // The view stops a click before it reaches the document, so the press is heard on the way down.
  document.addEventListener('click', (e) => {
    const modal = e.target.closest?.('#code-modal'), b = modal && e.target.closest('[data-code-view]');
    if (!b) return;
    const k = b.dataset.codeView;
    change(modal, (v) => (k === 'wrap' ? { ...v, wrap: !v.wrap } : { ...v, size: stepSize(v.size, Number(k)) }));
  }, true);
}
