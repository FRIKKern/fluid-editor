// A published Audio block the visitor started that is scrolled wholly out of view while playing shows a slim bar docked at
// the bottom of the window (ours, as podcast sites do; not read on the oracle): its Title and Artist, Play/Pause, a seek
// line with the time, Back to audio (scrolls to the block) and Close (pauses and hides the bar). Scrolling back hides it;
// the bar and the block's own player drive the same <audio>, so they stay in step. When Autoplay next (audio-next.js) starts
// the next track, the bar follows it. It sits above the Mobile Information Bar and a docked video (video-mini.js), under
// the Cookie Banner, and the page gets room at its end while it shows. Reduced motion: no slide. AUDIO_NEXT_SCRIPT runs it,
// passing shouldDock and dockHtml, so bindAudioDock names nothing outside itself.

// Dock when playing and the block's box is wholly above or below the window.
export function shouldDock(rect, view, playing) {
  return !!playing && !!rect && (rect.bottom <= 0 || rect.top >= view.h);
}

// The bar's inside for a track: { title, artist }.
export function dockHtml(meta) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const title = (meta && meta.title) || 'Audio', artist = (meta && meta.artist) || '';
  return `<div class="fe-adock-meta"><div class="fe-adock-title">${esc(title)}</div>${artist ? `<div class="fe-adock-artist">${esc(artist)}</div>` : ''}</div>`
    + '<button type="button" class="fe-adock-play" data-adock="play" aria-label="Pause">Pause</button>'
    + '<input type="range" class="fe-adock-seek" aria-label="Seek" min="0" max="0" step="any" value="0"><span class="fe-adock-time">0:00 / 0:00</span>'
    + '<button type="button" data-adock="back">Back to audio</button><button type="button" data-adock="close" aria-label="Close">×</button>';
}

export function bindAudioDock(doc, should, html) {
  const win = doc.defaultView;
  if (!win || win.__audioDock) return;
  win.__audioDock = true;
  const css = doc.createElement('style');
  css.textContent = `.fe-adock{position:fixed;left:12px;right:12px;bottom:calc(12px + var(--fe-adock-lift,0px));max-width:640px;margin:0 auto;z-index:8999;display:flex;align-items:center;gap:8px;box-sizing:border-box;padding:8px 10px;background:#111;color:#fff;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.3);font:13px/1.2 system-ui,sans-serif}
.fe-adock[hidden],.fe-adock-room[hidden]{display:none}.fe-adock-meta{min-width:0;flex:0 1 160px}.fe-adock-title,.fe-adock-artist{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fe-adock-artist{opacity:.7;font-size:12px}
.fe-adock-seek{flex:1 1 auto;min-width:60px;accent-color:#fff}.fe-adock-time{flex:0 0 auto;font-variant-numeric:tabular-nums;opacity:.8}
.fe-adock button{flex:0 0 auto;font:inherit;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.35);border-radius:4px;padding:5px 9px;cursor:pointer}
.fe-adock button:focus-visible,.fe-adock-seek:focus-visible{outline:2px solid #fff;outline-offset:1px}
@media (max-width:520px){.fe-adock{flex-wrap:wrap}.fe-adock-meta{flex:1 1 100%}}
@media (prefers-reduced-motion:no-preference){.fe-adock:not([hidden]){animation:fe-adock-in .25s ease-out}}
@keyframes fe-adock-in{from{transform:translateY(24px);opacity:0}}`;
  (doc.head || doc.documentElement).appendChild(css);
  const fmt = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  let bar = null, room = null, cur = null, shown = false, frame = 0;
  const boxOf = (a) => (a && a.closest ? a.closest('.audio-player') : null);
  const metaOf = (box) => ({ title: box.dataset.title || '', artist: (box.querySelector('.audio-artist') || {}).textContent || '' });
  const draw = () => {
    if (!bar || !cur) return;
    const on = !cur.paused, d = Number.isFinite(cur.duration) ? cur.duration : 0, t = cur.currentTime || 0;
    const play = bar.querySelector('[data-adock="play"]'), seek = bar.querySelector('.fe-adock-seek');
    play.textContent = on ? 'Pause' : 'Play';
    play.setAttribute('aria-label', on ? 'Pause' : 'Play');
    seek.max = String(d);
    seek.value = String(t);
    seek.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
    bar.querySelector('.fe-adock-time').textContent = `${fmt(t)} / ${fmt(d)}`;
  };
  // Lifted over a Mobile Information Bar and over a docked video it would cover; the page's end gets room for it.
  const place = () => {
    if (!bar || bar.hidden) return;
    let lift = 0;
    const ib = doc.querySelector('.fe-info-bar'), r = ib && ib.getBoundingClientRect();
    if (r && r.height && r.bottom >= win.innerHeight - 2) lift = win.innerHeight - r.top;
    const vd = doc.querySelector('.fe-video-dock:not([hidden])'), v = vd && vd.getBoundingClientRect(), me = bar.getBoundingClientRect();
    if (v && v.height && v.left < me.right && v.right > me.left) lift = Math.max(lift, win.innerHeight - v.top - 4);
    bar.style.setProperty('--fe-adock-lift', `${lift}px`);
    room.style.height = `${bar.offsetHeight + lift + 24}px`;
  };
  const show = (on) => {
    shown = on;
    if (!bar) return;
    bar.hidden = !on;
    room.hidden = !on;
    if (on) { draw(); place(); }
  };
  const fill = () => {
    const box = boxOf(cur);
    if (!bar || !box) return;
    bar.innerHTML = html(metaOf(box));
    bar.setAttribute('aria-label', `Audio player: ${metaOf(box).title || 'Audio'}`);
    draw();
  };
  const make = () => {
    bar = doc.createElement('div');
    bar.className = 'fe-adock';
    bar.hidden = true;
    bar.setAttribute('role', 'region');
    room = doc.createElement('div');
    room.className = 'fe-adock-room';
    room.hidden = true;
    room.setAttribute('aria-hidden', 'true');
    bar.addEventListener('click', (e) => {
      const b = e.target.closest ? e.target.closest('[data-adock]') : null, a = cur;
      if (!b || !a) return;
      const act = b.dataset.adock;
      if (act === 'play') { if (a.paused) a.play().catch(() => {}); else a.pause(); }
      else if (act === 'close') { a.pause(); cur = null; show(false); }
      else if (act === 'back') {
        const box = boxOf(a), calm = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!box) return;
        box.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
        // The bar goes as the block comes back, so the focus goes to the block's player.
        try { box.focus({ preventScroll: true }); } catch { /* an old browser */ }
      }
    });
    bar.addEventListener('input', (e) => {
      if (!cur || !e.target.classList.contains('fe-adock-seek')) return;
      const d = Number.isFinite(cur.duration) ? cur.duration : 0, t = Number(e.target.value);
      cur.currentTime = Math.max(0, d ? Math.min(d, t) : t);
      draw();
    });
    doc.body.appendChild(room);
    doc.body.appendChild(bar);
  };
  const check = () => {
    frame = 0;
    const box = boxOf(cur);
    if (!cur || !box || !box.isConnected) { if (shown) show(false); return; }
    const r = box.getBoundingClientRect(), view = { h: win.innerHeight };
    // Once shown it stays while the block is out of view, paused or not; it comes only for a playing track.
    if (shown) { if (!should(r, view, true)) show(false); else place(); }
    else if (should(r, view, !cur.paused)) { if (!bar) { make(); fill(); } show(true); }
  };
  const soon = () => { if (!frame) frame = win.requestAnimationFrame(check); };
  win.addEventListener('scroll', soon, { passive: true });
  win.addEventListener('resize', soon);
  doc.addEventListener('play', (e) => {
    const a = e.target;
    if (!(a instanceof win.HTMLAudioElement) || !boxOf(a)) return;
    // Autoplay next, or another player started: the bar follows the track that plays.
    if (a !== cur) { cur = a; fill(); }
    draw();
    soon();
  }, true);
  for (const type of ['pause', 'ended', 'timeupdate', 'seeked', 'durationchange', 'loadedmetadata']) {
    doc.addEventListener(type, (e) => { if (e.target === cur) draw(); }, true);
  }
}
export const AUDIO_DOCK_SCRIPT = `(${bindAudioDock})(document, ${shouldDock}, ${dockHtml});`;
