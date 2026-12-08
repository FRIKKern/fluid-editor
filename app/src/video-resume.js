// A published Video block picks up where the visitor left it. Watched past its first 10 seconds and left before its last
// 10, the place is kept in this browser (localStorage, per page and block, for 30 days). On the next visit the player
// shows 'Resume from 1:23' and 'Start over' over its picture, under a line read out politely; Resume seeks there and
// plays, Start over plays from 0, and a press on Play alone resumes. Finishing the video or Start over forgets the place.
// An autoplaying muted loop is never kept. Neither button takes the focus on its own. Ours, inferred: the oracle's
// player has no such choice. The page and Export HTML run it as VIDEO_RESUME_SCRIPT, so it names nothing outside itself
// but the time format it is handed; Preview and the editor do not run it, so nothing is kept there.
import { vpTime } from './video-seek.js';
import { timeShown, bindTimeLeft } from './video-time-left.js';
import { videoTrimBounds } from './video-trim-bounds.js';

export function bindVideoResume(document, fmt) {
  const win = document.defaultView;
  let store;
  try { store = win.localStorage; } catch { return; }
  if (!store) return;
  const EDGE = 10, KEEP = 30 * 864e5;
  const slug = new URLSearchParams(win.location.search).get('page'), page = win.location.pathname + (slug ? `?page=${slug}` : '');
  const blockOf = (v) => (v?.tagName === 'VIDEO' && v.closest('.native-video-player') ? v.closest('.sqs-block-video') : null);
  // An autoplaying loop (it plays muted) is never kept.
  const looping = (v) => { try { const s = JSON.parse(v.closest('.sqs-native-video')?.dataset.configSettings || '{}'); return !!(s.autoPlay && s.loop); } catch { return false; } };
  const keyOf = (v) => { const b = blockOf(v); return b?.id && !looping(v) ? `fe-video-place:${page}#${b.id}` : null; };
  const read = (k) => {
    try { const x = JSON.parse(store.getItem(k)); if (x && x.t > 0 && Date.now() - x.at < KEEP) return x.t; } catch {}
    try { store.removeItem(k); } catch {}
    return null;
  };
  const forget = (v) => { const k = keyOf(v); if (k) try { store.removeItem(k); } catch {} };
  // played: started in this visit, so its place is the visitor's (not a first-picture seek). offer: the choice shown.
  const played = new WeakSet(), offer = new WeakMap();
  const keep = (v) => {
    const k = keyOf(v); if (!k || !played.has(v)) return;
    const t = v.currentTime, d = v.duration;
    if (t > EDGE && !(Number.isFinite(d) && t >= d - EDGE)) try { store.setItem(k, JSON.stringify({ t, at: Date.now() })); } catch {}
    else try { store.removeItem(k); } catch {}
  };
  const close = (v) => { offer.get(v)?.remove(); offer.delete(v); };
  const go = (v, t) => {
    const run = () => { if (t) v.currentTime = t; v.play()?.catch?.(() => {}); };
    if (v.readyState >= 1) run();
    else { v.addEventListener('loadedmetadata', run, { once: true }); v.preload = 'auto'; v.load(); }
  };
  const show = (v) => {
    if (offer.has(v) || !v.paused) return;
    const k = keyOf(v), t = k && read(k);
    if (!t) return;
    const box = document.createElement('div');
    box.className = 'vp-resume';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Pick up where you left off');
    box.innerHTML = '<p class="vp-resume-line" aria-live="polite"></p><button type="button" class="vp-resume-btn" data-vp="resume"></button><button type="button" class="vp-resume-btn" data-vp="restart">Start over</button>';
    box.querySelector('[data-vp="resume"]').textContent = `Resume from ${fmt(t)}`;
    // Its own presses: neither the player's play-or-pause nor the picture's double-click wait sees them.
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-vp]'); e.stopPropagation(); if (!b) return;
      close(v);
      if (b.dataset.vp === 'restart') { forget(v); go(v, 0); } else go(v, t);
    });
    offer.set(v, box);
    v.closest('.native-video-player').append(box);
    // Filled once in the page, so a screen reader announces it.
    setTimeout(() => { const line = box.querySelector('.vp-resume-line'); if (line) line.textContent = `You left off at ${fmt(t)}.`; }, 100);
  };
  // A press on Play (or a key, or the picture) while the choice shows resumes.
  document.addEventListener('play', (e) => {
    const v = e.target; if (!blockOf(v)) return;
    played.add(v);
    if (!offer.has(v)) return;
    const k = keyOf(v), t = k && read(k);
    close(v);
    if (t && v.currentTime < 1) v.currentTime = t;
  }, true);
  let last = 0;
  document.addEventListener('timeupdate', (e) => { if (!blockOf(e.target) || Date.now() - last < 1000) return; last = Date.now(); keep(e.target); }, true);
  document.addEventListener('pause', (e) => { if (blockOf(e.target)) keep(e.target); }, true);
  document.addEventListener('ended', (e) => { if (blockOf(e.target)) { forget(e.target); close(e.target); } }, true);
  win.addEventListener('pagehide', () => { for (const v of document.querySelectorAll('.native-video-player video')) if (!v.paused) keep(v); });
  const scan = () => { for (const v of document.querySelectorAll('.sqs-block-video .native-video-player video')) show(v); };
  scan();
  // page.html draws the page again (a Save in another tab): its new videos get their choice too.
  new win.MutationObserver((recs) => { if (recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.matches('video') || n.querySelector('video'))))) scan(); }).observe(document.documentElement, { childList: true, subtree: true });
}
// The time under Seek turns to the time left on a press (video-time-left.js), in the same script.
export const VIDEO_RESUME_SCRIPT = `(${bindVideoResume})(document, ${vpTime});\n(${bindTimeLeft})(document, ${timeShown}, ${vpTime}, ${videoTrimBounds});`;
