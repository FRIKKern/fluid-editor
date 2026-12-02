// A link to another page of the site, held under the pointer or the keyboard focus for half a second on the published
// page, shows a card under it (ours, like a wiki's hover preview): that page's title, its description for search
// (pageDescription) and its link-preview picture (pagePictureUrl). modelOf(name) reads the page as page.html would show
// it (its last Save with ?saved, else its import). The card goes when the pointer or focus leaves, or on Escape; it never
// takes the focus and is tied to the link by aria-describedby. Links outside the site, #section links and links in the
// header are left alone; a page that cannot be read shows no card. Only page.html binds this.
import { pageDescription } from './render.js';
import { pagePictureUrl } from './page-icon.js';

const WAIT = 500;
const ID = 'fe-link-peek';

// The site page a link names: '/about', '/about/#team', '/' (home), or the page.html?page=about it is rewritten to.
export function peekPageOf(href) {
  const v = String(href || '').trim();
  const p = /^\/([a-z0-9-]*)\/?(?=[?#]|$)/.exec(v);
  if (p) return p[1] || 'home';
  const q = /^(?:\.\/)?page\.html(?:\?([^#]*))?(?:#|$)/.exec(v);
  if (q) return new URLSearchParams(q[1] || '').get('page') || '';
  return null;
}

// pages: the names of the site's pages ('' the demo); here: the name of the page shown; labels: a name's fallback title.
export function bindLinkPeek(doc, { pages, here = '', modelOf, labels = {} }) {
  const known = new Set(pages);
  let timer = 0, asked = 0, link = null;
  const close = () => {
    clearTimeout(timer); asked++;
    doc.getElementById(ID)?.remove();
    if (link) {
      const rest = (link.getAttribute('aria-describedby') || '').split(/\s+/).filter((x) => x && x !== ID).join(' ');
      if (rest) link.setAttribute('aria-describedby', rest); else link.removeAttribute('aria-describedby');
    }
    link = null;
  };
  const pageOf = (a) => {
    if (!a || a.closest('#header, header')) return null;
    const name = peekPageOf(a.getAttribute('href'));
    return name !== null && known.has(name) && name !== here ? name : null;
  };
  const show = async (a, name) => {
    const mine = asked;
    let model;
    try { model = await modelOf(name); } catch { return; }
    if (mine !== asked || link !== a || !model || !a.isConnected) return;
    const title = String(model.title || labels[name] || name).trim();
    const text = pageDescription(model);
    const pic = pagePictureUrl(model, doc.defaultView?.location.href);
    const card = doc.createElement('div');
    card.id = ID; card.className = 'fe-link-peek'; card.setAttribute('role', 'tooltip');
    if (pic) { const img = doc.createElement('img'); img.className = 'fe-link-peek-pic'; img.src = pic; img.alt = ''; card.append(img); }
    const h = doc.createElement('strong'); h.className = 'fe-link-peek-title'; h.textContent = title; card.append(h);
    if (text) { const p = doc.createElement('span'); p.className = 'fe-link-peek-text'; p.textContent = text; card.append(p); }
    doc.body.append(card);
    const r = a.getBoundingClientRect(), win = doc.defaultView;
    const left = Math.max(8, Math.min(r.left, win.innerWidth - card.offsetWidth - 8));
    card.style.left = `${left + win.scrollX}px`;
    card.style.top = `${r.bottom + win.scrollY + 6}px`;
    a.setAttribute('aria-describedby', [(a.getAttribute('aria-describedby') || ''), ID].join(' ').trim());
  };
  const enter = (a) => {
    if (a === link) return;
    close();
    const name = pageOf(a);
    if (name === null) return;
    link = a;
    timer = setTimeout(() => show(a, name), WAIT);
  };
  const leave = (a, to) => { if (a && a === link && !(to && a.contains(to))) close(); };
  doc.addEventListener('pointerover', (e) => { const a = e.target.closest?.('a[href]'); if (a) enter(a); });
  doc.addEventListener('pointerout', (e) => leave(e.target.closest?.('a[href]'), e.relatedTarget));
  doc.addEventListener('focusin', (e) => { const a = e.target.closest?.('a[href]'); if (a) enter(a); else close(); });
  doc.addEventListener('focusout', (e) => leave(e.target.closest?.('a[href]'), e.relatedTarget));
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && link) close(); });
}
