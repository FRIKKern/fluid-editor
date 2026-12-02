// Focus view (ours, not read on the oracle): Cmd+. (Ctrl+. off a Mac), with no menu or dialog open, hides the top bar,
// the block toolbar, the section chrome (outlines, Add Section bars), the canvas's labels, handles and grid, and the
// canvas takes the window's height. Text is still written in and blocks still picked; the pick shows as its thin ring.
// Cmd+. again, Escape with nothing picked, or the pointer held at the window's top edge brings the bars back. Preview
// turns it off. Kept for the session, no undo step, never in the page. Cmd+Shift+. stays Show Hidden Blocks.

const KEY = 'fe-focus-view';
const CLS = 'is-focus-view';

export const isFocusKey = (e) => !!(e && (e.metaKey || e.ctrlKey)) && !e.shiftKey && !e.altKey && !e.repeat && e.code === 'Period';

// The editor's own page: the bars and chrome around the canvas.
export const focusCss = () => [
  `body.${CLS} #top-bar, body.${CLS} #block-toolbar, body.${CLS} #section-chrome, body.${CLS} #phone-lines { display: none !important; }`,
  `.fe-focus-pill { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 30060; padding: 8px 14px; border-radius: 16px; background: rgba(14, 14, 14, 0.88); color: #fff; font: 500 12px/16px "Helvetica Neue", Helvetica, Arial, sans-serif; white-space: nowrap; pointer-events: none; transition: opacity 0.3s; }`,
  '.fe-focus-pill.is-gone { opacity: 0; }',
].join('\n');

// Inside the canvas: the grid, labels, handles and the outer ring go; the pick keeps its inner 1px ring.
export const frameFocusCss = () => [
  `html.${CLS} .fe-grid-row, html.${CLS} .fe-grid-num, html.${CLS} .fe-grid-guide, html.${CLS} .fe-label, html.${CLS} .fe-handle, html.${CLS} .fe-lock, html.${CLS} .fe-center-line { display: none !important; }`,
  `html.${CLS} .fe-indicator::after { display: none !important; }`,
].join('\n');

const OPEN = '[role="dialog"]:not([hidden]), [role="alertdialog"]:not([hidden]), [role="menu"]:not([hidden]), [role="listbox"]:not([hidden])';
const shown = (el) => el.getClientRects().length > 0;

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  let on = (() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } })();
  let edgeTimer = 0, pill = null, pillTimer = 0;
  const frame = () => document.getElementById('site-frame');
  const fdoc = () => { try { return frame()?.contentDocument || null; } catch { return null; } };
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');

  const style = document.createElement('style');
  style.id = 'fe-focus-style';
  style.textContent = focusCss();
  document.head.append(style);

  const paintFrame = () => {
    const d = fdoc();
    if (!d?.documentElement) return;
    if (!d.getElementById('fe-focus-style') && d.head) {
      const s = d.createElement('style');
      s.id = 'fe-focus-style';
      s.textContent = frameFocusCss();
      d.head.append(s);
    }
    d.documentElement.classList.toggle(CLS, on);
  };
  const paint = () => { document.body.classList.toggle(CLS, on); paintFrame(); };

  const say = () => {
    clearTimeout(pillTimer);
    pill?.remove();
    pill = document.createElement('div');
    pill.className = 'fe-focus-pill';
    pill.setAttribute('role', 'status');
    pill.textContent = `Focus view · ${mac ? 'Cmd' : 'Ctrl'}+. to leave`;
    document.body.append(pill);
    const p = pill;
    pillTimer = setTimeout(() => { p.classList.add('is-gone'); pillTimer = setTimeout(() => { p.remove(); if (pill === p) pill = null; }, 300); }, 2000);
  };

  const set = (v) => {
    if (on === v) return;
    on = v;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    clearTimeout(edgeTimer);
    paint();
    if (on) say(); else { clearTimeout(pillTimer); pill?.remove(); pill = null; }
  };

  const previewing = () => document.body.classList.contains('is-preview');
  const anyOpen = () => [...document.querySelectorAll(OPEN)].some(shown);
  const picked = () => {
    const tb = document.getElementById('block-toolbar'), text = document.getElementById('text-bar');
    return (tb && !tb.hidden) || (text && !text.hidden) || !!fdoc()?.querySelector('.fe-indicator');
  };

  const onKey = (e) => {
    if (isFocusKey(e)) {
      if (previewing() || anyOpen()) return;
      e.preventDefault();
      set(!on);
      return;
    }
    // Read before the editor's own Escape drops the pick: with a block picked, Escape only drops it.
    if (on && e.key === 'Escape' && !e.metaKey && !e.ctrlKey && !e.altKey && !anyOpen() && !picked()) set(false);
  };

  // Held at the window's top edge for a moment: the bars come back.
  const onMove = (y) => {
    if (!on) return;
    if (y > 3) { clearTimeout(edgeTimer); edgeTimer = 0; return; }
    if (!edgeTimer) edgeTimer = setTimeout(() => { edgeTimer = 0; set(false); }, 400);
  };

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('pointermove', (e) => onMove(e.clientY), true);

  const hook = () => {
    const d = fdoc(), w = d?.defaultView;
    if (!w || w.__feFocusHooked) return;
    w.__feFocusHooked = true;
    w.addEventListener('keydown', onKey, true);
    w.addEventListener('pointermove', (e) => onMove((frame()?.getBoundingClientRect().top || 0) + e.clientY), true);
  };
  const onFrame = () => { hook(); paintFrame(); };
  const f = frame();
  f?.addEventListener('load', onFrame);
  if (fdoc()?.readyState === 'complete') onFrame();

  // Preview turns it off.
  new MutationObserver(() => { if (on && previewing()) set(false); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  if (on && previewing()) on = false;
  paint();
}
