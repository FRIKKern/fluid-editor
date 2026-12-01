// Animations > Play all (ours, not read on the oracle): beside the Animations switch, a press scrolls the canvas to the
// top and plays every block's On Appear rows section by section, as a visitor scrolling down at a steady pace sees them:
// each block of a section starts when the section comes into view, with each row's Delay and Duration and the Site Styles
// stagger in reading order. A block with no rows of its own plays the Site Styles animation, when one is picked. At the
// end, or on Stop, a key or any press, every block is back at rest. Nothing on the page changes: no undo step.
import { rowOn, playing, playPreview, holdPose, releasePose, REST } from './animations.js';
import { SPEED } from './site-anim.js';
import { staggerStep } from './site-anim-stagger.js';

const PACE = 500; // px a second, the canvas's steady scroll
const HOLD = 300; // ms at the end before every block is let go

// sections: the model's sections in page order; view: 'desktop' or 'mobile'; stagger: the Site Styles step in seconds;
// site: the Site Styles animation style, '' for none. The blocks that play, by section and reading order (row, then
// column, in this view), each { sid, bid, rows, site, at }: rows, its On Appear rows that play here; site, true for a
// block that plays the Site Styles animation instead; at, its stagger wait in seconds (capped at 1.2s). Pure.
export function playOrder(sections, view, stagger, site = '') {
  const out = [];
  for (const s of sections || []) {
    const list = [];
    for (const b of s.blocks || []) {
      const l = b.layout?.[view];
      if (!l || l.hidden || !Array.isArray(l.area)) continue;
      const own = b.animations || [];
      const rows = playing(own.map((a) => rowOn(a, view))).filter((a) => a.trigger === 'appear');
      if (rows.length) list.push({ sid: s.id, bid: b.id, rows, site: false, area: l.area });
      else if (site && !own.length) list.push({ sid: s.id, bid: b.id, rows: [], site: true, area: l.area });
    }
    list.sort((a, b) => a.area[0] - b.area[0] || a.area[1] - b.area[1]);
    list.forEach(({ area, ...x }, n) => out.push({ ...x, at: Math.min(Math.round(n * (+stagger || 0) * 1000) / 1000, 1.2) }));
  }
  return out;
}

// o: { doc, order (playOrder's), el(bid), section(sid), site, speed (Site Styles Speed name), done() }. Plays it; returns
// stop(), which puts every block at rest at once (done() runs once, either way).
export function runPlayAll(o) {
  const { doc } = o, win = doc.defaultView, timers = new Set(), touched = new Set(), siteEls = [];
  const bodyWas = doc.body.dataset.siteAnim;
  const secs = [...new Set(o.order.map((x) => x.sid))];
  const started = new Set();
  let raf = 0, y = 0, pending = 0, scrolled = false, ended = false, last = 0;
  const later = (fn, ms) => { const t = win.setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const stop = () => {
    if (ended) return;
    ended = true;
    if (raf) win.cancelAnimationFrame(raf);
    for (const t of timers) win.clearTimeout(t);
    for (const el of touched) releasePose(el);
    for (const el of siteEls) {
      el.classList.remove('site-anim-wait', 'site-anim-in');
      const kid = el.querySelector(':scope > :not(style)');
      if (kid) kid.style.transitionDelay = '';
    }
    if (bodyWas === undefined) delete doc.body.dataset.siteAnim; else doc.body.dataset.siteAnim = bodyWas;
    o.done?.();
  };
  const finish = () => { if (!ended && scrolled && !pending) later(stop, HOLD); };
  const one = () => { pending--; finish(); };
  // Each block stands in its first row's Start pose, or the Site Styles waiting state, until its section comes in.
  for (const x of o.order) {
    const el = o.el(x.bid);
    if (!el) continue;
    if (x.site) { el.classList.add('site-anim-wait'); siteEls.push(el); } else { holdPose(el, x.rows[0].start || REST, x.rows[0]); touched.add(el); }
  }
  if (siteEls.length && o.site) doc.body.dataset.siteAnim = o.site;
  const playRows = (el, rows, at, i = 0) => {
    const a = rows[i];
    playPreview(el, { ...a, delay: `${(parseFloat(a.delay) || 0) + (i ? 0 : at)}s` }, () => {
      if (ended) return;
      if (i + 1 < rows.length) playRows(el, rows, at, i + 1); else one();
    });
  };
  const play = (sid) => {
    started.add(sid);
    for (const x of o.order) {
      if (x.sid !== sid) continue;
      const el = o.el(x.bid);
      if (!el) continue;
      pending++;
      if (!x.site) { playRows(el, x.rows, x.at); continue; }
      const kid = el.querySelector(':scope > :not(style)');
      if (kid) { win.getComputedStyle(kid).opacity; if (x.at) kid.style.transitionDelay = `${x.at}s`; }
      el.classList.replace('site-anim-wait', 'site-anim-in');
      later(one, ((SPEED[o.speed] || SPEED.Medium) + x.at) * 1000);
    }
  };
  // A section comes in when its top passes 85% of the canvas's height, as a visitor scrolls down.
  const look = () => {
    for (const sid of secs) {
      if (started.has(sid)) continue;
      const r = o.section(sid)?.getBoundingClientRect();
      if (!r || r.top < win.innerHeight * 0.85) play(sid);
    }
  };
  const step = (now) => {
    raf = 0;
    if (ended) return;
    const max = Math.max(0, doc.scrollingElement.scrollHeight - win.innerHeight);
    y = Math.min(max, y + (last ? (now - last) / 1000 : 0) * PACE);
    last = now;
    win.scrollTo({ top: y, behavior: 'instant' });
    look();
    if (y >= max) { for (const sid of secs) if (!started.has(sid)) play(sid); scrolled = true; finish(); return; }
    raf = win.requestAnimationFrame(step);
  };
  win.scrollTo({ top: 0, behavior: 'instant' });
  if (!o.order.length) { scrolled = true; finish(); } else raf = win.requestAnimationFrame(step);
  return { stop };
}

// The Play all button beside the switch (anim-badges.js): shown while the switch is on and not in Preview. Stop is the same
// button; a key or any other press, here or on the canvas, ends it too and does nothing else (the canvas is not edited
// while it plays). deps: { sections, view, siteAnim, doc(), block(bid), section(sid), styles(), busy(on) }.
export function bindPlayAll(sw, deps) {
  const btn = sw.ownerDocument.createElement('button');
  btn.type = 'button';
  btn.className = 'tb-autosave tb-anim-playall';
  btn.hidden = true;
  if (sw.hasAttribute('data-dev')) btn.setAttribute('data-dev', ''); // as the switch, a control of ours
  sw.after(btn);
  let run = null, wins = [];
  const label = () => { btn.textContent = run ? 'Stop' : 'Play all'; btn.setAttribute('aria-label', run ? 'Stop playing animations' : 'Play all animations'); btn.setAttribute('aria-pressed', String(!!run)); };
  const press = (e) => { if (e.target === btn) return; e.preventDefault(); e.stopImmediatePropagation(); end(); };
  const key = (e) => { e.preventDefault(); e.stopImmediatePropagation(); end(); };
  const off = () => { for (const w of wins) { w.removeEventListener('pointerdown', press, true); w.removeEventListener('keydown', key, true); } wins = []; };
  const end = () => { const r = run; run = null; off(); r?.stop(); };
  const start = () => {
    const doc = deps.doc();
    if (!doc) return;
    const st = deps.styles() || {}, site = String(st.anim?.style || '').toLowerCase();
    const order = playOrder(deps.sections(), deps.view(), staggerStep(st), deps.siteAnim() ? site : '');
    deps.busy?.(true);
    document.body.classList.add('is-playing-all');
    run = { stop: () => {} };
    label();
    wins = [window, doc.defaultView];
    for (const w of wins) { w.addEventListener('pointerdown', press, true); w.addEventListener('keydown', key, true); }
    const r = runPlayAll({ doc, order, el: deps.block, section: deps.section, site, speed: st.anim?.speed, done: () => {
      off(); run = null; document.body.classList.remove('is-playing-all'); label(); deps.busy?.(false);
    } });
    if (run) run = r;
  };
  btn.addEventListener('click', () => (run ? end() : start()));
  label();
  return { show: (yes) => { btn.hidden = !yes; if (!yes) end(); }, stop: end };
}
