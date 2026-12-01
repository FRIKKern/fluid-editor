// A section's background picture can zoom slowly (ours, not read on the oracle). Background > Image > Slow Zoom keeps
// s.bgZoom = { dir: 'in' | 'out', amount: 5..25 per cent, time: 10..60 s }; without it the picture stands still. The
// published page, Preview and the export grow (or shrink) the picture from its focal point over Time and back, again and
// again, under the overlay and the blocks; the canvas shows it at rest. It pauses off screen and while the tab is hidden,
// and reduced motion keeps it still, as the background video's and the slideshow's rules do (bg-video.js, section-bg-slides.js).
import { wireBgVideoLink } from './section-bg-video-link.js';

const AMOUNT = [5, 25, 10], TIME = [10, 60, 20];
const within = ([lo, hi, start], v) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : start);
export const zoomAmount = (s) => within(AMOUNT, s.bgZoom?.amount ?? AMOUNT[2]);
export const zoomTime = (s) => within(TIME, s.bgZoom?.time ?? TIME[2]);
// On for an Image background with a picture.
export const zoomOn = (s) => !!(s.bgZoom && s.bgImage && (s.bgKind || 'Image') === 'Image');

const pct = (v) => +(Math.min(1, Math.max(0, +v || 0)) * 100).toFixed(1);
const origin = (xy) => `${pct(xy[0])}% ${pct(xy[1])}%`;
// The section's rules (render.js sectionCss): the picture the page script marked .is-kb moves; the canvas's never is.
export function kenBurnsCss(s) {
  if (!zoomOn(s)) return '';
  const sid = String(s.id).replace(/["\\]/g, ''), name = `fe-kb-${String(s.id).replace(/[^\w-]/g, '_')}`;
  const bg = `[data-section-id="${sid}"] > .section-background`, img = `${bg} > .section-background-image.is-kb`;
  const big = `scale(${1 + zoomAmount(s) / 100})`, [from, to] = s.bgZoom.dir === 'out' ? [big, 'scale(1)'] : ['scale(1)', big];
  return `\n  ${bg} { overflow: hidden; }`
    + `\n  ${img} { transform-origin: ${origin(Array.isArray(s.bgFocal) ? s.bgFocal : [0.5, 0.5])}; animation: ${name} ${zoomTime(s)}s ease-in-out infinite alternate; }`
    + (Array.isArray(s.bgFocalMobile) ? `\n  @media (max-width: 767px) { ${img} { transform-origin: ${origin(s.bgFocalMobile)}; } }` : '')
    + `\n  @keyframes ${name} { from { transform: ${from}; } to { transform: ${to}; } }`
    + `\n  @media (prefers-reduced-motion: reduce) { ${img} { animation: none; } }\n`;
}

// Edit Section > Background > Image: the Slow Zoom switch, then Direction, Amount and Time while it is on.
export function kenBurnsRowsHtml(s) {
  const on = !!s.bgZoom, dir = s.bgZoom?.dir === 'out' ? 'out' : 'in';
  const sw = `<div class="sp-row"><span class="sp-label">Slow Zoom</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-kb-act="on" aria-label="Slow Zoom"${on ? ' checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
  if (!on) return sw;
  const seg = (v, label) => `<button type="button" class="sp-seg${v === dir ? ' is-on' : ''}" data-kb-dir="${v}" aria-label="Zoom ${label}" aria-pressed="${v === dir}">${label}</button>`;
  const slide = (label, k, [lo, hi], unit, v) => `<div class="sp-row sp-slide"><span class="sp-label">${label}</span><input type="range" data-kb-act="${k}" data-unit="${unit}" aria-label="${label} slider" min="${lo}" max="${hi}" step="1" value="${v}"><input type="text" data-kb-act="${k}" aria-label="${label}" value="${v}${unit}"></div>`;
  return sw + `<div class="sp-row"><span class="sp-label">Direction</span><span class="sp-ctl">${seg('in', 'In')}${seg('out', 'Out')}</span></div>`
    + slide('Amount', 'amount', AMOUNT, '%', zoomAmount(s)) + slide('Time', 'time', TIME, 's', zoomTime(s));
}

// The panel's side. ctx: section(), snap(), save(before, what) redraws and commits one undo step (none without a change).
export function wireBgKenBurns(host, ctx) {
  wireBgVideoLink(host, ctx); // Background > Video's Video Link, through the same save: one undo step (section-bg-video-link.js)
  const edit = (change, what) => {
    const s = ctx.section();
    if (!s) return;
    const before = ctx.snap();
    change(s);
    ctx.save(before, `slow zoom ${what}`);
  };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-kb-dir]');
    if (!b || !ctx.section()?.bgZoom) return;
    e.preventDefault();
    const v = b.dataset.kbDir;
    edit((s) => { s.bgZoom = { ...s.bgZoom }; if (v === 'out') s.bgZoom.dir = 'out'; else delete s.bgZoom.dir; }, `direction ${v}`);
  });
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-kb-act]');
    if (!input || !ctx.section()) return;
    const k = input.dataset.kbAct;
    if (k === 'on') { edit((s) => { if (input.checked) s.bgZoom = s.bgZoom || {}; else delete s.bgZoom; }, input.checked ? 'on' : 'off'); return; }
    if (!ctx.section().bgZoom) return;
    const v = parseFloat(input.value), lim = k === 'time' ? TIME : AMOUNT;
    // A typed non-number: the stored value comes back, no step.
    edit((s) => { if (Number.isFinite(v)) { s.bgZoom = { ...s.bgZoom, [k]: within(lim, v) }; if (s.bgZoom[k] === lim[2]) delete s.bgZoom[k]; } }, `${k} ${input.value}`);
  });
}

// The page's side (page.html, exportPage, Preview): each slow-zoom picture moves while it is on screen and the tab is
// showing. Reduced motion: it is never marked, so it stays still.
export function bindBgZoom(doc) {
  const win = doc.defaultView;
  if (win.__bgZoom) return;
  win.__bgZoom = true;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const pics = new Set();
  const go = (img) => { img.style.animationPlayState = img.__kbSeen && !doc.hidden ? 'running' : 'paused'; };
  const io = win.IntersectionObserver ? new win.IntersectionObserver((es) => { for (const e of es) { e.target.__kbSeen = e.isIntersecting; go(e.target); } }) : null;
  const upgrade = () => {
    for (const img of pics) if (!img.isConnected) { io?.unobserve(img); pics.delete(img); }
    for (const img of doc.querySelectorAll('.page-section > .section-background > .section-background-image[data-kb]')) {
      if (pics.has(img)) continue;
      pics.add(img);
      img.__kbSeen = !io;
      go(img);
      img.classList.add('is-kb');
      io?.observe(img);
    }
  };
  upgrade();
  doc.addEventListener('visibilitychange', () => { for (const img of pics) go(img); });
  // A redraw of the page (page.html draws a newer Save in place) brings new sections.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const BG_ZOOM_SCRIPT = `(${bindBgZoom})(document);`;
