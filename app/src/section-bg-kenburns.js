// A section's background picture can slowly zoom and drift (ours, not read on the oracle). Background > Image > Slow
// Zoom sets s.bgZoom = { dir: 'in' | 'out', amount: 5..25 %, time: 10..60 s }; without it the picture is still. The
// published page, Preview and the export grow (or shrink) the picture from its focal point over Time and back, again
// and again, under the overlay; the canvas shows it at rest (editor-frame.css). As the background video does, it
// pauses off screen and while the tab is hidden, and reduced motion keeps it still.
const AMOUNT = [5, 25, 10], TIME = [10, 60, 20];
const within = ([lo, hi, start], v) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : start);
const pct = (v) => +(Math.min(1, Math.max(0, v)) * 100).toFixed(1);
const pos = (xy) => `${pct(xy[0])}% ${pct(xy[1])}%`;
export const zoomAmount = (s) => within(AMOUNT, s.bgZoom?.amount ?? AMOUNT[2]);
export const zoomTime = (s) => within(TIME, s.bgZoom?.time ?? TIME[2]);
const zoomOn = (s) => !!s.bgZoom && (s.bgKind || 'Image') === 'Image' && !!s.bgImage;

// sectionCss's part: the section's picture scales from its focal point (the phone's under 768 pixels), to and fro.
export function kenBurnsCss(s) {
  if (!zoomOn(s)) return '';
  const id = String(s.id).replace(/[^\w-]/g, '_'), sec = `.page-section[data-section-id="${String(s.id).replace(/["\\]/g, '')}"] > .section-background`;
  const big = `scale(${+(1 + zoomAmount(s) / 100).toFixed(2)})`, [from, to] = s.bgZoom.dir === 'out' ? [big, 'scale(1)'] : ['scale(1)', big];
  const img = `${sec} > img.section-background-image`;
  return `\n@keyframes fe-kb-${id} { from { transform: ${from}; } to { transform: ${to}; } }\n${sec} { overflow: hidden; }\n`
    + `${img} { transform-origin: ${pos(Array.isArray(s.bgFocal) ? s.bgFocal : [0.5, 0.5])}; animation: fe-kb-${id} ${zoomTime(s)}s ease-in-out infinite alternate; will-change: transform; }\n`
    + (Array.isArray(s.bgFocalMobile) ? `@media (max-width: 767px) { ${img} { transform-origin: ${pos(s.bgFocalMobile)}; } }\n` : '')
    + `@media (prefers-reduced-motion: reduce) { ${img} { animation: none; } }\n`;
}

// Edit Section > Background > Image: the Slow Zoom switch, then Direction, Amount and Time while it is on.
export function kenBurnsRowsHtml(s) {
  const on = !!s.bgZoom, dir = s.bgZoom?.dir === 'out' ? 'out' : 'in';
  const sw = `<div class="sp-row"><span class="sp-label">Slow Zoom</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-kb-act="on" aria-label="Slow Zoom" ${on ? 'checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
  if (!on) return sw;
  const seg = (v, label) => `<button type="button" class="sp-seg${dir === v ? ' is-on' : ''}" data-kb-dir="${v}" aria-label="Zoom ${label}" aria-pressed="${dir === v}" title="Zoom ${label}">${label}</button>`;
  const slide = (label, k, [lo, hi], unit, v) => `<div class="sp-row sp-slide"><span class="sp-label">${label}</span><input type="range" data-kb-act="${k}" data-unit="${unit}" aria-label="${label} slider" min="${lo}" max="${hi}" step="1" value="${v}" style="--p:${Math.round(((v - lo) / (hi - lo)) * 100)}%"><input type="text" data-kb-act="${k}" aria-label="${label}" value="${v}${unit}"></div>`;
  return sw + `<div class="sp-row"><span class="sp-label">Direction</span><span class="sp-ctl">${seg('in', 'In')}${seg('out', 'Out')}</span></div>`
    + slide('Amount', 'amount', AMOUNT, '%', zoomAmount(s)) + slide('Time', 'time', TIME, 's', zoomTime(s));
}

// The panel's side, one undo step per change. ctx: section(), snap(), save(before, what) redraws and commits.
export function wireBgKenBurns(host, ctx) {
  const set = (fn, what) => {
    const s = ctx.section();
    if (!s) return;
    const before = ctx.snap();
    fn(s);
    ctx.save(before, what);
  };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-kb-dir]');
    if (!b || !ctx.section()?.bgZoom) return;
    e.preventDefault();
    set((s) => { s.bgZoom = { ...s.bgZoom, dir: b.dataset.kbDir === 'out' ? 'out' : 'in' }; }, 'slow zoom direction set');
  });
  host.addEventListener('change', (e) => {
    const input = e.target.closest('input[data-kb-act]');
    if (!input || !ctx.section()) return;
    const k = input.dataset.kbAct;
    if (k === 'on') { set((s) => { if (input.checked) s.bgZoom = { dir: 'in', amount: AMOUNT[2], time: TIME[2] }; else delete s.bgZoom; }, input.checked ? 'slow zoom on' : 'slow zoom off'); return; }
    const v = parseFloat(input.value);
    if (!ctx.section().bgZoom || !Number.isFinite(v)) { ctx.save(ctx.snap()); return; } // a typed non-number: the stored value comes back, no step
    set((s) => { s.bgZoom = { ...s.bgZoom, [k]: within(k === 'time' ? TIME : AMOUNT, v) }; }, `slow zoom ${k} set`);
  });
}

// The page's side (page.html, exportPage, Preview): a zooming picture holds while its section is off screen or the
// tab is hidden. Reduced motion needs nothing here: the section's CSS stops the animation.
export function bindBgKenBurns(doc) {
  const win = doc.defaultView;
  if (win.__bgKenBurns) return;
  win.__bgKenBurns = true;
  const pics = new Set();
  const hold = (img) => { img.style.animationPlayState = img.__kbSeen === false || doc.hidden ? 'paused' : ''; };
  const io = win.IntersectionObserver ? new win.IntersectionObserver((es) => { for (const e of es) { e.target.__kbSeen = e.isIntersecting; hold(e.target); } }) : null;
  const upgrade = () => {
    for (const img of [...pics]) if (!img.isConnected) { io?.unobserve(img); pics.delete(img); }
    for (const img of doc.querySelectorAll('.page-section > .section-background > img.section-background-image')) {
      if (pics.has(img)) continue;
      pics.add(img);
      if (io) io.observe(img); else hold(img);
    }
  };
  upgrade();
  doc.addEventListener('visibilitychange', () => { for (const img of pics) hold(img); });
  // A redraw of the page (page.html draws a newer Save in place) brings new sections.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const BG_KENBURNS_SCRIPT = `(${bindBgKenBurns})(document);`;
