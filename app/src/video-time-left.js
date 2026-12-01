// On the published page and in an export, a video's time under its Seek bar (Full controls) is a button: a press turns
// '1:23 / 4:00' into the time left, '-2:37', and a second press back. The choice is kept in this browser (localStorage,
// one setting for the whole site) for every video, and the docked Audio bar's time (audio-dock.js) follows it. A trimmed
// video counts within its part. Its spoken name says what it shows and what a press does; it is not read out as it
// changes. A length not known (a stream) shows the time played alone. Ours, inferred: not read on the oracle. The page
// and Export HTML run it in VIDEO_RESUME_SCRIPT, so it names nothing outside itself; Preview and the canvas keep the
// plain time.

// The time shown for t of a length, written as fmt writes times: '1:23 / 4:00', or with left '-2:37'.
export function timeShown(t, duration, left, fmt) {
  if (!Number.isFinite(duration)) return fmt(t);
  return left && duration > 0 ? `-${fmt(Math.max(0, Math.floor(duration) - Math.floor(t)))}` : `${fmt(t)} / ${fmt(duration)}`;
}

export function bindTimeLeft(doc, shown, fmt) {
  const win = doc.defaultView;
  // The editor's canvas (its Preview too) is the frame named site-frame.
  if (!win || win.__timeLeft || (win.frameElement && win.frameElement.id === 'site-frame')) return;
  win.__timeLeft = true;
  const KEY = 'fluid-editor:video-time-left'; // audio-dock.js reads the same key
  let left = false;
  try { left = win.localStorage.getItem(KEY) === '1'; } catch { /* storage shut */ }
  // A trimmed video's part (video-trim.js): its start and length.
  const partOf = (v) => { const a = Number(v.dataset.trimStart) || 0, z = Number(v.dataset.trimEnd); return [a, Math.min(z > a ? z : Infinity, v.duration) - a]; };
  // A time in words, for a screen reader: '2 minutes 37 seconds'.
  const say = (x) => {
    x = Math.max(0, Math.floor(x));
    const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`, h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = x % 60;
    return [h && n(h, 'hour'), m && n(m, 'minute'), (s || !(h || m)) && n(s, 'second')].filter(Boolean).join(' ');
  };
  // The page draws a span; it becomes a button, which keeps the length it was drawn with for before the video loads.
  const make = (s) => {
    if (s.tagName === 'BUTTON') return s;
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = s.className;
    b.textContent = s.textContent;
    b.dataset.len = (/ \/ (.+)$/.exec(s.textContent) || [])[1] || '';
    s.replaceWith(b);
    return b;
  };
  const draw = (b) => {
    const v = b.closest('.native-video-player')?.querySelector('video');
    if (!v) return;
    const press = `press to show ${left ? 'elapsed time' : 'time left'}`;
    let what;
    if (v.readyState < 1) {
      // Not loaded yet: the length the page wrote, from its start.
      const len = b.dataset.len;
      if (!len) { b.setAttribute('aria-label', `Time, ${press}`); return; }
      b.textContent = left ? `-${len}` : `${fmt(0)} / ${len}`;
      what = left ? `${len} left` : `${fmt(0)} of ${len}`;
    } else {
      const [from, len] = partOf(v), now = Math.max(0, Math.min(Number.isFinite(len) ? len : Infinity, v.currentTime - from));
      b.textContent = shown(now, len, left, fmt);
      what = !Number.isFinite(len) ? `${say(now)} played` : left && len > 0 ? `${say(Math.floor(len) - Math.floor(now))} left` : `${say(now)} of ${say(len)}`;
    }
    b.setAttribute('aria-label', `${what}, ${press}`);
  };
  const all = () => { for (const s of doc.querySelectorAll('.native-video-player .vp-time')) draw(make(s)); };
  // After the player's own writing (VIDEO_SCRIPT listens first), so this text is the one that shows.
  for (const k of ['timeupdate', 'loadedmetadata', 'durationchange', 'seeked', 'emptied']) {
    doc.addEventListener(k, (e) => { const s = e.target.closest?.('.native-video-player')?.querySelector('.vp-time'); if (s) draw(make(s)); }, true);
  }
  // A press flips the choice for every video; the player's own press (play or pause) does not see it.
  doc.addEventListener('click', (e) => {
    if (!e.target.closest?.('.native-video-player button.vp-time')) return;
    e.stopPropagation();
    left = !left;
    try { if (left) win.localStorage.setItem(KEY, '1'); else win.localStorage.removeItem(KEY); } catch { /* storage shut */ }
    all();
  }, true);
  // Another tab's choice.
  win.addEventListener('storage', (e) => { if (e.key === KEY) { left = e.newValue === '1'; all(); } });
  all();
  // page.html draws the page again (a Save in another tab): its new players get the button too.
  new win.MutationObserver((recs) => { if (recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.matches('span.vp-time') || n.querySelector('span.vp-time'))))) all(); }).observe(doc.documentElement, { childList: true, subtree: true });
}
