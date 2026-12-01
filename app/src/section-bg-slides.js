// A section's background as a slideshow (ours, not read on the oracle; 0005: uploads are not probed). Background >
// Slideshow takes two to eight pictures from this computer, s.bgSlides = { pics: [src], time: 3..15 s, fade: 0.3..2 s }.
// The published page, Preview and the export show them one after another, each fading in over the last, under the
// overlay; the canvas shows the first one still. The show pauses off screen, while the tab is hidden and on its Pause
// button, and reduced motion keeps the first picture, as the background video's pause rules do (bg-video.js).
export const SLIDES_MAX = 8;
const TIME = [3, 15, 6], FADE = [0.3, 2, 1];
const attr = (v) => String(v).replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]);
const within = ([lo, hi, start], v) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : start);
export const slideTime = (s) => within(TIME, s.bgSlides?.time ?? TIME[2]);
export const slideFade = (s) => within(FADE, s.bgSlides?.fade ?? FADE[2]);

// The section's background layers: every picture stacked, the first one showing.
export function slidesBgHtml(s, overlay = '') {
  const pics = s.bgSlides?.pics || [];
  if (!pics.length) return '';
  const fade = slideFade(s);
  return `<div class="section-background-slides" data-time="${slideTime(s)}" data-fade="${fade}">${pics.map((src, i) => `<img class="section-background-image section-background-slide" alt="" src="${attr(src)}" style="opacity: ${i ? 0 : 1}; transition: opacity ${fade}s;">`).join('')}</div>${overlay}`;
}

// Edit Section > Background > Slideshow: the tiles (drag, or Alt+Arrow, to reorder; Remove on each), Add Pictures, Time and Fade.
export function slidesRowsHtml(s, plus) {
  const pics = s.bgSlides?.pics || [];
  const tiles = pics.map((src, i) => `<div class="sp-slide-tile" draggable="true" tabindex="0" data-slide="${i}" aria-label="Picture ${i + 1} of ${pics.length}"><img alt="" src="${attr(src)}"><button type="button" class="sp-slide-remove" data-slides-remove="${i}" aria-label="Remove picture ${i + 1}">Remove</button></div>`).join('');
  const add = pics.length < SLIDES_MAX ? `<button type="button" class="sp-bgadd" data-slides-add aria-label="Add Pictures">${plus}<strong>Add Pictures</strong><span>2 to ${SLIDES_MAX}, 20 MB max each</span></button>` : '';
  const slide = (label, k, [lo, hi], step, v) => `<div class="sp-row sp-slide"><span class="sp-label">${label}</span><input type="range" data-slides-act="${k}" data-unit="s" aria-label="${label} slider" min="${lo}" max="${hi}" step="${step}" value="${v}"><input type="text" data-slides-act="${k}" aria-label="${label}" value="${v}s"></div>`;
  return `${tiles ? `<div class="sp-slide-tiles" role="list" aria-label="Slideshow pictures">${tiles}</div>` : ''}${add}<input type="file" accept="image/*" multiple hidden data-slides-file>`
    + (pics.length === 1 ? '<p class="sp-help">Add one more picture to start the slideshow.</p>' : '')
    + slide('Time per picture', 'time', TIME, 0.5, slideTime(s)) + slide('Fade', 'fade', FADE, 0.1, slideFade(s));
}

// The panel's side. ctx: section(), snap(), save(before, what) redraws and commits one undo step,
// read(file) gives { src } of a picture, refuse(text) says why a file was not taken.
export function wireBgSlides(host, ctx) {
  const set = (fn, what) => {
    const s = ctx.section();
    if (!s) return;
    const before = ctx.snap();
    s.bgSlides = { ...s.bgSlides, pics: [...(s.bgSlides?.pics || [])] };
    fn(s.bgSlides);
    if (!s.bgSlides.pics.length && s.bgSlides.time == null && s.bgSlides.fade == null) delete s.bgSlides;
    ctx.save(before, what);
  };
  const move = (from, to) => set((b) => { b.pics.splice(to, 0, ...b.pics.splice(from, 1)); }, 'slideshow pictures reordered');
  host.addEventListener('click', (e) => {
    if (!ctx.section()) return;
    if (e.target.closest('[data-slides-add]')) { e.preventDefault(); host.querySelector('[data-slides-file]')?.click(); return; }
    const rm = e.target.closest('[data-slides-remove]');
    if (rm) { e.preventDefault(); set((b) => { b.pics.splice(+rm.dataset.slidesRemove, 1); }, 'slideshow picture removed'); }
  });
  host.addEventListener('change', async (e) => {
    const f = e.target.closest('input[data-slides-file]');
    if (f && ctx.section()) {
      const files = [...f.files], room = SLIDES_MAX - (ctx.section().bgSlides?.pics?.length || 0);
      f.value = '';
      if (files.length > room) ctx.refuse(`A slideshow holds ${SLIDES_MAX} pictures at most`);
      const srcs = [];
      for (const file of files.slice(0, Math.max(0, room))) {
        if (file.size > 20 * 1024 * 1024) { ctx.refuse('That picture is over 20 MB'); continue; }
        const pic = await ctx.read(file).catch(() => null);
        if (pic) srcs.push(pic.src); else ctx.refuse('That file is not a picture');
      }
      if (srcs.length) set((b) => { b.pics.push(...srcs); }, 'slideshow pictures added');
      return;
    }
    const input = e.target.closest('input[data-slides-act]');
    if (!input || !ctx.section()) return;
    const k = input.dataset.slidesAct, v = parseFloat(input.value);
    if (!Number.isFinite(v)) { ctx.save(ctx.snap()); return; } // a typed non-number: the stored value comes back, no step
    const lim = k === 'time' ? TIME : FADE;
    set((b) => { b[k] = Math.round(within(lim, v) * 10) / 10; }, `slideshow ${k === 'time' ? 'time per picture' : 'fade'} set`);
  });
  let from = null;
  host.addEventListener('dragstart', (e) => {
    const t = e.target.closest?.('.sp-slide-tile');
    if (!t) return;
    from = +t.dataset.slide;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/x-slide', String(from));
  });
  host.addEventListener('dragover', (e) => { if (from != null && e.target.closest?.('.sp-slide-tile')) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } });
  host.addEventListener('drop', (e) => {
    const t = e.target.closest?.('.sp-slide-tile');
    if (from == null || !t) return;
    e.preventDefault();
    const to = +t.dataset.slide, was = from;
    from = null;
    if (to !== was) move(was, to);
  });
  host.addEventListener('dragend', () => { from = null; });
  host.addEventListener('keydown', (e) => {
    const t = e.target.closest?.('.sp-slide-tile');
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!t || !d || !e.altKey || !ctx.section()) return;
    e.preventDefault(); e.stopPropagation();
    const i = +t.dataset.slide, to = i + d;
    if (to < 0 || to >= ctx.section().bgSlides.pics.length) return;
    move(i, to);
    host.querySelector(`.sp-slide-tile[data-slide="${to}"]`)?.focus();
  });
}

// The page's side (page.html, exportPage, Preview): each slideshow of two or more pictures fades to the next one
// every Time per picture, while it is on screen and the tab is showing. Reduced motion: the first picture only.
export function bindBgSlides(doc) {
  const win = doc.defaultView;
  if (win.__bgSlides) return;
  win.__bgSlides = true;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const shows = new Set();
  const io = win.IntersectionObserver ? new win.IntersectionObserver((es) => { for (const e of es) e.target.__slides?.see(e.isIntersecting); }) : null;
  const upgrade = () => {
    for (const box of doc.querySelectorAll('.section-background-slides')) {
      const pics = [...box.querySelectorAll(':scope > .section-background-slide')];
      if (box.__slides || pics.length < 2) continue;
      const time = Math.min(15, Math.max(3, Number(box.dataset.time) || 6)) * 1000;
      let at = 0, timer = 0, seen = !io, held = false;
      const show = {
        go() {
          if (seen && !doc.hidden && !held) { if (!timer) timer = win.setTimeout(next, time); } else { win.clearTimeout(timer); timer = 0; }
        },
        see(v) { seen = v; show.go(); },
      };
      const next = () => {
        timer = 0;
        if (!box.isConnected) { io?.unobserve(box); shows.delete(show); return; }
        pics[at].style.opacity = '0';
        at = (at + 1) % pics.length;
        pics[at].style.opacity = '1';
        show.go();
      };
      // A Pause button, as the background video's: last in the section, Play (aria-pressed true) while held.
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'section-background-video-toggle section-background-slides-toggle';
      btn.innerHTML = '<span aria-hidden="true"></span>';
      const mark = () => { btn.setAttribute('aria-label', held ? 'Play' : 'Pause'); btn.setAttribute('aria-pressed', String(held)); };
      mark();
      btn.addEventListener('click', () => { held = !held; mark(); show.go(); });
      box.closest('.page-section')?.append(btn);
      box.__slides = show;
      shows.add(show);
      if (io) io.observe(box); else show.go();
    }
  };
  upgrade();
  doc.addEventListener('visibilitychange', () => { for (const s of shows) s.go(); });
  // A redraw of the page (page.html draws a newer Save in place) brings new sections.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const BG_SLIDES_SCRIPT = `(${bindBgSlides})(document);`;
