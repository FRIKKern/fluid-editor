// The way back to the editor from a saved published page (ours). page.html opened with ?saved (the editor's Exit) shows a
// small floating Edit page button in its bottom-left corner, last in the Tab order and left out of print. A press, or
// Cmd+E (Ctrl+E), opens the editor for this page at the section that is at the top of the view: index.html?page=about&
// section=<id> (editor.js reads section= and scrolls that section into view once drawn). The plain published page and an
// exported file have no editor behind them, so they get no button: page.html binds this only with ?saved.
import { pageHref } from './page-list.js';

const CSS = `.fe-edit-page { position: fixed; left: 16px; bottom: 16px; z-index: 9990; padding: 8px 14px; border-radius: 999px;
  background: #111; color: #fff; font: 500 14px/1.2 Poppins, sans-serif; text-decoration: none; box-shadow: 0 2px 8px rgba(0, 0, 0, .25); }
.fe-edit-page:hover { background: #333; }
.fe-edit-page:focus-visible { outline: 2px solid #fff; outline-offset: 2px; box-shadow: 0 0 0 4px #111; }
@media print { .fe-edit-page { display: none !important; } }`;

// The section at the top of the view: the first one whose bottom is below the window's top edge.
export const topSectionId = (doc = document) => {
  for (const s of doc.querySelectorAll('#page section[data-section-id]')) if (s.getBoundingClientRect().bottom > 1) return s.dataset.sectionId;
  return null;
};

export const editHref = (slug, sid) => {
  const base = pageHref(/^[a-z0-9-]+$/.test(slug || '') ? slug : null); // an odd name opens the demo, as page.html showed
  return sid ? `${base}${base.includes('?') ? '&' : '?'}section=${encodeURIComponent(sid)}` : base;
};

// go(href) opens the editor; in the sealed frame (published-seal.js) the shell does, so the editor never loads inside it.
export function bindEditLink(doc, slug, go = (href) => { doc.defaultView.location.href = href; }) {
  const win = doc.defaultView;
  const style = doc.createElement('style');
  style.textContent = CSS;
  doc.head.append(style);
  const a = doc.createElement('a');
  a.className = 'fe-edit-page';
  a.textContent = 'Edit page';
  a.setAttribute('aria-label', 'Edit this page in the editor');
  a.title = 'Edit this page in the editor (⌘E)';
  // The address follows the scroll, so a hover, a copy or a test reads where it will land.
  const update = () => { a.href = editHref(slug, topSectionId(doc)); };
  update();
  doc.body.append(a); // after the footer: Tab reaches it after the page's content
  let frame = 0;
  win.addEventListener('scroll', () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; update(); }); }, { passive: true });
  win.addEventListener('resize', update);
  a.addEventListener('pointerdown', update);
  a.addEventListener('focus', update);
  win.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'e' || e.defaultPrevented) return;
    e.preventDefault();
    update();
    go(a.href);
  });
  return a;
}
