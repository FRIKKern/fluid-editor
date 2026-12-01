// A Video block's Starting speed (ours, inferred: not read on the oracle). The Content tab has a row under Autoplay
// and Loop with the player's own speeds, 0.5x to 2x; Normal is the default and is not stored. Stored on the block's
// video as { startRate: 1.5 }, one undo step a change (video-trim.js bindTrimRows calls bindSpeedRow).
// The published page, its corner player and Export HTML start the video at that speed, its Speed menu showing it
// picked; the visitor can still change it, and a speed the visitor picked on an earlier video (kept in this browser)
// wins over the block's. The editor's canvas plays it at that speed too (editor.js). The page runs bindStartRate as
// START_RATE_SCRIPT (through VIDEO_VIEW_SCRIPT), handed startRate, so it names nothing outside itself.
import { RATES } from './video-keys.js';

const label = (r) => (r === 1 ? 'Normal' : `${r}x`);
const own = (v) => { const r = Number(v?.startRate); return RATES.includes(r) ? r : 1; };

// The rate a video starts at: the visitor's own kept speed if it is a player speed, else the block's, else 1.
export function startRate(v, kept) {
  const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const k = Number(kept), r = Number(v?.startRate);
  return RATES.includes(k) ? k : RATES.includes(r) ? r : 1;
}
// The <video>'s attribute: ' data-start-rate="1.5"', or nothing at Normal.
export const speedAttr = (v) => { const r = own(v); return r === 1 ? '' : ` data-start-rate="${r}"`; };
export const speedRowHtml = (v) => `<div class="sp-row bp-vspeed"><span class="sp-label">Starting speed</span><select class="bp-vselect" aria-label="Starting speed" data-video-start-rate>${RATES.map((r) => `<option value="${r}"${r === own(v) ? ' selected' : ''}>${label(r)}</option>`).join('')}</select></div>`;

// The panel's row. video() is the selected block's video, set(change, label) stores one change as one undo step.
export function bindSpeedRow(panel, video, set) {
  panel.addEventListener('change', (e) => {
    const box = e.target.closest?.('[data-video-start-rate]');
    if (!box) return;
    e.stopImmediatePropagation();
    const v = video(), r = Number(box.value);
    if (!v?.src || !RATES.includes(r) || r === own(v)) return;
    set((x) => { if (r === 1) delete x.startRate; else x.startRate = r; }, 'Video Starting speed');
  }, true);
}

// Each video with a Starting speed starts at it (when found, and when it first plays, for one drawn later); its
// Speed menu shows the rate. With keep, a speed the visitor picks in a player is kept for the next video.
export function bindStartRate(document, startRate, keep = true) {
  const KEY = 'fe-video-rate', win = document.defaultView;
  const done = new WeakSet(), ours = new WeakMap();
  const kept = () => { if (!keep) return null; try { return Number(win.localStorage.getItem(KEY)) || null; } catch { return null; } };
  const show = (v, r) => {
    const p = v.closest('.native-video-player');
    if (!p) return;
    const rows = [...p.querySelectorAll('[data-vp-rate]')], row = rows.find((x) => Number(x.dataset.vpRate) === r);
    rows.forEach((x) => x.setAttribute('aria-checked', String(x === row)));
    const now = p.querySelector('.vp-now');
    if (now && row) now.textContent = row.textContent;
  };
  const start = (v) => {
    if (v?.tagName !== 'VIDEO' || done.has(v) || !v.hasAttribute('data-start-rate')) return;
    done.add(v);
    const r = startRate({ startRate: Number(v.dataset.startRate) }, kept());
    ours.set(v, r);
    v.defaultPlaybackRate = r;
    v.playbackRate = r;
    show(v, r);
  };
  for (const v of document.querySelectorAll('video[data-start-rate]')) start(v);
  document.addEventListener('play', (e) => start(e.target), true);
  if (!keep) return;
  document.addEventListener('ratechange', (e) => {
    const v = e.target;
    if (v?.tagName !== 'VIDEO' || !v.closest('.native-video-player') || ours.get(v) === v.playbackRate) return;
    ours.delete(v);
    try { win.localStorage.setItem(KEY, String(v.playbackRate)); } catch { /* storage shut */ }
  }, true);
}
export const START_RATE_SCRIPT = `(${bindStartRate})(document, ${startRate}, true);`;
