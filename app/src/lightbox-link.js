// A published Lightbox picture's own address (ours, following the accordion's shared address, render.js ACCORDION_SCRIPT).
// Opening the lightbox, and each step in it, writes #image-<block> into the address with replaceState, so no history
// entry is added beyond the lightbox's own (lightbox.js), and closing takes it away. Opening the page at that address,
// or a later hashchange to it, opens the lightbox on that picture (or steps an open one to it); an address naming a
// picture the layout does not draw is ignored. A Share button left of Zoom hands the address to the share sheet where
// there is one (navigator.share, titled by the picture's alt); elsewhere it copies it (a hidden textarea and execCommand
// where the clipboard API is missing) and reads 'Link copied', or that it could not copy.
// Followed through a MutationObserver as the strip is (lightbox-gallery.js). A frame, Preview among them, leaves the
// address alone and has no Share. It names nothing outside itself (it runs as a string after LIGHTBOX_GALLERY_SCRIPT).
export function bindLightboxLink(d) {
  const w = d.defaultView;
  if (!w || w.top !== w || w.__feLightboxLink) return;
  w.__feLightboxLink = true;
  const PRE = 'image-';
  let quiet = 0;
  // The pictures lightbox.js steps through, in its order: only those drawn now.
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.querySelector('img') && c.getClientRects().length > 0);
  const idOf = (c) => (c.closest('.image-lightbox')?.id || '').replace(/^block-/, '');
  const named = () => { try { return decodeURIComponent(w.location.hash.slice(1)); } catch { return ''; } };
  const at = (box) => { const n = box.querySelector('.cdk-lightbox-count'); return n ? parseInt(n.textContent, 10) - 1 : 0; };
  const shown = (box) => pics()[at(box)];
  const plain = () => w.location.pathname + w.location.search;
  const write = (box) => {
    const id = shown(box) && idOf(shown(box));
    if (id) w.history.replaceState(w.history.state, '', '#' + encodeURIComponent(PRE + id));
  };
  const clear = () => { if (named().startsWith(PRE)) w.history.replaceState(w.history.state, '', plain()); };
  const target = () => {
    const id = named();
    if (!id.startsWith(PRE)) return null;
    const c = d.getElementById('block-' + id.slice(PRE.length))?.querySelector('.fluid-image-container');
    return c && pics().includes(c) ? c : null;
  };
  // Opened, or stepped to: the address names the picture. Closed lightbox: the earlier entry, stripped of it, comes back.
  const follow = () => {
    const c = target();
    if (!c) return;
    const box = d.querySelector('.cdk-image-lightbox');
    if (box) {
      const list = pics(), n = list.length;
      for (let k = (list.indexOf(c) - at(box) + n) % n; k > 0; k--) box.querySelector('.cdk-lightbox-next')?.click();
      return;
    }
    // The address goes from the entry the lightbox leaves on close; it comes back on the lightbox's own entry.
    w.history.replaceState(w.history.state, '', plain());
    c.click();
  };
  // Without the clipboard API (a file or plain http, an old browser): a hidden textarea and execCommand, as code-copy.js.
  const put = (text) => {
    if (w.navigator.clipboard?.writeText) return w.navigator.clipboard.writeText(text);
    const t = d.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    d.body.append(t); t.select();
    let ok = false;
    try { ok = d.execCommand('copy'); } catch { /* refused */ }
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  const note = (box, share, text) => {
    let s = box.querySelector('.fe-lightbox-share-note');
    if (!s) {
      s = d.createElement('div');
      s.className = 'fe-lightbox-share-note'; s.setAttribute('role', 'status');
      s.style.right = share.style.right;
      box.append(s);
    }
    s.textContent = text;
    clearTimeout(s.feWait); s.feWait = setTimeout(() => { s.textContent = ''; }, 2000);
  };
  const build = (box) => {
    write(box);
    const count = box.querySelector('.cdk-lightbox-count');
    if (count) new w.MutationObserver(() => write(box)).observe(count, { childList: true, characterData: true, subtree: true });
    const zoom = box.querySelector('.cdk-lightbox-zoom');
    if (!zoom || box.querySelector('.fe-lightbox-share')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-share'; b.setAttribute('aria-label', 'Share');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 12v8h14v-8"/></svg>';
    // Left of Zoom: the buttons already there (CC, Next, Previous) move one place left.
    const right = parseFloat(w.getComputedStyle(zoom).right) || 0;
    for (const o of box.querySelectorAll('button')) {
      const r = parseFloat(w.getComputedStyle(o).right);
      if (o.parentElement === box && r > right) o.style.right = (r + 40) + 'px';
    }
    b.style.right = (right + 40) + 'px';
    zoom.before(b);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const url = w.location.href, n = w.navigator;
      if (n.share) { n.share({ title: box.querySelector('.cdk-image-lightbox-padder img')?.alt.trim() || d.title, url }).catch(() => {}); return; }
      put(url).then(() => note(box, b, 'Link copied'), () => note(box, b, 'Could not copy the link'));
    });
  };
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
      // lightbox.js has gone back over its own entry by now, or Back did: both land on the entry before it.
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { clear(); quiet = Date.now(); }
    }
  }).observe(d.body, { childList: true });
  // The hashchange of the lightbox's own going back is not a visitor's new address: an entry it lands on that still
  // names a picture (one the visitor typed while it was open) is cleared, so the closed lightbox leaves none.
  w.addEventListener('hashchange', () => { if (Date.now() - quiet > 500) follow(); else if (!d.querySelector('.cdk-image-lightbox')) clear(); });
  const land = () => { watch(); follow(); };
  if (d.body && d.readyState !== 'loading') land(); else d.addEventListener('DOMContentLoaded', land, { once: true });
}
export const LIGHTBOX_LINK_SCRIPT = `(${bindLightboxLink})(document);`;
