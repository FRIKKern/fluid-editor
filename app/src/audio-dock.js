// On the published page and in an export, an Audio block the visitor started that is scrolled wholly out of view while
// playing shows a slim bar docked at the bottom of the window: its title and artist, Play/Pause, a seek line with the
// time, Back to audio (scrolls to the block) and Close (pauses and hides the bar). Scrolling back hides it; the block's
// player and the bar stay in step, and when Autoplay next starts the next track (audio-next.js) the bar follows it. It
// sits above the Mobile Information Bar and below the Cookie Banner, and the page gets bottom room while it shows, so
// the page's last button is never under it. One bar at a time; a video's corner player (video-mini.js, the same rules
// for when to dock) is lifted over it. Under reduced motion it appears without its slide. Ours: not read on the oracle.
// AUDIO_NEXT_SCRIPT runs AUDIO_DOCK_SCRIPT, so bindAudioDock names nothing outside itself; its helpers come in as text.
// Its time follows the visitor's choice of the time left (video-time-left.js), read from the same key.
import { timeShown, TIME_LEFT_KEY } from './video-time-left.js';

// A playing player whose box is wholly above or below the window docks.
export function shouldDock(rect, view, playing) {
  return !!playing && (rect.bottom <= 0 || rect.top >= view.h);
}

// The bar's inside for a track: { title, artist }.
export function dockHtml(meta) {
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const title = meta.title || 'Audio', artist = meta.artist || '';
  return `<button type="button" class="fe-audio-dock-play" data-adock="play" aria-label="Pause">Pause</button>`
    + `<span class="fe-audio-dock-meta"><span class="fe-audio-dock-title">${esc(title)}</span>${artist ? `<span class="fe-audio-dock-artist">${esc(artist)}</span>` : ''}</span>`
    + `<input type="range" class="fe-audio-dock-seek" data-adock="seek" aria-label="Seek ${esc(title)}" min="0" max="0" step="any" value="0">`
    + `<span class="fe-audio-dock-time">0:00 / 0:00</span>`
    + `<button type="button" data-adock="back">Back to audio</button>`
    + `<button type="button" data-adock="close" aria-label="Close">×</button>`;
}

export function bindAudioDock(doc, dockIf = shouldDock, html = dockHtml, timeText, leftKey) {
  const win = doc.defaultView;
  if (!win || win.__audioDock || !doc.body) return;
  win.__audioDock = true;
  const css = doc.createElement('style');
  css.textContent = `.fe-audio-dock{position:fixed;left:0;right:0;bottom:var(--fe-audio-lift,0px);z-index:8990;display:flex;align-items:center;gap:8px;box-sizing:border-box;min-height:52px;padding:6px 12px;background:#111;color:#fff;font:13px/1.2 system-ui,sans-serif;box-shadow:0 -2px 12px rgba(0,0,0,.25)}
.fe-audio-dock[hidden],.fe-audio-dock-room[hidden]{display:none}.fe-audio-dock-room{display:block;height:var(--fe-audio-h,52px)}
.fe-audio-dock button{flex:0 0 auto;font:inherit;color:inherit;background:transparent;border:1px solid rgba(255,255,255,.35);border-radius:4px;padding:5px 9px;cursor:pointer}
.fe-audio-dock button:focus-visible,.fe-audio-dock input:focus-visible{outline:2px solid #fff;outline-offset:1px}
.fe-audio-dock-meta{display:flex;flex-direction:column;min-width:0;max-width:30%}.fe-audio-dock-meta span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fe-audio-dock-artist{opacity:.7;font-size:12px}.fe-audio-dock-seek{flex:1 1 auto;min-width:60px;accent-color:#fff}.fe-audio-dock-time{flex:0 0 auto;font-variant-numeric:tabular-nums;opacity:.85}
@media (max-width:540px){.fe-audio-dock-time{display:none}}
html.fe-audio-docked .fe-video-dock{bottom:calc(16px + var(--fe-audio-lift,0px) + var(--fe-audio-h,52px))}
@media (prefers-reduced-motion:no-preference){.fe-audio-dock:not([hidden]){animation:fe-audio-dock-in .25s ease-out}}
@keyframes fe-audio-dock-in{from{transform:translateY(100%);opacity:0}}`;
  (doc.head || doc.documentElement).appendChild(css);
  const fmt = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const root = doc.documentElement;
  // cur: the <audio> the visitor started last (the bar's track); shown: the bar is up for it.
  let cur = null, shown = false, bar = null, room = null;
  const boxOf = (a) => a && a.closest ? a.closest('.audio-player') : null;
  const metaOf = (box) => ({ title: box.dataset.title || (box.querySelector('.audio-title') || {}).textContent || '', artist: (box.querySelector('.audio-artist') || {}).textContent || '' });
  // The Mobile Information Bar, when it shows at the window's foot, lifts the bar over it.
  const lift = () => {
    let h = 0;
    for (const el of doc.querySelectorAll('.fe-info-bar')) {
      const r = el.getBoundingClientRect();
      if (r.height && r.bottom >= win.innerHeight - 2) h = Math.max(h, win.innerHeight - r.top);
    }
    root.style.setProperty('--fe-audio-lift', `${Math.round(h)}px`);
  };
  const draw = () => {
    if (!bar || !cur) return;
    const d = Number.isFinite(cur.duration) ? cur.duration : 0, t = cur.currentTime || 0, b = bar.querySelector('[data-adock="play"]'), s = bar.querySelector('[data-adock="seek"]');
    b.textContent = cur.paused ? 'Play' : 'Pause';
    b.setAttribute('aria-label', cur.paused ? 'Play' : 'Pause');
    s.max = String(d);
    s.value = String(t);
    s.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
    let left = false;
    try { left = !!timeText && !!leftKey && win.localStorage.getItem(leftKey) === '1'; } catch { /* storage off */ }
    bar.querySelector('.fe-audio-dock-time').textContent = left ? timeText(t, cur.duration, true, fmt) : `${fmt(t)} / ${fmt(d)}`;
  };
  const hide = () => {
    if (!shown) return;
    shown = false;
    bar.hidden = true;
    room.hidden = true;
    root.classList.remove('fe-audio-docked');
  };
  const show = () => {
    if (!bar) {
      bar = doc.createElement('div');
      bar.className = 'fe-audio-dock';
      bar.hidden = true;
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Audio player');
      bar.addEventListener('click', (e) => {
        const act = e.target.closest ? (e.target.closest('[data-adock]') || {}).dataset : null, a = cur;
        if (!act || !a) return;
        if (act.adock === 'play') { if (a.paused) a.play().catch(() => {}); else a.pause(); }
        else if (act.adock === 'close') { a.pause(); cur = null; hide(); }
        else if (act.adock === 'back') {
          const calm = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches, box = boxOf(a);
          if (box) { box.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); try { box.focus({ preventScroll: true }); } catch { /* old browser */ } }
        }
      });
      bar.addEventListener('input', (e) => {
        if (!cur || !e.target.matches('[data-adock="seek"]')) return;
        cur.currentTime = Number(e.target.value) || 0;
        draw();
      });
      room = doc.createElement('div');
      room.className = 'fe-audio-dock-room';
      room.hidden = true;
      room.setAttribute('aria-hidden', 'true');
    }
    if (!bar.isConnected) doc.body.appendChild(bar);
    if (!room.isConnected) doc.body.appendChild(room);
    const box = boxOf(cur);
    if (bar.dataset.for !== cur.src || !bar.firstChild) { bar.innerHTML = html(metaOf(box)); bar.dataset.for = cur.src; }
    lift();
    const was = shown;
    shown = true;
    bar.hidden = false;
    room.hidden = false;
    root.style.setProperty('--fe-audio-h', `${Math.ceil(bar.getBoundingClientRect().height) || 52}px`);
    root.classList.add('fe-audio-docked');
    if (!was) draw();
  };
  // Up when the track plays out of view; once up it stays while the block is out of view, so Play there resumes it.
  const check = () => {
    const box = boxOf(cur);
    if (!box || !box.isConnected) { cur = null; hide(); return; }
    const r = box.getBoundingClientRect(), view = { h: win.innerHeight };
    if (!dockIf(r, view, true)) { hide(); return; }
    if (shown || dockIf(r, view, !cur.paused && !cur.ended)) { show(); draw(); }
  };
  let queued = false;
  const soon = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; check(); }); };
  win.addEventListener('scroll', soon, { passive: true });
  win.addEventListener('resize', soon);
  doc.addEventListener('play', (e) => {
    const a = e.target;
    if (!(a instanceof win.HTMLAudioElement) || !boxOf(a)) return;
    // A new track (Autoplay next, or another player pressed) takes the bar over.
    if (cur !== a) { cur = a; if (bar) bar.dataset.for = ''; }
    check();
    draw();
  }, true);
  for (const t of ['pause', 'ended', 'timeupdate', 'durationchange', 'seeked']) doc.addEventListener(t, (e) => { if (e.target === cur && shown) draw(); }, true);
}
export const AUDIO_DOCK_SCRIPT = `(${bindAudioDock})(document, ${shouldDock}, ${dockHtml}, ${timeShown}, ${JSON.stringify(TIME_LEFT_KEY)});`;
