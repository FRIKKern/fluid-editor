// A playing Audio or Video block on the published page and in Export HTML fills the system's now-playing controls (ours): a
// phone's lock screen, a computer's media keys, the browser's media hub. Audio shows its Title and Artist, the site title as
// album and the tab icon as artwork; a Video the page title and its thumbnail when it has one. Play, Pause, Seek backward and
// forward (10 s) and Seek to drive the block that last played; the position bar follows it. Without media session support
// nothing changes. Listens on the document in the capture phase, so neither player changes; AUDIO_SCRIPT runs it.
export function bindMediaSession(doc) {
  const win = doc.defaultView, ms = win && win.navigator.mediaSession;
  if (!ms || win.__mediaActions) return;
  let cur = null;
  const ofBlock = (m) => (m instanceof win.HTMLAudioElement && m.closest('.audio-player')) || (m instanceof win.HTMLVideoElement && !m.muted && m.closest('.native-video-player'));
  const site = () => doc.querySelector('meta[name="apple-mobile-web-app-title"]')?.content || doc.querySelector('.header-title')?.textContent.trim() || '';
  const art = (src) => (src ? [{ src }] : []);
  const where = () => {
    if (!cur || !ms.setPositionState) return;
    const d = cur.duration;
    if (!Number.isFinite(d) || d <= 0) return;
    try { ms.setPositionState({ duration: d, playbackRate: cur.playbackRate || 1, position: Math.max(0, Math.min(d, cur.currentTime || 0)) }); } catch { /* a position the browser will not take */ }
  };
  const take = (m) => {
    cur = m;
    const box = m.closest('.audio-player'), album = site();
    const data = box
      ? { title: box.dataset.title || doc.title, artist: box.querySelector('.audio-artist')?.textContent || '', album, artwork: art(doc.querySelector('link[rel~="icon"]')?.href) }
      : { title: doc.title, artist: '', album, artwork: art(m.poster) };
    try { ms.metadata = new win.MediaMetadata(data); } catch { /* no MediaMetadata here */ }
  };
  const to = (t) => { if (!cur) return; const d = Number.isFinite(cur.duration) ? cur.duration : Infinity; cur.currentTime = Math.max(0, Math.min(d, t)); where(); };
  const acts = {
    play: () => { cur?.play().catch(() => {}); },
    pause: () => { cur?.pause(); },
    seekbackward: (e) => { if (cur) to(cur.currentTime - ((e && e.seekOffset) || 10)); },
    seekforward: (e) => { if (cur) to(cur.currentTime + ((e && e.seekOffset) || 10)); },
    seekto: (e) => { if (cur && e && Number.isFinite(e.seekTime)) to(e.seekTime); },
  };
  win.__mediaActions = acts;
  for (const [k, f] of Object.entries(acts)) try { ms.setActionHandler(k, f); } catch { /* an action this browser does not offer */ }
  for (const type of ['play', 'pause', 'ended', 'seeked', 'durationchange', 'ratechange']) {
    doc.addEventListener(type, (e) => {
      const m = e.target;
      if (!ofBlock(m)) return;
      if (type === 'play') take(m);
      if (m !== cur) return;
      ms.playbackState = m.paused ? 'paused' : 'playing';
      where();
    }, true);
  }
}
export const MEDIA_SESSION_SCRIPT = `(${bindMediaSession})(document);`;
