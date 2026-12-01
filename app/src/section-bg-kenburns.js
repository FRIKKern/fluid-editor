// A section's background picture can slowly zoom (ours, not read on the oracle). Background > Image > Slow Zoom keeps
// s.bgZoom = { dir: 'In' | 'Out', amount: 5..25 per cent, time: 10..60 s }; without it the picture stands still.
// The published page, Preview and the export grow (or shrink) the picture from its focal point over Time and back, again
// and again, under the overlay and the blocks; the canvas shows it at rest. As the background video and the slideshow
// (bg-video.js, section-bg-slides.js): it pauses off screen and while the tab is hidden, and reduced motion keeps it still.
const AMOUNT = [5, 25, 10], TIME = [10, 60, 20];
const within = ([lo, hi, start], v) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : start);
export const zoomAmount = (s) => within(AMOUNT, s.bgZoom?.amount ?? AMOUNT[2]);
export const zoomTime = (s) => within(TIME, s.bgZoom?.time ?? TIME[2]);
const isImage = (s) => (s.bgKind || 'Image') === 'Image' && !!s.bgImage;
const pos = (xy) => `${+(xy[0] * 100).toFixed(1)}% ${+(xy[1] * 100).toFixed(1)}%`;

// The background img's mark, so the page script finds it (render.js bgMedia).
export const kenBurnsAttr = (s) => (s.bgZoom && isImage(s) ? ' data-zoom' : '');

// The section's zoom: keyframes from rest to the Amount, about the focal point (the phone's under 768 pixels). It runs only
// once the page script marks the section (data-zoom-run), held while off screen or hidden, so the canvas stays at rest.
export function kenBurnsCss(s) {
  if (!s.bgZoom || !isImage(s)) return '';
  const id = s.id, k = +(1 + zoomAmount(s) / 100).toFixed(2), [a, b] = s.bgZoom.dir === 'Out' ? [k, 1] : [1, k];
  const img = `.page-section[data-section-id="${id}"][data-zoom-run] > .section-background > img.section-background-image`;
  return `
@keyframes fe-zoom-${id} { from { transform: scale(${a}); } to { transform: scale(${b}); } }
.page-section[data-section-id="${id}"] > .section-background { overflow: hidden; }
@media (prefers-reduced-motion: no-preference) {
  ${img} { transform-origin: ${pos(s.bgFocal || [0.5, 0.5])}; animation: fe-zoom-${id} ${zoomTime(s)}s ease-in-out infinite alternate; }
  .page-section[data-section-id="${id}"][data-zoom-run="held"] > .section-background > img.section-background-image { animation-play-state: paused; }${s.bgFocalMobile ? `
  @media (max-width: 767px) { ${img} { transform-origin: ${pos(s.bgFocalMobile)}; } }` : ''}
}
`;
}

// Edit Section > Background > Image: the Slow Zoom switch, then Direction, Amount and Time while it is on.
export function kenBurnsRowsHtml(s) {
  const z = s.bgZoom;
  const sw = `<div class="sp-row"><span class="sp-label">Slow Zoom</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-zoom-act="on" aria-label="Slow Zoom"${z ? ' checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
  if (!z) return sw;
  const dir = (d) => `<button type="button" class="sp-seg${(z.dir || 'In') === d ? ' is-on' : ''}" data-zoom-dir="${d}" aria-label="Zoom ${d}" aria-pressed="${(z.dir || 'In') === d}" title="Zoom ${d}">${d}</button>`;
  const slide = (label, k, [lo, hi], v, unit) => `<div class="sp-row sp-slide"><span class="sp-label">${label}</span><input type="range" data-zoom-act="${k}" data-unit="${unit}" aria-label="${label} slider" min="${lo}" max="${hi}" step="1" value="${v}"><input type="text" data-zoom-act="${k}" aria-label="${label}" value="${v}${unit}"></div>`;
  return sw + `<div class="sp-row"><span class="sp-label">Direction</span><span class="sp-ctl">${dir('In')}${dir('Out')}</span></div>`
    + slide('Amount', 'amount', AMOUNT, zoomAmount(s), '%') + slide('Time', 'time', TIME, zoomTime(s), 's');
}

// The panel's side. ctx: section(), snap(), save(before, what) redraws and commits one undo step.
export function wireBgZoom(host, ctx) {
  const set = (fn, what) => {
    const s = ctx.section();
    if (!s) return;
    const before = ctx.snap();
    fn(s);
    ctx.save(before, what);
  };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-zoom-dir]');
    if (!b || !ctx.section()?.bgZoom) return;
    e.preventDefault();
    set((s) => { s.bgZoom = { ...s.bgZoom, dir: b.dataset.zoomDir }; }, `slow zoom ${b.dataset.zoomDir.toLowerCase()}`);
  });
  host.addEventListener('change', (e) => {
    const input = e.target.closest('input[data-zoom-act]');
    if (!input || !ctx.section()) return;
    const k = input.dataset.zoomAct;
    if (k === 'on') { set((s) => { if (input.checked) s.bgZoom = { dir: 'In', amount: AMOUNT[2], time: TIME[2] }; else delete s.bgZoom; }, `slow zoom ${input.checked ? 'on' : 'off'}`); return; }
    const v = parseFloat(input.value);
    if (!Number.isFinite(v) || !ctx.section().bgZoom) { ctx.save(ctx.snap()); return; } // a typed non-number: the stored value comes back, no step
    set((s) => { s.bgZoom = { ...s.bgZoom, [k]: within(k === 'time' ? TIME : AMOUNT, v) }; }, `slow zoom ${k} set`);
  });
}

// The page's side (page.html, exportPage, Preview): each section with a zooming picture is marked to run while on screen
// and the tab shows, held otherwise. Reduced motion: never marked, so the picture stays at rest.
export function bindBgZoom(doc) {
  const win = doc.defaultView;
  if (win.__bgZoom) return;
  win.__bgZoom = true;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const secs = new Set();
  const mark = (sec) => { sec.dataset.zoomRun = sec.__zoomSeen && !doc.hidden ? 'on' : 'held'; };
  const io = win.IntersectionObserver ? new win.IntersectionObserver((es) => { for (const e of es) { e.target.__zoomSeen = e.isIntersecting; mark(e.target); } }) : null;
  const upgrade = () => {
    for (const sec of secs) if (!sec.isConnected) { io?.unobserve(sec); secs.delete(sec); }
    for (const img of doc.querySelectorAll('.page-section > .section-background > img[data-zoom]')) {
      const sec = img.closest('.page-section');
      if (secs.has(sec)) continue;
      secs.add(sec); sec.__zoomSeen = !io; mark(sec); io?.observe(sec);
    }
  };
  upgrade();
  doc.addEventListener('visibilitychange', () => { for (const sec of secs) mark(sec); });
  // A redraw of the page (page.html draws a newer Save in place) brings new sections.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const BG_ZOOM_SCRIPT = `(${bindBgZoom})(document);`;
