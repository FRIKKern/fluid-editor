// A published Button or text link to a PDF (the links file-links.js marks PDF) opens the document in a large dialog
// over the page on a computer, so the visitor stays on the site (ours, a common site pattern; not read on the oracle):
// the browser's own PDF view in a frame titled by the link's words, and a top bar with the file name, Download, Open
// in a new tab and Close. Escape, Close, a press outside and Back end it, and the focus goes back to the link; Tab
// stays inside while it is open. On phones and tablets (767px or narrower, or no fine pointer) the link opens the file
// as before, since their browsers do not show a PDF in a frame. A link set to open in a new tab, a press with a
// modifier key or a middle press keep the browser's own behaviour. Another site's PDF whose frame has not loaded in
// 3 s opens in a new tab instead. Less motion: no fade. It runs as PDF_VIEW_SCRIPT, part of LIGHTBOX_SCRIPT, so it
// names nothing outside itself.

// The file name of a link to a PDF, 'menu.pdf' for '/files/menu.pdf?v=2'; null for a page or another scheme.
export function pdfTarget(href, here) {
  let u;
  try { u = new URL(String(href ?? '').trim(), here); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  let name = u.pathname.split('/').pop() || '';
  try { name = decodeURIComponent(name); } catch { /* keep it as written */ }
  return /\.pdf$/i.test(name) ? name : null;
}

export function bindPdfView(d, target) {
  const w = d.defaultView;
  let from = null, pushed = false, going = 0, wait = 0;
  const box = () => d.querySelector('.fe-pdf-view');
  const small = () => w.matchMedia('(max-width: 767px)').matches || !w.matchMedia('(pointer: fine)').matches;
  const still = () => w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // The link's own words, without the 'PDF' mark, the screen reader's ', PDF file' and the new-tab words.
  const wordsOf = (a, name) => {
    const c = a.cloneNode(true);
    c.querySelectorAll('.fe-file-kind, .fe-sr, .fe-new-tab-arrow').forEach((x) => x.remove());
    return c.textContent.replace(/\s+/g, ' ').trim() || (a.getAttribute('aria-label') || '').replace(/,\s*PDF file$/i, '').trim() || name;
  };
  const lock = () => {
    const r = d.documentElement;
    if (r.feScroll) { r.feScroll.n++; return; }
    const bar = w.innerWidth - r.clientWidth;
    const k = r.feScroll = { n: 1, o: r.style.overflow, p: r.style.paddingRight, x: w.scrollX, y: w.scrollY };
    r.style.overflow = 'hidden';
    if (bar > 0) r.style.paddingRight = (parseFloat(w.getComputedStyle(r).paddingRight) + bar) + 'px';
    r.feUnlock = (all) => {
      if (r.feScroll !== k || (--k.n > 0 && !all)) return;
      r.style.overflow = k.o; r.style.paddingRight = k.p;
      delete r.feScroll; delete r.feUnlock;
      w.scrollTo({ left: k.x, top: k.y, behavior: 'instant' });
    };
  };
  const close = (popped) => {
    const b = box();
    if (!b) return;
    w.clearTimeout(wait);
    b.remove();
    if (pushed) { pushed = false; if (!popped) { going++; w.history.back(); } }
    d.documentElement.feUnlock?.();
    if (from?.isConnected) from.focus();
    from = null;
  };
  const open = (a, u, name) => {
    const words = wordsOf(a, name);
    const btn = 'display:inline-flex;align-items:center;height:36px;padding:0 14px;border:1px solid #ccc;border-radius:4px;background:#fff;color:#111;font:500 14px/1 system-ui,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap';
    const b = d.createElement('div');
    b.className = 'fe-pdf-view';
    b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', words);
    b.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.75)'
      + (still() ? '' : ';opacity:0;transition:opacity .2s ease');
    b.innerHTML = '<div class="fe-pdf-view-panel" style="display:flex;flex-direction:column;width:min(1100px,94vw);height:92vh;background:#fff;border-radius:6px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      + '<div class="fe-pdf-view-bar" style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #e5e5e5;background:#fafafa">'
      + `<span class="fe-pdf-view-name" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#111;font:600 15px/1.3 system-ui,sans-serif">${esc(name)}</span>`
      + `<a class="fe-pdf-view-download" href="${esc(u.href)}" download="${esc(name)}" style="${btn}">Download</a>`
      + `<a class="fe-pdf-view-tab" href="${esc(u.href)}" target="_blank" rel="noopener" style="${btn}">Open in a new tab</a>`
      + `<button type="button" class="fe-pdf-view-close" aria-label="Close" style="${btn};padding:0 10px"><svg viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`
      + '</div>'
      + `<iframe class="fe-pdf-view-frame" title="${esc(words)}" style="display:block;flex:1;width:100%;border:0;background:#525659"></iframe>`
      + '</div>';
    const f = b.querySelector('iframe');
    if (u.origin !== w.location.origin) {
      f.addEventListener('load', () => w.clearTimeout(wait), { once: true });
      wait = w.setTimeout(() => { close(); w.open(u.href, '_blank', 'noopener'); }, 3000);
    }
    f.src = u.href;
    from = a;
    d.body.append(b);
    lock();
    if (!still()) w.requestAnimationFrame(() => { b.style.opacity = '1'; });
    if (!w.frameElement) { w.history.pushState({ fePdfView: true }, ''); pushed = true; }
    b.querySelector('.fe-pdf-view-close').focus();
  };
  d.addEventListener('click', (e) => {
    const b = box();
    if (b) {
      if (e.target.closest?.('.fe-pdf-view-close') || !e.target.closest?.('.fe-pdf-view-panel')) { e.preventDefault(); close(); }
      return;
    }
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || (a.target && a.target !== '_self')) return;
    const cls = a.getAttribute('class');
    if (cls && !a.classList.contains('sqs-block-button-element')) return;
    const name = target(a.getAttribute('href'), d.baseURI);
    if (!name || small()) return;
    e.preventDefault();
    open(a, new URL(a.getAttribute('href'), d.baseURI), name);
  });
  // Escape ends it; Tab and Shift+Tab go round the bar's controls and the document.
  d.addEventListener('keydown', (e) => {
    const b = box();
    if (!b) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const all = [...b.querySelectorAll('a[href], button, iframe')];
    const at = all.indexOf(d.activeElement);
    const next = e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at < 0 || at === all.length - 1 ? 0 : at + 1);
    e.preventDefault();
    all[next].focus();
  });
  d.addEventListener('focusin', (e) => { const b = box(); if (b && !b.contains(e.target)) b.querySelector('.fe-pdf-view-close').focus(); });
  // Our own back() fires a popstate too: that one is not the visitor's Back.
  w.addEventListener('popstate', () => {
    if (going) { going--; return; }
    if (box() && pushed) close(true);
  });
}

export const PDF_VIEW_SCRIPT = `(${bindPdfView})(document, ${pdfTarget});`;
