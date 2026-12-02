// The Code Editor view's Wrap and text size (ours, not read on the oracle). The status line holds a Wrap toggle and the
// size with − and + beside it; Cmd+= and Cmd+- (Ctrl off a Mac) in the view step the size along VIEW_SIZES, Cmd+0 goes
// back to the size the view has always had. Wrap breaks long lines at the view's width; the line numbers, Go to line,
// folds and find still count real lines. Both are kept in this browser for every Code, Markdown and Embed view, never in
// the page, so there is no undo step. They reach the view as CSS variables on the document (code-goto.css), so a view
// drawn anew, as after a Mode pick, has them at once.
export const VIEW_SIZES = [11, 12, 13, 14, 16, 18, 20];
export const VIEW_SIZE = 14; // the view's text size before this, .bp-code in editor-shell.css
const KEY = 'fluid-editor:code-view:v1';
const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');

// The next size along VIEW_SIZES, by 1 or -1; the ends stay where they are.
export function stepSize(size, by) {
  const at = VIEW_SIZES.indexOf(size), i = at < 0 ? VIEW_SIZES.indexOf(VIEW_SIZE) : at;
  return VIEW_SIZES[Math.min(VIEW_SIZES.length - 1, Math.max(0, i + Math.sign(by)))];
}
// What this browser kept; anything unread or unknown is the view as it always was.
export function keptView(store) {
  try {
    const v = JSON.parse((store === undefined ? globalThis.localStorage : store)?.getItem(KEY) || '{}');
    return { wrap: v?.wrap === true, size: VIEW_SIZES.includes(v?.size) ? v.size : VIEW_SIZE };
  } catch { return { wrap: false, size: VIEW_SIZE }; }
}
function keepView(v) {
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify({ wrap: !!v.wrap, size: v.size })); } catch {}
}
// The CSS variables the view reads (code-goto.css): the rows grow with the text, 22px at 14px as now.
export const viewStyle = ({ wrap, size }) => `--code-view-ws:${wrap ? 'pre-wrap' : 'pre'};--code-view-size:${size}px;--code-view-lh:${Math.round(size * 22 / VIEW_SIZE)}px`;

// The status line's controls, drawn with the view (code-goto.js).
export const viewPrefsHtml = ({ wrap, size } = keptView()) => `<div class="code-view-prefs"><button type="button" class="code-view-wrap" data-code-view="wrap" aria-pressed="${wrap}" title="Wrap long lines">Wrap</button><button type="button" class="code-view-changes" data-code-changes aria-pressed="false" title="Mark the lines changed since the view opened">Changes</button><button type="button" data-code-view="-1" aria-label="Smaller text" title="Smaller text (${MAC ? '⌘−' : 'Ctrl+−'})">−</button><span class="code-view-size" aria-live="polite">${size}px</span><button type="button" data-code-view="1" aria-label="Larger text" title="Larger text (${MAC ? '⌘=' : 'Ctrl+='})">+</button></div>`;

function apply(v) {
  const root = document.documentElement;
  for (const d of viewStyle(v).split(';')) { const [k, val] = d.split(':'); root.style.setProperty(k, val); }
}
// A change kept, shown on the controls, and the code painted again for its new rows and gutter.
function set(modal, v) {
  keepView(v);
  apply(v);
  modal.querySelector('.code-view-wrap')?.setAttribute('aria-pressed', String(v.wrap));
  const out = modal.querySelector('.code-view-size');
  if (out) out.textContent = `${v.size}px`;
  modal.querySelector('.bp-code textarea')?.dispatchEvent(new Event('input', { bubbles: true }));
}

if (typeof document !== 'undefined') {
  apply(keptView());
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  document.addEventListener('keydown', (e) => {
    const modal = e.target.closest?.('#code-modal');
    const keys = MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
    if (!modal || !keys || e.altKey) return;
    const v = keptView();
    if (e.code === 'Equal' || e.key === '=' || e.key === '+') { stop(e); set(modal, { ...v, size: stepSize(v.size, 1) }); }
    else if (e.code === 'Minus' || e.key === '-') { stop(e); set(modal, { ...v, size: stepSize(v.size, -1) }); }
    else if (!e.shiftKey && (e.code === 'Digit0' || e.key === '0')) { stop(e); set(modal, { ...v, size: VIEW_SIZE }); }
  }, true);
  // The view stops a click before it reaches the document, so the press is heard on the way down.
  document.addEventListener('click', (e) => {
    const modal = e.target.closest?.('#code-modal'), btn = e.target.closest?.('[data-code-view]');
    if (!modal || !btn) return;
    const v = keptView(), by = btn.dataset.codeView;
    set(modal, by === 'wrap' ? { ...v, wrap: !v.wrap } : { ...v, size: stepSize(v.size, Number(by)) });
  }, true);
  // A press keeps the caret and selection in the code.
  document.addEventListener('mousedown', (e) => { if (e.target.closest?.('#code-modal [data-code-view]')) e.preventDefault(); }, true);
}
