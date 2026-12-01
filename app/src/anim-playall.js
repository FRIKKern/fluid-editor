// Play all (ours, not read on the oracle): beside the Animations switch, a press plays the page's On Appear animations as a
// visitor scrolling down would see them. The canvas goes to the top and scrolls down at a steady pace; each section's
// blocks play as it comes into view, top to bottom and then left to right, the Site Styles stagger apart, each row with its
// own Delay and Duration. A block with no rows of its own plays the Site Styles animation, if one is picked. Stop, Escape
// or any press ends it at once; every block is back at rest after. Nothing changes the page, so there is no undo step.
import { rowOn, playing, playPreview, holdPose, releasePose, REST } from './animations.js';
import { FROM, SPEED, EASE, siteAnimStyle } from './site-anim.js';
import { staggerStep } from './site-anim-stagger.js';

// sections: the model's; view: 'desktop' or 'mobile'; stagger: the step in seconds; site: the Site Styles style or ''.
// The blocks that play, in page order: { sid, id, rows (its On Appear rows that play in view), site (the style it plays
// when it has no rows of its own, else ''), at (seconds after its section comes into view) }. Pure.
export function playOrder(sections, view, stagger = 0, site = '') {
  const step = +stagger || 0, out = [];
  for (const s of sections || []) {
    const items = (s.blocks || []).flatMap((b) => {
      const l = b.layout?.[view];
      if (!l || l.hidden) return [];
      const rows = playing((b.animations || []).map((a) => rowOn(a, view))).filter((a) => a.trigger === 'appear');
      const st = !b.animations?.length && site ? site : '';
      if (!rows.length && !st) return [];
      const [row, col] = Array.isArray(l.area) ? l.area : [0, 0];
      return [{ sid: s.id, id: b.id, row: +row || 0, col: +col || 0, rows, site: st }];
    }).sort((a, b) => a.row - b.row || a.col - b.col);
    items.forEach((x, n) => out.push({ ...x, at: Math.min(Math.round(n * step * 1000) / 1000, 1.2) }));
  }
  return out;
}

const PACE = 500; // px a second the canvas scrolls down
const SEEN = 0.8; // a section comes into view when its top passes 80% of the canvas' height
const HOLD = 600; // ms the last pose stays before the end
const SITE_TO = { opacity: '1', transform: 'none', clipPath: 'inset(0% 0% 0% 0%)' };
// The Site Styles style's waiting pose and its end, as keyframes for the block's content.
function siteFrames(style) {
  const from = {};
  for (const m of String(FROM[style] || '').matchAll(/([\w-]+):\s*([^;]+);/g)) from[m[1].replace(/-(\w)/g, (_, c) => c.toUpperCase())] = m[2].trim();
  return [from, Object.fromEntries(Object.keys(from).map((k) => [k, SITE_TO[k]]))];
}

// win: the canvas window; sections, view, styles: the model's; fe(sid): the section's element; el(bid): the block's;
// keep(target): a press there does not end it (the Play all button's own); done(): called once when it ends.
// Returns stop().
export function runPlayAll({ win, sections, view, styles, fe, el, keep = () => false, done }) {
  const doc = win.document, style = siteAnimStyle(styles), list = playOrder(sections, view, staggerStep(styles), style);
  const ms = (SPEED[styles?.anim?.speed] || SPEED.Medium) * 1000, frames = siteFrames(style);
  const timers = new Set(), held = [], waiting = new Set(list.map((x) => x.sid));
  let raf = 0, left = list.length, ended = false, scrolled = false;
  const later = (t, f) => { const id = setTimeout(() => { timers.delete(id); f(); }, t); timers.add(id); };
  const kid = (e) => e?.querySelector(':scope > :not(style)');
  // Every block waits in its first pose until its section comes in.
  for (const x of list) {
    const e = el(x.id);
    if (!e) { x.gone = true; left--; continue; }
    if (x.rows.length) { holdPose(e, x.rows[0].start || REST, x.rows[0]); held.push(() => releasePose(e)); continue; }
    const k = kid(e);
    if (!k) { x.gone = true; left--; continue; }
    x.wait = k.animate([frames[0], frames[0]], { duration: 1, fill: 'forwards' });
    held.push(() => { x.wait?.cancel(); x.run?.cancel(); });
  }
  const finish = () => { if (scrolled && !left) later(HOLD, stop); };
  const one = () => { left--; finish(); };
  const rowsOn = (e, rows, then) => { if (!rows.length) { then(); return; } playPreview(e, rows[0], () => rowsOn(e, rows.slice(1), then)); };
  const play = (x) => {
    if (x.gone) return;
    const e = el(x.id);
    if (x.rows.length) { rowsOn(e, x.rows, one); return; }
    x.wait.cancel();
    x.run = kid(e).animate(frames, { duration: ms, easing: EASE, fill: 'backwards' });
    x.run.onfinish = one;
  };
  const start = (sid) => { waiting.delete(sid); for (const x of list) if (x.sid === sid && !x.gone) later(x.at * 1000, () => play(x)); };
  const stop = () => {
    if (ended) return;
    ended = true;
    if (raf) win.cancelAnimationFrame(raf);
    for (const id of timers) clearTimeout(id);
    for (const f of held) f();
    for (const [t, type, f] of on) t.removeEventListener(type, f, true);
    done?.();
  };
  // While it plays the canvas cannot be edited: a press anywhere ends it and goes no further, keys go nowhere.
  const press = (e) => { if (keep(e.target)) return; e.preventDefault(); e.stopImmediatePropagation(); stop(); };
  const key = (e) => { if (keep(e.target) && e.key !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Escape') stop(); };
  const top = win.parent?.document && win.parent !== win ? win.parent : null;
  const on = [doc.defaultView, top].filter(Boolean).flatMap((w) => [[w, 'pointerdown', press], [w, 'keydown', key]]);
  for (const [t, type, f] of on) t.addEventListener(type, f, true);
  win.scrollTo({ top: 0, behavior: 'instant' });
  let t0 = 0;
  const frame = (now) => {
    t0 ||= now;
    const max = Math.max(0, (doc.scrollingElement || doc.documentElement).scrollHeight - win.innerHeight), y = Math.min(max, ((now - t0) / 1000) * PACE);
    win.scrollTo({ top: y, behavior: 'instant' });
    for (const sid of [...waiting]) { const r = fe(sid)?.getBoundingClientRect(); if (!r || r.top < win.innerHeight * SEEN || y >= max) start(sid); }
    if (y >= max && !waiting.size) { raf = 0; scrolled = true; finish(); return; }
    raf = win.requestAnimationFrame(frame);
  };
  raf = win.requestAnimationFrame(frame);
  return stop;
}

// The Play all button, put after the Animations switch (after); it reads Stop while it plays. args(): runPlayAll's
// options but keep and done. show(v) shows or hides it; hidden, it stops.
export function playAllButton(after, args) {
  const btn = after.ownerDocument.createElement('button');
  btn.type = 'button';
  btn.className = 'tb-anim-play';
  btn.hidden = true;
  btn.dataset.dev = '';
  btn.dataset.tip = 'Play every On Appear animation on the page, as a visitor scrolling would see them';
  btn.textContent = 'Play all';
  after.after(btn);
  let stop = null;
  btn.addEventListener('click', () => {
    if (stop) { stop(); return; }
    const o = args();
    if (!o?.win) return;
    stop = runPlayAll({ ...o, keep: (t) => btn.contains(t), done: () => { stop = null; btn.textContent = 'Play all'; } });
    btn.textContent = 'Stop';
  });
  return { show(v) { btn.hidden = !v; if (!v) stop?.(); } };
}
