// A published video keeps the visitor's volume and Mute (ours, inferred: not read on the oracle). The Volume slider, Mute
// and the volume keys of a video's player, and the Up and Down keys of an Audio block's, are kept in this browser
// (localStorage, one setting for the whole site; a window value for this page where storage is shut). Every video and
// Audio on the page, a later page and a later visit start at that volume, muted if the visitor muted. Kept unmuted, a
// video the owner set muted or to autoplay stays muted until the visitor unmutes it, as browsers require; Unmute then
// takes the kept volume. Volume 0 counts as muted, and Unmute brings back the last volume above 0 (at least 0.1). The
// page and Export HTML run it in VIDEO_SEEK_SCRIPT; the editor's canvas and Preview keep their own volume.

// The kept setting from its stored text: { volume, muted }, or null when there is none or it cannot be read.
export function keptVolume(raw) {
  let x;
  try { x = JSON.parse(raw); } catch { return null; }
  if (!x || typeof x !== 'object' || typeof x.v !== 'number' || !(x.v >= 0 && x.v <= 1) || typeof x.m !== 'boolean') return null;
  return { volume: x.v, muted: x.m || x.v === 0 };
}

// What is stored for a volume and Mute: { v, m }; volume 0 is muted.
export function volumeToKeep(volume, muted) {
  const v = Math.max(0, Math.min(1, Math.round((Number(volume) || 0) * 100) / 100));
  return { v, m: !!muted || v === 0 };
}

export function bindKeptVolume(doc, kept, toKeep) {
  const win = doc.defaultView;
  // The editor's canvas (its Preview too) is the frame named site-frame.
  if (!win || win.__keptVolume || (win.frameElement && win.frameElement.id === 'site-frame')) return;
  win.__keptVolume = true;
  const KEY = 'fluid-editor:media-volume';
  const read = () => { let raw = win.__mediaVolume; try { const s = win.localStorage.getItem(KEY); if (s !== null) raw = s; } catch { /* storage shut */ } return kept(raw); };
  const write = (x) => { win.__mediaVolume = JSON.stringify(x); try { win.localStorage.setItem(KEY, win.__mediaVolume); } catch { /* storage shut */ } };
  const playerOf = (el) => (el && el.closest ? el.closest('.native-video-player, .audio-player') : null);
  // A player's own sound: the first video or audio in it (not a muted copy drawn for its pictures).
  const ours = (m) => { const p = (m instanceof win.HTMLVideoElement || m instanceof win.HTMLAudioElement) && playerOf(m); return !!p && p.querySelector('video, audio') === m; };
  // The last volume above 0, for Unmute.
  const start = read();
  let last = start && start.volume > 0 ? start.volume : 1;
  // Each player's volume and Mute as last seen, so a change can be told from the kept setting being put on it.
  const seen = new WeakMap();
  const note = (m) => seen.set(m, { volume: m.volume, muted: m.muted });
  const apply = (m) => {
    const k = read();
    if (k) {
      if (m.volume !== k.volume) m.volume = k.volume;
      if (k.muted && !m.muted) m.muted = true;
    }
    note(m);
  };
  // A change is the visitor's when it follows a press, a key or a slider move in a player within a second.
  let armedAt = -Infinity;
  const arm = (e) => { if (playerOf(e.target)) armedAt = Date.now(); };
  for (const t of ['input', 'click', 'keydown']) doc.addEventListener(t, arm, true);
  // A video or Audio met later (a page drawn anew, the next one played) takes the setting kept by then.
  for (const t of ['loadstart', 'play']) doc.addEventListener(t, (e) => { if (ours(e.target)) apply(e.target); }, true);
  doc.addEventListener('volumechange', (e) => {
    const m = e.target;
    if (!ours(m)) return;
    const before = seen.get(m) || { volume: 1, muted: m.defaultMuted };
    note(m);
    if (before.volume === m.volume && before.muted === m.muted) return;
    if (Date.now() - armedAt > 1000) return;
    // Unmute alone (the volume not moved with it) takes the kept volume, at least 0.1.
    if (before.muted && !m.muted && before.volume === m.volume) {
      const to = Math.max(0.1, last);
      if (m.volume !== to) { m.volume = to; note(m); }
    }
    const x = toKeep(m.volume, m.muted);
    if (x.v > 0) last = x.v;
    write(x);
  }, true);
  for (const m of doc.querySelectorAll('.native-video-player video, .audio-player audio')) if (ours(m)) apply(m);
}

export const MEDIA_VOLUME_SCRIPT = `(${bindKeptVolume})(document, ${keptVolume}, ${volumeToKeep});`;
