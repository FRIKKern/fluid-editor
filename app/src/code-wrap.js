// Code shown as source on the published page (page.html, exportPage): a Code block's pre.source-code gets a Wrap button
// beside its Copy and Download buttons when a line is wider than the box. Ours, inferred: not read on the oracle. Pressed
// (aria-pressed true), lines wrap at the box's edge, each wrapped line's rest indented under its start, its number
// (code-lines.js) beside its first row and #L marks on the same lines; pressed again, the box scrolls sideways. The
// choice is kept in this browser for every code box of the site (for the page alone when storage is shut). A box that
// fits shows no button; print always wraps. The editor canvas shows none. Runs as page source (CODE_COPY_SCRIPT), so
// bindCodeWrap names nothing outside itself: needsWrap and wrapPref are handed in.

// Whether a box needs the button: its code, unwrapped, is wider than the box.
export function needsWrap(scrollWidth, clientWidth) {
  return Number(scrollWidth) > Number(clientWidth) + 1;
}

// The kept choice: '1' is wrapped; anything else (nothing kept, storage shut, a stray value) is not.
export function wrapPref(raw) {
  return raw === '1';
}

export function bindCodeWrap(doc, needs, pref) {
  const win = doc.defaultView;
  if (win.__codeWrap) return;
  win.__codeWrap = true;
  const KEY = 'fe-code-wrap';
  const SEL = '.sqs-code-container pre.source-code';
  let on = false;
  try { on = pref(win.localStorage.getItem(KEY)); } catch {}
  const style = doc.createElement('style');
  // A numbered line (code-lines.js) turns block so its rest wraps under its start, 2ch in; text-indent pulls the
  // first row (and the number drawn before it) back, so the number stays beside the row it starts.
  const WRAP = 'white-space:pre-wrap!important;overflow-wrap:anywhere;word-break:normal';
  const LINE = 'display:block;padding-left:2ch;text-indent:-2ch';
  style.textContent = `pre.source-code.fe-wrap{${WRAP}}pre.source-code.fe-wrap .fe-line{${LINE}}`
    + `@media print{pre.source-code{${WRAP}}pre.source-code.fe-lined .fe-line{${LINE}}.code-wrap-button{display:none!important}}`;
  doc.head.append(style);
  const boxes = new Map();
  // Measured unwrapped: a wrapped box never scrolls, so its own widths would always say it fits.
  const fit = (pre, btn) => {
    pre.classList.remove('fe-wrap');
    const wide = needs(pre.scrollWidth, pre.clientWidth);
    pre.classList.toggle('fe-wrap', on);
    btn.hidden = !wide;
  };
  const paint = () => {
    for (const [pre, btn] of boxes) {
      if (!pre.isConnected) { boxes.delete(pre); continue; }
      btn.setAttribute('aria-pressed', String(on));
      fit(pre, btn);
    }
  };
  const ro = win.ResizeObserver ? new win.ResizeObserver(() => paint()) : null;
  const upgrade = () => {
    for (const pre of doc.querySelectorAll(SEL)) {
      const wrap = pre.parentElement;
      // Beside Download and Copy, which code-download.js gathers in .code-tools (its script runs just before this one).
      const tools = wrap.classList.contains('code-copy') && wrap.querySelector(':scope > .code-tools');
      if (!tools || tools.querySelector(':scope > .code-wrap-button')) continue;
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'code-wrap-button';
      btn.textContent = 'Wrap';
      btn.setAttribute('aria-label', 'Wrap long lines');
      btn.setAttribute('aria-pressed', String(on));
      btn.addEventListener('click', () => {
        on = !on;
        try { win.localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
        paint();
      });
      tools.prepend(btn);
      boxes.set(pre, btn);
      fit(pre, btn);
      if (ro) ro.observe(wrap);
    }
  };
  upgrade();
  if (!ro) win.addEventListener('resize', paint);
  // Web fonts change the code's width once they load.
  doc.fonts?.ready?.then(paint, () => {});
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}

export const CODE_WRAP_SCRIPT = `(${bindCodeWrap})(document, ${needsWrap}, ${wrapPref});`;
