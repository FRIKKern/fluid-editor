// A published Audio block picks up where the visitor stopped (ours, inferred: the oracle's player has no such choice).
// Listened to past its first 15 seconds and left before its last 15, the place is kept in this browser (localStorage, per
// page and block, for 30 days). On the next visit a slim line under the player's title reads 'Resume from 12:40', with
// Resume and Start over, read out politely; Resume seeks there and plays, Start over plays from 0 and forgets the place, and
// a press on the player's own Play resumes. Finishing the sound forgets the place; when Autoplay next (audio-next.js)
// starts the next track it plays from 0 and is kept from then on. The docked bar (audio-dock.js) draws the resumed time on
// its play and seeked. AUDIO_NEXT_SCRIPT runs it on the page and in Export HTML, so bindAudioResume names nothing outside
// itself but what it is handed; Preview and the canvas do not run it, so nothing is kept there.

// A place worth keeping: past the first 15 seconds and, when the length is known, before the last 15.
export function resumeWorth(t, duration) {
  return Number.isFinite(t) && t > 15 && !(Number.isFinite(duration) && duration > 0 && t >= duration - 15);
}

// The places kept (raw: the stored text), without those older than 30 days or unreadable: { 'page|block': { t, at } }.
export function keptPlaces(raw, now) {
  let all = {};
  try { all = JSON.parse(raw || '{}') || {}; } catch { return {}; }
  const out = {};
  if (typeof all !== 'object') return out;
  for (const [k, x] of Object.entries(all)) if (x && x.t > 0 && Number.isFinite(x.at) && now - x.at < 30 * 864e5) out[k] = { t: x.t, at: x.at };
  return out;
}

// The time on the line: 12:40.
const clock = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function bindAudioResume(doc, fmt, worth, kept) {
  const win = doc.defaultView;
  if (!win || win.__audioResume) return;
  win.__audioResume = true;
  let store;
  try { store = win.localStorage; } catch { return; }
  if (!store) return;
  const KEY = 'fluid-editor:audio-places';
  const slug = new URLSearchParams(win.location.search).get('page'), page = win.location.pathname + (slug ? `?page=${slug}` : '');
  const blockOf = (a) => (a instanceof win.HTMLAudioElement && a.closest('.audio-player') ? a.closest('.sqs-block-audio') : null);
  const keyOf = (a) => { const b = blockOf(a); return b && b.id ? `${page}|${b.id}` : null; };
  const all = () => { let raw = null; try { raw = store.getItem(KEY); } catch { /* storage shut */ } return kept(raw, Date.now()); };
  const put = (k, x) => { const m = all(); if (x) m[k] = x; else delete m[k]; try { store.setItem(KEY, JSON.stringify(m)); } catch { /* storage full or shut */ } };
  const read = (a) => { const k = keyOf(a), x = k && all()[k]; return x ? x.t : null; };
  const forget = (a) => { const k = keyOf(a); if (k) put(k, null); };
  // played: started in this visit, so its place is the visitor's. offer: the line shown. endedAt: the last track's end.
  const played = new WeakSet(), offer = new WeakMap();
  let endedAt = 0;
  const keep = (a) => {
    const k = keyOf(a);
    if (!k || !played.has(a)) return;
    put(k, worth(a.currentTime, a.duration) ? { t: a.currentTime, at: Date.now() } : null);
  };
  const close = (a) => { const el = offer.get(a); if (el) el.remove(); offer.delete(a); };
  const go = (a, t) => {
    const run = () => { if (t) a.currentTime = t; const p = a.play(); if (p && p.catch) p.catch(() => {}); };
    if (a.readyState >= 1) run();
    else { a.addEventListener('loadedmetadata', run, { once: true }); a.load(); }
  };
  const css = doc.createElement('style');
  css.textContent = '.audio-resume{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:4px;font-size:12px}.audio-player>.audio-resume{flex:1 0 100%}.audio-player:has(>.audio-resume){flex-wrap:wrap}.audio-resume-line{opacity:.8}.audio-resume button{padding:2px 6px;border:1px solid var(--audio-track,currentColor);border-radius:4px;background:none;color:inherit;font:inherit;cursor:pointer}';
  (doc.head || doc.documentElement).appendChild(css);
  const show = (a) => {
    if (offer.has(a) || !a.paused) return;
    const t = read(a);
    if (!t) return;
    const box = a.closest('.audio-player'), el = doc.createElement('div');
    el.className = 'audio-resume';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Pick up where you stopped');
    el.innerHTML = '<span class="audio-resume-line" aria-live="polite"></span><button type="button" data-au-resume="go">Resume</button><button type="button" data-au-resume="restart">Start over</button>';
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-au-resume]');
      if (!b) return;
      close(a);
      if (b.dataset.auResume === 'restart') { forget(a); go(a, 0); } else go(a, t);
    });
    offer.set(a, el);
    // Under the title (and artist) when the player has one; else a row of its own.
    (box.querySelector('.audio-meta') || box).appendChild(el);
    // Filled once in the page, so a screen reader announces it.
    setTimeout(() => { const line = el.querySelector('.audio-resume-line'); if (line) line.textContent = `Resume from ${fmt(t)}`; }, 100);
  };
  doc.addEventListener('play', (e) => {
    const a = e.target;
    if (!blockOf(a)) return;
    played.add(a);
    if (!offer.has(a)) return;
    close(a);
    // Autoplay next starts the next track from 0 just after one ends: that one starts over.
    if (Date.now() - endedAt < 1000) { forget(a); return; }
    // The player's own Play while the line shows resumes.
    const t = read(a);
    // Marked as Autoplay next's own seek (audio-next.js), so it does not break the chain.
    if (t && a.currentTime < 1) { a.__auNextSeek = true; a.currentTime = t; }
  }, true);
  let last = 0;
  doc.addEventListener('timeupdate', (e) => { if (!blockOf(e.target) || Date.now() - last < 1000) return; last = Date.now(); keep(e.target); }, true);
  doc.addEventListener('pause', (e) => { if (blockOf(e.target) && !e.target.ended) keep(e.target); }, true);
  doc.addEventListener('ended', (e) => { if (!blockOf(e.target)) return; endedAt = Date.now(); forget(e.target); close(e.target); }, true);
  win.addEventListener('pagehide', () => { for (const a of doc.querySelectorAll('.sqs-block-audio .audio-player audio')) if (!a.paused) keep(a); });
  const scan = () => { for (const a of doc.querySelectorAll('.sqs-block-audio .audio-player audio')) show(a); };
  scan();
  // page.html draws the page again (a Save in another tab): its new players get their line too.
  if (win.MutationObserver) new win.MutationObserver((recs) => { if (recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.matches('audio') || n.querySelector('audio'))))) scan(); }).observe(doc.documentElement, { childList: true, subtree: true });
}

export const AUDIO_RESUME_SCRIPT = `(${bindAudioResume})(document, ${clock}, ${resumeWorth}, ${keptPlaces});`;
