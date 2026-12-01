// Phone peek (ours, not read on the oracle): in the Desktop view a 200-pixel column at the canvas's right edge shows the
// section being edited (the selected block's, else the open section's, else the hovered one's) as the published page draws
// it on a 375-pixel phone, scaled to fit. It redraws when that section or the site styles change, so a desktop move shows
// at once where the phone stack puts the block. A press on it opens the Mobile view at that section. It is aria-hidden,
// takes no keys and changes nothing on the page; its toggle sits in the developer menu and is kept for the session.
import { renderSection, setLiveView, watchShapeRects, rectPath } from './render.js';
import { siteStylesHead } from './site-style-packs.js';

export const PEEK_WIDTH = 375; // the phone the peek draws
export const PEEK_HEIGHT = 812; // one phone screen: a taller section is cut there, as on the phone
const COLUMN = 200;
const KEY = 'fluid-editor:phone-peek:v1';
const HEAD = '<meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;1,400&display=swap"><link rel="stylesheet" href="src/site.css"><style>html { scrollbar-width: none; overflow: hidden; }</style>';

export function bindPhonePeek({ stage, toggle, model, sid, view, open }) {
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

  let drawn = null; // what the frame shows: the section id and its model, with the site styles
  let shown = null;
  const draw = () => {
    const visible = on && view() === 'desktop';
    box.hidden = !visible;
    if (!visible) return;
    const m = model(), d = frame.contentDocument, main = d?.getElementById('page');
    if (!main) return; // not loaded yet: the load draws it
    const id = sid();
    const s = m.sections.find((x) => x.id === id) || m.sections.find((x) => x.id === shown);
    if (!s) { if (drawn) { main.innerHTML = ''; drawn = null; shown = null; box.dataset.sid = ''; } return; }
    const styles = JSON.stringify(m.siteStyles || null);
    const key = `${styles}\n${JSON.stringify(s)}`;
    if (key === drawn) return;
    if (!drawn || drawn.slice(0, drawn.indexOf('\n')) !== styles) {
      for (const el of d.head.querySelectorAll('[data-fe-site-styles]')) el.remove();
      d.head.insertAdjacentHTML('beforeend', siteStylesHead(m.siteStyles));
    }
    // The published page's draw, not the editor canvas's (render.js liveView), then the canvas's view again.
    const back = view();
    setLiveView(null);
    try { main.innerHTML = renderSection(s, m); } finally { setLiveView(back); }
    d.documentElement.scrollTop = 0;
    drawn = key;
    shown = s.id;
    box.dataset.sid = s.id;
    box.dataset.draws = String(Number(box.dataset.draws || 0) + 1);
  };
  // Shapes draw their outlines from their box, as on the published page (render.js SHAPE_SCRIPT).
  frame.addEventListener('load', () => { drawn = null; watchShapeRects(frame.contentDocument, rectPath); draw(); });
  cover.addEventListener('click', () => { if (shown) open(shown); });

  const showToggle = () => toggle?.setAttribute('aria-pressed', String(on));
  toggle?.addEventListener('click', () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : ''); } catch {}
    showToggle();
    draw();
  });
  showToggle();
  return { draw, get on() { return on; } };
}
