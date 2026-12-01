// On the published page and in an export, the time under a video's seek bar ('1:23 / 4:00') is a button: a press
// shows the time left instead ('-2:37'), a second press goes back. The choice is kept in this browser
// (localStorage) for every video of the site, so the next video shows it too. A trimmed video (video-trim.js) counts
// within its part. A stream, whose length is unknown, keeps showing the time played. The button's spoken name says
// what it shows and what a press does; the name changes as the video plays, which a screen reader does not read out.
// The corner player (video-mini.js) gets its own time button, and the docked Audio bar (audio-dock.js) reads the same
// choice. Ours, inferred: not read on the oracle. The page and Export HTML run it through VIDEO_RESUME_SCRIPT, so it
// names nothing outside itself but the helpers it is handed; Preview and the canvas do not, and keep the plain time.

// Where the choice is kept; audio-dock.js reads the same key.
export const TIME_LEFT_KEY = 'fe-time-left';

// The time a label shows: elapsed and total, or the time left with a minus; elapsed alone when the length is unknown.
export function timeShown(t, duration, left, fmt) {
  const now = Math.max(0, Number(t) || 0);
  if (!Number.isFinite(duration) || duration <= 0) return fmt(now);
  return left ? `-${fmt(Math.max(0, duration - Math.min(now, duration)))}` : `${fmt(Math.min(now, duration))} / ${fmt(duration)}`;
}

export function bindTimeLeft(document, shown, fmt, key) {
  const win = document.defaultView;
  if (!win || win.frameElement?.id === 'site-frame') return;
  let store = null;
  try { store = win.localStorage; } catch { /* storage off: the choice lasts this visit */ }
  let left = false;
  try { left = store?.getItem(key) === '1'; } catch { /* as above */ }
  const SEL = '.native-video-player .vp-time, .fe-video-dock-time';
  // A trimmed video's part: its start and its length.
  const partOf = (v) => { const a = Number(v.dataset.trimStart) || 0, z = Number(v.dataset.trimEnd); return [a, Math.min(z > a ? z : Infinity, v.duration) - a]; };
  const say = (x) => {
    x = Math.max(0, Math.floor(x));
    const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = x % 60, w = (n, u) => `${n} ${u}${n === 1 ? '' : 's'}`;
    return [h ? w(h, 'hour') : '', h || m ? w(m, 'minute') : '', w(s, 'second')].filter(Boolean).join(' ');
  };
  // The label of a video: its player's, or the corner player's while it is docked there.
  const labelOf = (v) => v.closest('.native-video-player')?.querySelector('.vp-time') || v.closest('.fe-video-dock')?.querySelector('.fe-video-dock-time');
  const write = (v) => {
    const el = labelOf(v); if (!el) return;
    if (el.tagName !== 'BUTTON') { el.setAttribute('role', 'button'); el.tabIndex = 0; el.removeAttribute('aria-hidden'); el.style.cursor = 'pointer'; }
    const [from, d] = partOf(v), t = Math.max(0, (v.currentTime || 0) - from), known = Number.isFinite(d) && d > 0;
    // An unknown length leaves the player's own text alone; the corner player has none of its own.
    if (known || el.classList.contains('fe-video-dock-time')) el.textContent = shown(t, d, left, fmt);
    el.setAttribute('aria-label', !known ? `${say(t)} played`
      : left ? `${say(d - Math.min(t, d))} left, press to show elapsed time` : `${say(Math.min(t, d))} of ${say(d)}, press to show time left`);
  };
  const all = () => { for (const v of document.querySelectorAll('.native-video-player video, .fe-video-dock video')) write(v); };
  const flip = () => {
    left = !left;
    try { store?.setItem(key, left ? '1' : '0'); } catch { /* as above */ }
    all();
  };
  // After the player's own time (VIDEO_SCRIPT binds first), so this text is the one that shows.
  for (const k of ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked', 'play']) document.addEventListener(k, (e) => { if (e.target?.tagName === 'VIDEO') write(e.target); }, true);
  // The press is the label's alone: the player's own click (play or pause) and keys do not see it.
  document.addEventListener('click', (e) => { if (!e.target.closest?.(SEL)) return; e.stopPropagation(); flip(); }, true);
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest?.(SEL);
    if (!el || el.tagName === 'BUTTON' || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); flip();
  }, true);
  // Another tab's press counts here too.
  win.addEventListener('storage', (e) => { if (e.key === key) { left = e.newValue === '1'; all(); } });
  all();
  // page.html draws the page again (a Save in another tab): its new players get the button too.
  new win.MutationObserver((recs) => { if (recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.matches('video, .vp-time') || n.querySelector('video, .vp-time'))))) all(); }).observe(document.documentElement, { childList: true, subtree: true });
}
