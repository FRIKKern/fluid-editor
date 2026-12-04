// A published Button or text link to a PDF (one file-links.js marks with its kind) opens the document in a large
// dialog over the page on a computer, so the visitor stays on the site (ours, a common site pattern; not read on
// the oracle). The browser's own PDF view fills a frame titled by the link's words; a top bar holds the file name,
// Download (the file under its name), Open in a new tab and Close. Escape, Close, a press beside it and Back end it,
// and the focus goes back to the link; Tab stays inside while it is open. On a phone or tablet (767px wide or less,
// or no fine pointer) the link opens the file as before: phone browsers show no PDF in a frame. A press with a
// modifier key, a middle press or a link set to a new tab keep the browser's own behaviour. Another site's PDF whose
// frame has not loaded in 3 s opens in a new tab instead. Less motion: no fade. It runs as PDF_VIEW_SCRIPT, part of
// LIGHTBOX_SCRIPT (page.html, Export HTML, Export Site), so it names nothing outside itself.

// 'menu.pdf' for '/files/menu.pdf?v=2' on this site, 'a b.PDF' for 'https://other.org/a%20b.PDF'; null for a page,
// another kind of file or a mailto: or tel: address.
export function pdfTarget(href, here) {
  let u;
  try { u = new URL(String(href ?? '').trim(), here); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  let name = u.pathname.split('/').pop();
  if (!/\.pdf$/i.test(name)) return null;
  try { name = decodeURIComponent(name); } catch { /* keep it as written */ }
  return name;
}

export function bindPdfView(d, target) {
  const w = d.defaultView;
  let from = null, pushed = false, going = 0, wait = 0;
  const box = () => d.querySelector('.fe-pdf-view');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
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
  // The link's words without the kind file-links.js adds: 'Menu', not 'Menu PDF, PDF file'.
  const words = (a) => {
    const c = a.cloneNode(true);
    c.querySelectorAll('.fe-file-kind, .fe-sr').forEach((e) => e.remove());
    return c.textContent.replace(/\s+/g, ' ').trim() || (a.getAttribute('aria-label') || '').replace(/, PDF file$/, '').trim();
  };
  const small = () => w.matchMedia('(max-width: 767px)').matches || !w.matchMedia('(pointer: fine)').matches;
  const open = (a, name, u) => {
    const other = u.origin !== w.location.origin, title = words(a) || name;
    const btn = 'display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border:1px solid #ccc;border-radius:4px;background:#fff;color:#111;font:14px/1 system-ui,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap';
    const b = d.createElement('div');
    b.className = 'fe-pdf-view';
    b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-labelledby', 'fe-pdf-view-name');
    b.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7)';
    b.innerHTML = '<div class="fe-pdf-view-panel" style="display:flex;flex-direction:column;width:min(1100px,94vw);height:92vh;background:#fff;border-radius:6px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.4)">'
      + '<div class="fe-pdf-view-bar" style="display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #e5e5e5">'
      + `<span id="fe-pdf-view-name" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 15px/1.3 system-ui,sans-serif;color:#111">${esc(name)}</span>`
      + `<a class="fe-pdf-view-download" href="${esc(u.href)}" download="${esc(name)}"${other ? ' target="_blank" rel="noopener"' : ''} style="${btn}">Download</a>`
      + `<a class="fe-pdf-view-tab" href="${esc(u.href)}" target="_blank" rel="noopener" style="${btn}">Open in a new tab</a>`
      + `<button type="button" class="fe-pdf-view-close" style="${btn}">Close</button></div>`
      + `<iframe class="fe-pdf-view-frame" title="${esc(title)}" style="flex:1;width:100%;border:0;background:#eee"></iframe></div>`;
    const f = b.querySelector('iframe');
    if (other) {
      // Another site may refuse the frame; then the file opens in a new tab after all.
      f.addEventListener('load', () => w.clearTimeout(wait), { once: true });
      wait = w.setTimeout(() => {
        if (box() !== b) return;
        const tab = w.open(u.href, '_blank');
        if (!tab) return;
        tab.opener = null;
        close();
      }, 3000);
    }
    f.src = u.href;
    from = a;
    d.body.append(b);
    lock();
    if (!w.matchMedia('(prefers-reduced-motion: reduce)').matches) b.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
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
    if (!a || !a.querySelector('.fe-file-kind') || (a.target && a.target !== '_self') || small()) return;
    const name = target(a.getAttribute('href'), w.location.href);
    if (!name) return;
    let u; try { u = new URL(a.getAttribute('href'), w.location.href); } catch { return; }
    e.preventDefault();
    open(a, name, u);
  });
  d.addEventListener('keydown', (e) => {
    const b = box();
    if (!b) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const all = [...b.querySelectorAll('a[href], button, iframe')], i = all.indexOf(d.activeElement);
    const next = i < 0 ? all[0] : (e.shiftKey && i === 0) ? all[all.length - 1] : (!e.shiftKey && i === all.length - 1) ? all[0] : null;
    if (next) { e.preventDefault(); next.focus(); }
  });
  // The focus stays in the dialog.
  d.addEventListener('focusin', (e) => { const b = box(); if (b && !b.contains(e.target)) b.querySelector('.fe-pdf-view-close').focus(); });
  // Our own back() fires a popstate too: that one is not the visitor's Back.
  w.addEventListener('popstate', () => {
    if (going) { going--; return; }
    if (box() && pushed) close(true);
  });
}

export const PDF_VIEW_SCRIPT = `(${bindPdfView})(document, ${pdfTarget});`;
