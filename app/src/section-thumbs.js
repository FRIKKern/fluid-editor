// The Sections list's pictures (ours, not read on the oracle): each row carries a 96 by 48 picture of its section as the
// published page draws it at desktop width (the top 1200 by 600 of it: background, colours and blocks, scaled down).
// The row starts with a grey box; the picture is drawn in idle time, one section at a time, and kept by the section's
// JSON (and the site styles), so a redraw of the list draws again only a section a step changed. A picture's data-at is
// the draw that made it. Pictures and links inside the section are not fetched (an SVG image loads nothing); the page's
// fonts fall back. aria-hidden: the row's name stays its label.
import { renderSection, setLiveView } from './render.js';
import { siteStylesHead } from './site-style-packs.js';
import { sectionFind, sectionFindKit } from './section-thumb-find.js';

export const THUMB_W = 96, THUMB_H = 48;
const W = 1200, H = 600; // the desktop slice drawn
const XHTML = 'http://www.w3.org/1999/xhtml';
let siteCss = null; // the published page's stylesheet, read once
const readCss = () => (siteCss ||= fetch(new URL('./site.css', import.meta.url)).then((r) => (r.ok ? r.text() : '')).catch(() => '')
  // Inside the picture the html element is not the root, so :root's variables go on it by name.
  .then((t) => t.replace(/:root\b/g, 'html')));
let findKit; // the built-ins a box's section is found with (section-thumb-find.js), read at the first draw, not at load
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 150 }) : setTimeout(fn, 16));

export function bindSectionThumbs({ model, view }) {
  const cache = new Map(); // key -> { img, url, at }
  const pending = new Map(); // key -> section, waiting for idle time
  let draws = 0, busy = false, list = null, doing = null; // doing: the key being drawn
  const keyOf = (s, st) => `${st}\n${JSON.stringify(s)}`;
  // The section as XHTML in an SVG, so an image can draw it with the page's styles.
  const svgOf = (s, m, css) => {
    const back = view();
    let html;
    setLiveView(null); // the published page's draw, not the canvas's
    try { html = renderSection(s, m); } finally { setLiveView(back); }
    const d = document.implementation.createHTMLDocument('');
    d.documentElement.setAttribute('style', `width:${W}px;height:${H}px;overflow:hidden;scrollbar-width:none`);
    d.head.innerHTML = siteStylesHead(m.siteStyles);
    const base = d.createElement('style');
    base.textContent = css;
    d.head.prepend(base);
    d.body.innerHTML = `<main id="page">${html}</main>`;
    for (const el of d.querySelectorAll('script, link, iframe, video, audio, object, embed')) el.remove();
    const x = new XMLSerializer().serializeToString(d.documentElement);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">${x.includes('xmlns=') ? x : x.replace('<html', `<html xmlns="${XHTML}"`)}</foreignObject></svg>`;
  };
  const canvasOf = (e) => {
    const c = document.createElement('canvas');
    c.width = THUMB_W; c.height = THUMB_H;
    c.dataset.at = String(e.at);
    c.getContext('2d')?.drawImage(e.img, 0, 0, W, H, 0, 0, THUMB_W, THUMB_H);
    return c;
  };
  const place = (key) => {
    const e = cache.get(key), tag = String(hash(key));
    if (!e || !list) return;
    for (const slot of list.querySelectorAll('.so-thumb')) if (slot.dataset.key === tag && !slot.firstChild) slot.append(canvasOf(e));
  };
  const work = () => {
    const next = pending.entries().next().value;
    if (!next) { busy = false; return; }
    const [key, s] = next;
    pending.delete(key);
    doing = key;
    readCss().then((css) => {
      const m = model(), url = URL.createObjectURL(new Blob([svgOf(s, m, css)], { type: 'image/svg+xml' }));
      const img = new Image(W, H);
      img.src = url;
      return img.decode().then(() => { cache.set(key, { img, url, at: ++draws }); place(key); }, () => URL.revokeObjectURL(url));
    }).catch(() => {}).finally(() => { doing = null; idle(work); });
  };
  // The list's hook: each row's box gets its kept picture at once, the others are queued.
  const fill = (el) => {
    list = el;
    const m = model(), st = JSON.stringify(m.siteStyles || null), live = new Set();
    pending.clear();
    if (findKit === undefined) findKit = sectionFindKit();
    // find.pick is m.sections.find((x) => x.id === slot.closest('.so-row')?.dataset.sid), answered from a table.
    const find = sectionFind(findKit), boxes = el.querySelectorAll('.so-thumb');
    find.begin({ model: m, boxes, live, cache, pending });
    for (const slot of boxes) {
      const s = find.pick(m.sections, slot);
      if (!s) continue;
      find.ran(s, slot);
      const key = keyOf(s, st);
      live.add(key);
      slot.dataset.key = String(hash(key));
      if (cache.has(key)) slot.append(canvasOf(cache.get(key)));
      else if (key !== doing) pending.set(key, s); // one being drawn fills its box when done
    }
    for (const [k, e] of cache) if (!live.has(k)) { URL.revokeObjectURL(e.url); cache.delete(k); }
    if (pending.size && !busy) { busy = true; idle(work); }
  };
  return { fill, get draws() { return draws; } };
}
// A short tag for the key, so the slot's attribute stays small.
const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
