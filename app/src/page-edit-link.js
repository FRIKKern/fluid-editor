// The way back to the editor from a saved published page (ours). page.html opened with ?saved (the editor's Exit) shows a
// small floating Edit page button in its bottom-left corner, last in the Tab order and left out of print. A strip as tall
// as the button and its margins ends the page (.fe-edit-room), in the colour of what ends the page above it (the footer, or
// the last section), so scrolled to the end, no words or block lie under it. A press, or
// Cmd+E (Ctrl+E), opens the editor for this page at the section that is at the top of the view: index.html?page=about&
// section=<id> (editor.js reads section= and scrolls that section into view once drawn). The plain published page and an
// exported file have no editor behind them, so they get no button: page.html binds this only with ?saved.
import { pageHref } from './page-list.js';

const CSS = `.fe-edit-page { position: fixed; left: 16px; bottom: 16px; z-index: 9990; padding: 8px 14px; border-radius: 999px;
  background: #111; color: #fff; font: 500 14px/1.2 Poppins, sans-serif; text-decoration: none; box-shadow: 0 0 0 1px rgba(255, 255, 255, .45), 0 2px 8px rgba(0, 0, 0, .25); }
.fe-edit-page:hover { background: #333; }
.fe-edit-page:focus-visible { outline: 2px solid #fff; outline-offset: 2px; box-shadow: 0 0 0 4px #111; }
.fe-edit-room { height: 64px; }
@media print { .fe-edit-page, .fe-edit-room { display: none !important; } }`;

// The colour the page ends in: the background of its lowest section (the footer's last, or the page's), '' when that is
// see-through or there is no section.
const endColor = (doc) => {
  const win = doc.defaultView, low = [...doc.querySelectorAll('.page-section')].filter((e) => e.getClientRects().length)
    .reduce((a, e) => (!a || e.getBoundingClientRect().bottom >= a.getBoundingClientRect().bottom ? e : a), null);
  const bg = low?.querySelector(':scope > .section-background'), c = bg ? win.getComputedStyle(bg).backgroundColor : '';
  return c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c) ? c : '';
};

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
  // The room under the page's last line: the button's 16 px margin, its height and as much again above it.
  const room = doc.createElement('div');
  room.className = 'fe-edit-room';
  room.setAttribute('aria-hidden', 'true');
  doc.body.append(room, a); // after the footer: Tab reaches it after the page's content
  const paint = () => { room.style.background = endColor(doc); };
  paint();
  win.addEventListener('load', paint);
  let frame = 0;
  win.addEventListener('scroll', () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; update(); }); }, { passive: true });
  win.addEventListener('resize', () => { update(); paint(); });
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
