// Links in Preview (ours, not read on the oracle). While editing, a press on a link on the canvas does nothing; in
// Preview it does what the published page would, inside the editor: a '#name' link, or one to this page, glides the
// canvas to that section (or the block with that id); a link to another site page (/about, as page.html maps it) shows
// a small note 'Open About in the editor?' with Open and Stay, Open going through the Pages menu's leave question; an
// outside address, a mailto: or a tel: opens in a new tab. Anything else stays inert.
import { pageRoutes } from './page-list.js';

// What a link's href does in Preview, on the page named current (null: the demo).
// origin: the editor's. A full address of the editor's own origin is inert: opened in a new tab, page.html there would
// run the page's scripts with the editor's origin.
export function sortLink(href, current, origin = globalThis.location?.origin) {
  const h = String(href ?? '').trim();
  if (h.startsWith('#')) return { kind: 'section', id: decodeURIComponent(h.slice(1)) };
  if (origin && /^(https?:)?\/\//i.test(h)) { try { if (new URL(h, origin).origin === origin) return null; } catch { return null; } }
  if (/^(mailto|tel):/i.test(h) || /^(https?:)?\/\//i.test(h)) return { kind: 'out', href: h };
  const m = /^\/([a-z0-9-]*)\/?(?=[?#]|$)/i.exec(h);
  if (!m) return null;
  const slug = (m[1] || 'home').toLowerCase();
  const page = pageRoutes().find((p) => p.slug === slug);
  if (!page) return null;
  if (page.name === current) {
    // The hash is what follows the first # after the last line break, as /#(.*)$/ read it. That pattern was retried at
    // every # of a run that a line break ends, so a link of 40,000 # then a line break took about 0.8 s.
    const rest = h.slice(m[0].length), at = rest.indexOf('#', Math.max(...['\n', '\r', '\u2028', '\u2029'].map((c) => rest.lastIndexOf(c))) + 1);
    return { kind: 'section', id: at >= 0 ? decodeURIComponent(rest.slice(at + 1)) : '' };
  }
  return { kind: 'page', name: page.name, title: page.title };
}

// The element a '#id' names on the canvas: a section's anchor or any id, else a block by its id. '' is the page's top.
export function targetOf(doc, id) {
  if (!id) return null;
  const esc = (s) => (globalThis.CSS?.escape ? CSS.escape(s) : s.replace(/["\\]/g, '\\$&'));
  return doc.getElementById(id) || doc.querySelector(`.fe-block[data-block-id="${esc(id)}"]`) || doc.getElementById(`block-${id}`);
}

// host: where the note shows (the stage); open(name): the Pages menu's go for that page; current(): the page's name.
export function bindPreviewLinks({ host, current, open, openTab = (href) => window.open(href, '_blank', 'noopener') }) {
  let note = null;
  const close = () => { note?.remove(); note = null; };
  const ask = (name, title) => {
    close();
    note = host.ownerDocument.createElement('div');
    note.className = 'preview-link-note';
    note.setAttribute('role', 'alertdialog');
    note.setAttribute('aria-label', `Open ${title}`);
    note.innerHTML = `<span></span><button type="button" class="btn btn-primary" data-open>Open</button><button type="button" class="btn" data-stay>Stay</button>`;
    note.firstChild.textContent = `Open ${title} in the editor?`;
    note.querySelector('[data-open]').addEventListener('click', () => { close(); open(name); });
    note.querySelector('[data-stay]').addEventListener('click', close);
    note.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    host.appendChild(note);
    note.querySelector('[data-open]').focus();
  };
  // a: the link pressed on the canvas, in Preview. Its own click is already cancelled.
  const press = (a) => {
    const to = sortLink(a.getAttribute('href'), current());
    if (!to) return;
    if (to.kind === 'out') { close(); openTab(to.href); return; }
    if (to.kind === 'page') { ask(to.name, to.title); return; }
    close();
    const doc = a.ownerDocument, el = targetOf(doc, to.id);
    if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    else if (!to.id) doc.defaultView.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return { press, close };
}
