// A Video block's Starting speed (ours, inferred: not read on the oracle): the Content panel's row under Autoplay and
// Loop picks one of the player's own speeds, and the video starts at it on the published page, in its corner player,
// in Export HTML and in Preview, autoplaying or not. The player's Speed menu shows it picked and the visitor can still
// change it. A speed the visitor picked on a published video is kept in this browser and wins over the block's.
// Normal is not written into the page. The page and Export HTML run START_RATE_SCRIPT from VIDEO_VIEW_SCRIPT, Preview
// from PREVIEW_SCRIPTS, so bindStartRates names nothing outside itself but what it is handed.
import { RATES } from './video-keys.js';

const LABEL = (r) => (r === 1 ? 'Normal' : `${r}x`);

// The panel's row, after the Autoplay, Loop and Mute toggles.
export const speedRowHtml = (v = {}) => {
  const cur = RATES.includes(Number(v.startRate)) ? Number(v.startRate) : 1;
  return `<div class="sp-row bp-vspeed"><span class="sp-label">Starting speed</span><select class="bp-vselect" aria-label="Starting speed" data-video="startRate">${RATES.map((r) => `<option value="${r}"${r === cur ? ' selected' : ''}>${LABEL(r)}</option>`).join('')}</select></div>`;
};

// The speed a video starts at: the visitor's kept speed, else the block's, else Normal. Its text runs alone in the page.
export function startRate(v, kept) {
  const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const own = Number(v && v.startRate);
  if (RATES.includes(kept)) return kept;
  return RATES.includes(own) ? own : 1;
}

// The <video>'s attribute: ' data-start-rate="1.5"', or '' for Normal and anything not a player speed.
export const speedAttr = (v) => { const r = Number(v && v.startRate); return RATES.includes(r) && r !== 1 ? ` data-start-rate="${r}"` : ''; };

export function bindStartRates(document, rateOf) {
  const win = document.defaultView;
  if (!win || win.__feStartRates) return;
  win.__feStartRates = true;
  // The editor's canvas (its Preview too) is the frame named site-frame: it neither reads nor keeps a visitor's speed.
  const canvas = !!(win.frameElement && win.frameElement.id === 'site-frame');
  const KEY = 'fluid-editor:video-rate';
  const kept = () => { if (canvas) return null; let r = win.__feVideoRate; try { r = Number(win.localStorage.getItem(KEY)) || r; } catch { /* storage shut */ } return r || null; };
  const keep = (r) => { if (canvas) return; win.__feVideoRate = r; try { win.localStorage.setItem(KEY, String(r)); } catch { /* storage shut */ } };
  // The speed put on each video, so the visitor's own change can be told from it.
  const set = new WeakMap();
  const start = (v) => {
    if (set.has(v)) return;
    const r = rateOf({ startRate: Number(v.dataset.startRate) }, kept());
    set.set(v, r);
    v.defaultPlaybackRate = r; v.playbackRate = r;
    const p = v.closest('.native-video-player'), rows = p ? [...p.querySelectorAll('[data-vp-rate]')] : [], row = rows.find((x) => Number(x.dataset.vpRate) === r);
    if (!row) return;
    rows.forEach((x) => x.setAttribute('aria-checked', String(x === row)));
    const now = p.querySelector('.vp-now'); if (now) now.textContent = row.textContent;
  };
  const scan = () => { for (const v of document.querySelectorAll('video[data-start-rate]')) start(v); };
  scan();
  // A video drawn after this ran starts at its speed when played.
  document.addEventListener('play', (e) => { if (e.target.matches && e.target.matches('video[data-start-rate]')) start(e.target); }, true);
  // A speed picked in a Video block's player (its Speed menu or its < and > keys) is the visitor's own.
  document.addEventListener('ratechange', (e) => {
    const v = e.target;
    if (!v.closest || !v.closest('.native-video-player') || v.playbackRate === set.get(v)) return;
    set.set(v, v.playbackRate);
    if (rateOf({}, v.playbackRate) === v.playbackRate) keep(v.playbackRate);
  }, true);
  new win.MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
}

export const START_RATE_SCRIPT = `(${bindStartRates})(document, ${startRate});`;
