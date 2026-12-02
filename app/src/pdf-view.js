// A published link or Button to a .pdf file opens the document in a reader dialog over the page on a computer, so
// the visitor stays on the site (ours, not read on the oracle). The frame is the browser's own PDF view, titled by
// the link's words; a top bar holds the file name, Download (the file under its name), Open in a new tab and Close.
// Escape, Close, a press beside the reader and Back end it, and the focus goes back to the link; Tab stays inside.
// On a phone or tablet (767px or narrower, or no fine pointer) the link opens the file as before: phone browsers
// cannot show a PDF in a frame. A link set to open a new tab, a press with a modifier key or a middle press keep
// the browser's own behaviour. Another site's PDF whose frame has not loaded in 3 s opens in a new tab instead.
// The page under it holds still through the root's feScroll and feUnlock (lightbox.js). It runs as PDF_VIEW_SCRIPT,
// part of LIGHTBOX_SCRIPT, so it names nothing outside itself.

// The file name a link to a PDF shows ('menu.pdf' for '/files/menu.pdf?v=2'), or null for anything else.
export function pdfTarget(href, here) {
  let u;
  try { u = new URL(String(href ?? '').trim(), here); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  let name = u.pathname.split('/').pop() || '';
  try { name = decodeURIComponent(name); } catch { /* keep it as written */ }
  return /\.pdf$/i.test(name) && name.length > 4 ? name : null;
}

export function bindPdfView(d, target) {
  const w = d.defaultView;
  let from = null, pushed = false, going = 0, wait = 0;
  const box = () => d.querySelector('.fe-pdf-view');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const small = () => !w.matchMedia || w.matchMedia('(max-width: 767px)').matches || !w.matchMedia('(pointer: fine)').matches;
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
  const open = (a, url, name) => {
    const words = (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim() || name;
    const btn = 'display:inline-flex;align-items:center;height:36px;padding:0 14px;border:1px solid rgba(255,255,255,.35);border-radius:4px;background:none;color:#fff;font:inherit;font-size:14px;text-decoration:none;cursor:pointer';
    const b = d.createElement('div');
    b.className = 'fe-pdf-view';
    b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', words);
    b.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.8);font-family:system-ui,sans-serif';
    b.innerHTML = '<div class="fe-pdf-view-panel" style="display:flex;flex-direction:column;width:min(1100px,94vw);height:92vh;background:#222;border-radius:6px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.5)">'
      + '<div class="fe-pdf-view-bar" style="display:flex;align-items:center;gap:8px;padding:8px 10px 8px 16px;color:#fff">'
      + `<span class="fe-pdf-view-name" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px">${esc(name)}</span>`
      + `<a class="fe-pdf-view-download" href="${esc(url)}" download="${esc(name)}" style="${btn}">Download</a>`
      + `<a class="fe-pdf-view-tab" href="${esc(url)}" target="_blank" rel="noopener" style="${btn}">Open in a new tab</a>`
      + `<button type="button" class="fe-pdf-view-close" style="${btn}">Close</button></div>`
      + `<iframe class="fe-pdf-view-frame" title="${esc(words)}" style="flex:1;width:100%;border:0;background:#525659"></iframe></div>`;
    const f = b.querySelector('iframe');
    let other = false;
    try { other = new URL(url).origin !== w.location.origin; } catch { other = true; }
    if (other) {
      // Another site may refuse to be framed; a frame that has not loaded in 3 s gives way to a new tab.
      f.addEventListener('load', () => w.clearTimeout(wait), { once: true });
      wait = w.setTimeout(() => { if (box() !== b) return; close(); w.open(url, '_blank', 'noopener'); }, 3000);
    }
    f.src = url;
    from = a;
    d.body.append(b);
    if (!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches) b.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
    lock();
    if (!w.frameElement) { w.history.pushState({ fePdfView: true }, ''); pushed = true; }
    b.querySelector('.fe-pdf-view-close').focus();
  };
  d.addEventListener('click', (e) => {
    const b = box();
    if (b) {
      if (e.target.closest?.('.fe-pdf-view-close') || !e.target.closest?.('.fe-pdf-view-panel')) { e.preventDefault(); close(); }
      return;
    }
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || small()) return;
    const a = e.target.closest?.('a[href]');
    if (!a || (a.target && a.target !== '_self')) return;
    const name = target(a.href, w.location.href);
    if (!name) return;
    e.preventDefault();
    open(a, a.href, name);
  });
  d.addEventListener('keydown', (e) => {
    const b = box();
    if (!b) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const all = [...b.querySelectorAll('a, button, iframe')], i = all.indexOf(d.activeElement);
    e.preventDefault();
    all[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
  });
  d.addEventListener('focusin', (e) => { const b = box(); if (b && !b.contains(e.target)) b.querySelector('.fe-pdf-view-close').focus(); });
  // Our own back() fires a popstate too: that one is not the visitor's Back.
  w.addEventListener('popstate', () => {
    if (going) { going--; return; }
    if (box() && pushed) close(true);
  });
}

export const PDF_VIEW_SCRIPT = `(${bindPdfView})(document, ${pdfTarget});`;
