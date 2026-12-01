// Code shown as source on the published page (a Code block's pre.source-code, a Markdown block's <pre><code>) gets a
// Wrap button beside its Download and Copy buttons (code-download.js, code-copy.js) when a line is wider than the box.
// Ours, inferred: not read on the oracle. Pressed (aria-pressed true), every code box of the page wraps its long lines at
// the box's edge instead of scrolling sideways; line numbers (code-lines.js) stay on the row a line starts, its rest sits
// under the code's start, and #L marks still cover their lines. The choice is kept in this browser for the whole site
// (localStorage), for the page alone when storage is shut. A box that fits shows no button; print always wraps. The
// editor canvas and Preview are left alone. Runs as page source: it imports nothing and names nothing of its module.

// A box needs wrapping when its unwrapped content is wider than the box (a pixel of rounding spared).
export function needsWrap(scrollWidth, clientWidth) {
  return Number(scrollWidth) - Number(clientWidth) > 1;
}

// The stored choice: '1' is wrapped, anything else (nothing stored, an old value) is not.
export function wrapPref(raw) {
  return raw === '1';
}

export function bindCodeWrap(doc, needs, pref) {
  const win = doc.defaultView;
  if (win.__codeWrap) return;
  win.__codeWrap = true;
  const SEL = '.sqs-code-container pre.source-code, .sqs-block-markdown pre > code';
  const KEY = 'fe-code-wrap';
  let on = false;
  try { on = pref(win.localStorage.getItem(KEY)); } catch { on = false; }
  const style = doc.createElement('style');
  style.textContent = '.code-copy>pre.fe-wrap{white-space:pre-wrap!important;overflow-wrap:anywhere}'
    + '@media print{.code-copy>pre{white-space:pre-wrap!important;overflow-wrap:anywhere}}';
  doc.head.append(style);
  const boxes = () => [...doc.querySelectorAll(SEL)].map((hit) => hit.closest('pre'))
    .filter((pre) => pre.parentElement.classList.contains('code-copy'));
  // Each box wraps or not by the choice; its button shows only while the box, unwrapped, is wider than it is.
  const refresh = () => {
    for (const pre of boxes()) {
      const btn = pre.parentElement.querySelector('.code-wrap-button');
      pre.classList.remove('fe-wrap');
      const wide = needs(pre.scrollWidth, pre.clientWidth);
      pre.classList.toggle('fe-wrap', on);
      if (!btn) continue;
      btn.hidden = !wide;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  };
  const press = () => {
    on = !on;
    try { win.localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage shut: this page keeps it */ }
    refresh();
  };
  const sizes = win.ResizeObserver ? new win.ResizeObserver(() => refresh()) : null;
  const upgrade = () => {
    let fresh = false;
    for (const pre of boxes()) {
      const wrap = pre.parentElement;
      if (wrap.querySelector('.code-wrap-button')) continue;
      const tools = wrap.querySelector(':scope > .code-tools');
      if (!tools) continue;
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'code-wrap-button';
      btn.textContent = 'Wrap';
      btn.setAttribute('aria-label', 'Wrap long lines');
      btn.setAttribute('aria-pressed', 'false');
      btn.hidden = true;
      btn.addEventListener('click', press);
      tools.prepend(btn);
      sizes?.observe(pre);
      fresh = true;
    }
    if (fresh) refresh();
  };
  upgrade();
  win.addEventListener('resize', refresh);
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}

// Runs as source after the Download script (CODE_COPY_SCRIPT), so each box's Copy and Download row is there to join.
export const CODE_WRAP_SCRIPT = `(${bindCodeWrap})(document, ${needsWrap}, ${wrapPref});`;
