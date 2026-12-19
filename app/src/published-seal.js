// The published page opened from the editor (Exit, page.html?saved) runs the author's code-block scripts and Code
// Injection. Drawn as a page of the editor's origin, a page file someone else made would run them with the editor's
// powers: this browser's saved pages, settings and pictures, its cookies, and the editor's windows (#1878). Ours.
// So page.html?saved, opened as a page of the editor's origin, is only a shell (openShell): it reads what the page
// draws (its own Save and the site-wide parts: footer, Page Links, Announcement Bar, Promotional Pop-up, Mobile
// Information Bar, fixed header, Code Injection) and shows page.html at the same address in a frame sandboxed without
// allow-same-origin. That frame has an opaque origin: this origin's storage, cookies, IndexedDB and service workers
// throw there, the shell's window is another origin's (parent and top give only postMessage), and it has no opener.
// The sealed page (sealPage) gets copies of what it draws by postMessage, in a localStorage of its own; sessionStorage
// and document.cookie are its own too, so the page's scripts and the author's run as they would on a site of their own.
// No other page's Save goes in, so a page's Search Field and link cards find the other pages' built-in words here.
// A link to another page of the site, or Edit page, asks the shell (go), which opens only page.html or the editor,
// and only right after a press. The page's scripts that act only as the top window (a form's redirect, a newsletter's
// send, an accordion's address) see window.__feTop.

import { fillPictures } from './picture-store.js';
import { FOOTER_KEY, PAGE_LINKS_KEY } from './site-footer.js';
import { CODE_KEY } from './code-injection.js';
import { ANNOUNCE_KEY } from './announcement-bar.js';
import { PROMO_KEY } from './promo-popup.js';
import { INFO_KEY } from './info-bar.js';
import { HEADER_FIXED_KEY } from './header-fixed.js';

// No allow-same-origin and no top navigation. Popups (a link with target=_blank, Share) open as pages of their own;
// mailto: and tel: links open their app.
export const SEAL_FLAGS = 'allow-scripts allow-forms allow-modals allow-downloads allow-popups allow-popups-to-escape-sandbox allow-top-navigation-to-custom-protocols';
export const ID_PARAM = 'fe-seal-id';
export const SITE_KEYS = [FOOTER_KEY, PAGE_LINKS_KEY, CODE_KEY, ANNOUNCE_KEY, PROMO_KEY, INFO_KEY, HEADER_FIXED_KEY];

// This window is the sealed frame: its origin is opaque and it is not the top window.
export const sealedFrame = (win) => { const { origin, top } = win; return origin === 'null' && win !== top; };

// The browser checks' server (scripts/serve.mjs with FLUID_CHECKS=1) marks page.html so ?saved draws in place, where
// the checks read it; an address with fe-seal is not marked, so a check can open the shell.
export const drawsInPlace = (doc) => !!doc.querySelector('meta[name="fe-checks-inline"]');

// An address the shell may open for its frame: page.html with only a page name, saved and find, or the editor
// (index.html) with only a page name and a section; a full http(s) address elsewhere only after a press (open).
// Anything else gives null. here is the shell's own address.
export function goTarget(href, here) {
  let u, h;
  try { u = new URL(String(href), here); h = new URL(here); } catch { return null; }
  const dir = h.pathname.replace(/[^/]*$/, '');
  if (u.origin !== h.origin) return /^https?:$/.test(u.protocol) && !u.username && !u.password ? { href: u.href, away: true } : null;
  const file = u.pathname === dir || u.pathname === `${dir}index.html` ? 'index.html' : u.pathname === `${dir}page.html` ? 'page.html' : null;
  if (!file) return null;
  const p = u.searchParams, q = new URLSearchParams(), name = p.get('page');
  if (name && /^[a-z0-9-]+$/.test(name)) q.set('page', name);
  if (file === 'index.html') {
    const sid = p.get('section');
    if (sid && /^[\w-]{1,80}$/.test(sid)) q.set('section', sid);
  } else {
    if (p.has('saved')) q.set('saved', '');
    const find = p.get('find');
    if (find) q.set('find', find.slice(0, 200));
  }
  const query = q.toString().replace(/saved=(?=&|$)/, 'saved');
  return { href: `${h.origin}${dir}${file}${query ? `?${query}` : ''}${/^#[\w:.~%-]{0,200}$/.test(u.hash) ? u.hash : ''}`, away: false };
}

// The address with the frame's id put last before its #part, and back: withoutId gives { href, id } with the id taken
// out ('' when there is none), so the address reads as the shell's own again.
const ID_AT = new RegExp(`[?&]${ID_PARAM}=([0-9a-f]{32})(?=#|$)`);
export const withId = (href, id) => href.replace(/(#.*)?$/, (hash) => `${/^[^#]*\?/.test(href) ? '&' : '?'}${ID_PARAM}=${id}${hash}`);
export function withoutId(href) {
  const m = ID_AT.exec(href);
  return m ? { href: href.slice(0, m.index) + href.slice(m.index + m[0].length), id: m[1] } : { href, id: '' };
}

// The shell: the page as a sealed frame filling the window. key: the page's own Save (model-key.js).
export function openShell(doc, key) {
  const win = doc.defaultView;
  try { win.opener = null; } catch { /* already none */ }
  const frame = doc.createElement('iframe');
  frame.className = 'fe-sealed-page';
  frame.title = doc.title;
  frame.setAttribute('sandbox', SEAL_FLAGS);
  frame.setAttribute('allow', 'fullscreen; clipboard-write; autoplay; picture-in-picture; web-share');
  frame.setAttribute('allowfullscreen', '');
  const style = doc.createElement('style');
  style.textContent = 'html, body { margin: 0; height: 100%; overflow: hidden; } .fe-sealed-page { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; display: block; }';
  doc.head.append(style);
  doc.body.replaceChildren(frame);
  doc.documentElement.dataset.sealed = 'shell';
  // The frame loads this address with an id of its own (ID_PARAM), which the page drops from its address and sends back
  // with ready: only then does the shell answer with the seed. A document another site put in the frame later (an
  // embed may navigate its parent) cannot know the id, so it gets nothing; its address only moves the shell (go).
  const src = win.location.href, id = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');
  const plain = (href) => String(href).replace(/#.*/, '');
  const seed = async () => {
    const store = {};
    for (const k of [key, ...SITE_KEYS]) {
      try { const v = k && win.localStorage.getItem(k); if (typeof v === 'string') store[k] = v; } catch { /* storage off: the built-in page */ }
    }
    if (key && store[key]) try { store[key] = JSON.stringify(await fillPictures(JSON.parse(store[key]))); } catch { /* not JSON: the page reads it as it is */ }
    return store;
  };
  // Only right after a press in the page (a press in the frame activates this window too): a script of the page's own,
  // site-wide Code Injection among them, cannot walk the shell through the site's pages to read each one's Save.
  const go = (href) => {
    const to = goTarget(href, src);
    if (!to || !win.navigator.userActivation?.isActive) return false;
    win.location.assign(to.href);
    return true;
  };
  win.addEventListener('message', async (e) => {
    if (e.source !== frame.contentWindow || !e.data || typeof e.data !== 'object') return;
    const { fe } = e.data;
    if (fe === 'ready') {
      if (e.data.id === id && plain(e.data.href) === plain(src)) { const store = await seed(); frame.contentWindow?.postMessage({ fe: 'seed', store }, '*'); }
      // The frame went to another page (a form's redirect): the shell follows right after a press, else it loads its own
      // page in the frame again rather than leave a page waiting for a seed that never comes.
      else if (!go(e.data.href)) frame.src = withId(src, id);
    } else if (fe === 'go') go(e.data.href);
    else if (fe === 'drawn') { doc.title = String(e.data.title ?? '').slice(0, 300); doc.documentElement.dataset.sealedDrawn = 'true'; }
  });
  // A Save in another tab (the editor) draws here too, as on the page itself: the page is asked to say ready again.
  win.addEventListener('storage', (e) => { if (e.storageArea === win.localStorage && [key, ...SITE_KEYS].includes(e.key)) frame.contentWindow?.postMessage({ fe: 'saved' }, '*'); });
  frame.src = withId(src, id);
  return frame;
}

// A Storage of the frame's own, held in memory.
function memoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => (map.has(String(k)) ? map.get(String(k)) : null),
    setItem: (k, v) => { map.set(String(k), String(v)); },
    removeItem: (k) => { map.delete(String(k)); },
    clear: () => { map.clear(); },
  };
}

// In the sealed frame, before the page reads anything: localStorage, sessionStorage and document.cookie of its own (an
// opaque origin has none: each throws), and links to the site's other pages and the editor go through the shell.
// Resolves, once the shell sent the seed (keep: opened with ?saved), to { go, listen, drawn }: go(href) asks the shell
// to open an address; listen(fn) calls fn(key, value) for each stored value a later seed changes (a Save in the
// editor); drawn() tells the shell the page is drawn, and its title.
export function sealPage(win, { keep }) {
  const doc = win.document, local = memoryStorage(), session = memoryStorage(), jar = new Map();
  // The published page, though a frame: form redirects, newsletter sends and accordion addresses run. Those test
  // __feTop === true, so an element named __feTop (on the canvas too) never passes.
  Object.defineProperty(win, '__feTop', { value: true });
  Object.defineProperty(win, 'localStorage', { configurable: true, enumerable: true, get: () => local });
  Object.defineProperty(win, 'sessionStorage', { configurable: true, enumerable: true, get: () => session });
  Object.defineProperty(doc, 'cookie', {
    configurable: true,
    get: () => [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
    set: (s) => {
      const m = /^\s*([^=;\s]+)\s*=\s*([^;]*)/.exec(String(s));
      // [^;]* takes the spaces after expires=, so a long run of them is read once, not once per space.
      if (!m) return;
      if (/;\s*(max-age\s*=\s*(-\d+|0)\b|expires\s*=[^;]*1970)/i.test(String(s))) jar.delete(m[1]); else jar.set(m[1], m[2]);
    },
  });
  const parent = win.parent, post = (msg) => parent.postMessage(msg, '*');
  const go = (href) => post({ fe: 'go', href: String(href) });
  // A plain press on a link that would load another page in this frame asks the shell instead; a #part of this page,
  // a press with a key held (a new tab), a target of its own and a download stay the browser's. Bound on the window
  // last, so the page's own handlers (a popup link, a lightbox) have had the press first.
  win.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target?.closest?.('a[href], area[href]');
    if (!a || a.hasAttribute('download') || !/^(_self|_top|_parent)?$/i.test(a.getAttribute('target') || '')) return;
    let u;
    try { u = new URL(a.href); } catch { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    if (/#/.test(a.href) && u.href.replace(/#.*/, '') === win.location.href.replace(/#.*/, '')) return; // a #part of this page
    e.preventDefault();
    go(u.href);
  });
  // The shell's id for this frame, dropped from the address so a link, a share or a reload never carries it.
  const { href: bare, id } = withoutId(win.location.href);
  if (id) try { win.history.replaceState(win.history.state, '', bare); } catch { /* the address keeps it */ }
  const ready = () => post({ fe: 'ready', href: bare, id });
  const listeners = [];
  let seeded = null;
  const seededNow = new Promise((resolve) => {
    win.addEventListener('message', (e) => {
      if (e.source !== parent || !e.data || typeof e.data !== 'object') return;
      if (e.data.fe === 'saved') { ready(); return; }
      if (e.data.fe !== 'seed' || !e.data.store || typeof e.data.store !== 'object') return;
      const store = e.data.store, first = !seeded, was = seeded || {};
      seeded = {};
      for (const k of Object.keys(store)) if (typeof store[k] === 'string') seeded[k] = store[k];
      const changed = [...new Set([...Object.keys(was), ...Object.keys(seeded)])].filter((k) => was[k] !== seeded[k]);
      for (const k of changed) { if (k in seeded) local.setItem(k, seeded[k]); else local.removeItem(k); }
      if (first) resolve();
      else for (const k of changed) for (const fn of listeners) fn(k, seeded[k] ?? null);
    });
  });
  ready();
  const out = { go, listen: (fn) => listeners.push(fn), drawn: () => post({ fe: 'drawn', title: doc.title }) };
  return keep ? seededNow.then(() => out) : Promise.resolve(out);
}
