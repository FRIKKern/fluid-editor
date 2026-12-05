// Phone peek (ours, not read on the oracle): in the Desktop view a 200-pixel column at the canvas's right edge shows the
// whole page as the published page draws it on a 375-pixel phone (hidden sections left out), scaled to fit. It scrolls with
// the canvas, so the section in the canvas's middle sits in the peek's middle, and rings the selected block at its phone
// place. Only a changed section is drawn again, so a desktop move shows at once where the phone stack puts the block. A
// press on a block opens the Mobile view with that block selected; elsewhere, at that section. It is aria-hidden, takes
// no keys and changes nothing on the page; its toggle sits in the developer menu and is kept for the session.
import { renderSection, setLiveView, watchShapeRects, rectPath } from './render.js';
import { siteStylesHead } from './site-style-packs.js';
import { visibleSections } from './section-hide.js';
import { NO_SCRIPT_CSP } from './raw-held.js';

export const PEEK_WIDTH = 375; // the phone the peek draws
export const PEEK_HEIGHT = 812; // one phone screen: the peek's view, scrolled along the page
const COLUMN = 200;
const KEY = 'fluid-editor:phone-peek:v1';
// The published page's draw, author HTML as written, so no script runs in the frame (raw-held.js).
const HEAD = NO_SCRIPT_CSP + '<meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;1,400&display=swap"><link rel="stylesheet" href="src/site.css"><style>html { scrollbar-width: none; overflow: hidden; scroll-behavior: auto; } .peek-ring { outline: 3px solid #1a73e8 !important; outline-offset: -3px; }</style>';

export function bindPhonePeek({ stage, toggle, model, sid, bid, view, canvas, open }) {
  let on = false;
  try { on = sessionStorage.getItem(KEY) === '1'; } catch {}
  const box = document.createElement('div');
  box.className = 'phone-peek';
  box.setAttribute('aria-hidden', 'true');
  box.hidden = true;
  box.style.setProperty('--peek-scale', String(COLUMN / PEEK_WIDTH));
  const frame = document.createElement('iframe');
  frame.className = 'phone-peek-frame';
  frame.tabIndex = -1;
  frame.inert = true; // its links and fields take no focus
  frame.title = 'Phone peek';
  frame.style.width = `${PEEK_WIDTH}px`;
  frame.style.height = `${PEEK_HEIGHT}px`;
  frame.srcdoc = `<!doctype html><html lang="en"><head>${HEAD}</head><body><main id="page"></main></body></html>`;
  const cover = document.createElement('div');
  cover.className = 'phone-peek-cover';
  box.append(frame, cover);
  stage.append(box);

  let styles = null; // the site styles the frame has
  let order = null; // the ids of the sections drawn, in order
  let keys = new Map(); // each drawn section's model, so only a changed one is drawn again
  let shown = null; // the section being edited, else the last one that was
  const draw = () => {
    const visible = on && view() === 'desktop';
    box.hidden = !visible;
    if (!visible) return;
    const m = model(), d = frame.contentDocument, main = d?.getElementById('page');
    if (!main) return; // not loaded yet: the load draws it
    const page = visibleSections(m), ids = page.sections.map((x) => x.id).join(' ');
    const st = JSON.stringify(m.siteStyles || null);
    if (st !== styles) {
      for (const el of d.head.querySelectorAll('[data-fe-site-styles]')) el.remove();
      d.head.insertAdjacentHTML('beforeend', siteStylesHead(m.siteStyles));
      styles = st;
      order = null; // the sections draw from the styles too
    }
    // The published page's draw, not the editor canvas's (render.js liveView), then the canvas's view again.
    const back = view();
    let n = 0;
    setLiveView(null);
    try {
      if (ids !== order) {
        main.innerHTML = page.sections.map((x) => renderSection(x, page)).join('\n');
        keys = new Map(page.sections.map((x) => [x.id, JSON.stringify(x)]));
        order = ids;
        n = page.sections.length;
      } else {
        for (const x of page.sections) {
          const k = JSON.stringify(x);
          if (keys.get(x.id) === k) continue;
          const el = main.querySelector(`section[data-section-id="${x.id}"]`);
          if (el) el.outerHTML = renderSection(x, page);
          keys.set(x.id, k);
          n++;
        }
      }
    } finally { setLiveView(back); }
    const id = sid();
    if (page.sections.some((x) => x.id === id)) shown = id;
    else if (!page.sections.some((x) => x.id === shown)) shown = null;
    box.dataset.sid = shown || '';
    // The selected block's ring, at its phone place.
    const b = bid?.(), ring = b ? main.querySelector(`.fe-block[data-block-id="${b}"], .stack-child-container[data-kid="${b}"]`) : null;
    for (const el of main.querySelectorAll('.peek-ring')) if (el !== ring) el.classList.remove('peek-ring');
    ring?.classList.add('peek-ring');
    if (n) {
      box.dataset.draws = String(Number(box.dataset.draws || 0) + 1);
      box.dataset.drawn = String(n); // sections drawn by the last draw
    }
    follow();
  };
  // The canvas's middle section, at the same share of its height, goes to the peek's middle.
  const follow = () => {
    if (box.hidden) return;
    const d = frame.contentDocument, cd = canvas?.();
    if (!d?.getElementById('page') || !cd?.defaultView) return;
    const mid = cd.defaultView.innerHeight / 2;
    for (const el of cd.querySelectorAll('section[data-section-id]')) {
      const r = el.getBoundingClientRect();
      if (r.top > mid || r.bottom <= mid || !r.height) continue;
      const p = d.querySelector(`#page > section[data-section-id="${el.dataset.sectionId}"]`);
      if (!p) continue; // a hidden section: the peek stays where it is
      const q = p.getBoundingClientRect();
      d.documentElement.scrollTop = Math.max(0, d.documentElement.scrollTop + q.top + ((mid - r.top) / r.height) * q.height - PEEK_HEIGHT / 2);
      return;
    }
  };
  // Shapes draw their outlines from their box, as on the published page (render.js SHAPE_SCRIPT).
  frame.addEventListener('load', () => { styles = null; order = null; watchShapeRects(frame.contentDocument, rectPath); draw(); });
  // A press finds the section and block under it in the frame's own pixels (the frame is inert, so by their boxes).
  cover.addEventListener('click', (e) => {
    const d = frame.contentDocument, r = frame.getBoundingClientRect(), k = COLUMN / PEEK_WIDTH;
    const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
    const at = (el) => { const q = el.getBoundingClientRect(); return x >= q.left && x < q.right && y >= q.top && y < q.bottom; };
    const sec = d ? [...d.querySelectorAll('#page > section[data-section-id]')].find(at) : null;
    if (!sec) { if (shown) open(shown); return; }
    const hit = [...sec.querySelectorAll('.fe-block[data-block-id]')].filter(at).pop();
    open(sec.dataset.sectionId, hit?.dataset.blockId);
  });

  const showToggle = () => toggle?.setAttribute('aria-pressed', String(on));
  toggle?.addEventListener('click', () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : ''); } catch {}
    showToggle();
    draw();
  });
  showToggle();
  return { draw, follow, get on() { return on; } };
}
