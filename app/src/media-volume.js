// A published video's or Audio block's volume and Mute are kept in this browser (localStorage, one setting for the
// whole site): the next video or Audio played, a later page and a later visit start at that volume, muted if the
// visitor muted. A video the owner set muted (an autoplay plays muted, as browsers require) takes the kept volume but
// stays muted until the visitor unmutes it. Volume 0 counts as muted, and unmuting at 0 brings back the last volume
// above 0 (at least 0.1). Storage shut keeps it for the page only. Preview and the canvas keep their own volume. Ours,
// inferred: not read on the oracle. VIDEO_SEEK_SCRIPT and AUDIO_SCRIPT run bindKeptVolume, so it names nothing outside
// itself but the two it is handed; it binds once per page.

// The kept setting as stored ('{"v":0.4,"m":false}'): { volume, muted }, or null for anything else.
export function keptVolume(raw) {
  let x;
  try { x = JSON.parse(raw); } catch { return null; }
  if (!x || typeof x !== 'object' || typeof x.v !== 'number' || !(x.v >= 0 && x.v <= 1)) return null;
  return { volume: x.v, muted: x.m === true };
}

// What to keep for a volume and a mute: { v, m }; 0 counts as muted.
export function volumeToKeep(volume, muted) {
  const v = Math.max(0, Math.min(1, Math.round((Number(volume) || 0) * 100) / 100));
  return { v, m: !!muted || v === 0 };
}

// read and toKeep: keptVolume and volumeToKeep, handed in, as the script's text runs alone.
export function bindKeptVolume(doc, read, toKeep) {
  const win = doc.defaultView;
  if (!win || win.__keptVolume) return;
  win.__keptVolume = true;
  const KEY = 'fluid-editor:media-volume';
  // Preview runs the page's scripts in the canvas: there the volume stays the canvas's own.
  const off = () => doc.body?.classList.contains('is-preview');
  const ours = (m) => m?.matches?.('.native-video-player > video, .audio-player > audio');
  const load = () => { let raw = win.__keptVolumeRaw; try { raw = win.localStorage.getItem(KEY) ?? raw; } catch { /* storage shut */ } return read(raw); };
  const save = (k) => { const raw = JSON.stringify(k); win.__keptVolumeRaw = raw; try { win.localStorage.setItem(KEY, raw); } catch { /* storage shut */ } };
  const at = load();
  let last = at && at.volume > 0 ? at.volume : 1;
  // set: the state this script gave a player, so its own volumechange is not taken for the visitor's. was: muted or not, last seen.
  const set = new WeakMap(), was = new WeakMap();
  const state = (m) => `${m.volume}|${m.muted}`;
  const apply = (m) => {
    const k = load();
    if (!k || off()) return;
    if (k.volume > 0 && m.volume !== k.volume) m.volume = k.volume;
    // The owner's Mute (autoplay plays muted) holds until the visitor unmutes.
    if (!m.hasAttribute('muted') && m.muted !== k.muted) m.muted = k.muted;
    set.set(m, state(m));
    was.set(m, m.muted);
  };
  doc.addEventListener('volumechange', (e) => {
    const m = e.target;
    if (!ours(m) || off()) return;
    if (set.get(m) === state(m)) return;
    set.delete(m);
    const before = was.get(m);
    was.set(m, m.muted);
    if (!m.muted && m.volume === 0) {
      // Unmuted at 0: Unmute brings the last volume back; a step down to 0 mutes.
      if (before) m.volume = Math.max(0.1, last); else m.muted = true;
      return;
    }
    if (!m.muted && m.volume > 0) last = m.volume;
    const k = toKeep(m.volume, m.muted);
    if (k.m && !(k.v > 0)) k.v = Math.round(last * 100) / 100;
    save(k);
  }, true);
  // A player new to the page (page.html draws anew) and each one played start at the kept setting.
  for (const t of ['loadstart', 'play']) doc.addEventListener(t, (e) => { if (ours(e.target)) apply(e.target); }, true);
  if (!off()) for (const m of doc.querySelectorAll('.native-video-player > video, .audio-player > audio')) apply(m);
}
export const KEPT_VOLUME_SCRIPT = `(${bindKeptVolume})(document, ${keptVolume}, ${volumeToKeep});`;
