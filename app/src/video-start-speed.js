// A Video block's Starting speed (ours, inferred: not read on the oracle). The Content tab has one row under Autoplay and
// Loop: 0.5x to 2x, the player's own Speed list. Stored on the block's video as startRate; Normal is not stored. Each
// change is one undo step (editor.js, setVideo, through bindTrimRows).
// The published page, its corner player and Export HTML start the video at that speed, with the Speed menu showing it
// picked; the visitor can still change it, and a speed the visitor picked on an earlier video wins over the block's.
// Autoplaying videos start at it too. The editor's canvas plays at it in Preview, without the visitor's kept speed.
// The page runs startRates as START_RATE_SCRIPT (from VIDEO_VIEW_SCRIPT), so it and startRate name nothing outside.

// The rate to start at: the visitor's own kept speed, else the block's, else 1. Only the player's speeds count.
export const startRate = (v, kept) => {
  const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], r = Number(v?.startRate);
  return RATES.includes(kept) ? kept : RATES.includes(r) ? r : 1;
};
// The <video>'s attribute the page script reads: ' data-start-rate="1.5"', or nothing at Normal.
export const speedAttr = (v) => { const r = startRate(v, null); return r === 1 ? '' : ` data-start-rate="${r}"`; };

const SPEEDS = [[0.5, '0.5x'], [0.75, '0.75x'], [1, 'Normal'], [1.25, '1.25x'], [1.5, '1.5x'], [1.75, '1.75x'], [2, '2x']];
export const speedRowHtml = (v) => { const cur = startRate(v, null); return `<div class="sp-row bp-vspeed"><span class="sp-label">Starting speed</span><select class="bp-vselect" aria-label="Starting speed" data-video-start-rate>${SPEEDS.map(([r, text]) => `<option value="${r}"${r === cur ? ' selected' : ''}>${text}</option>`).join('')}</select></div>`; };

// The panel's row. video() is the selected block's video, set(change, label) stores one change as one undo step.
export function bindSpeedRow(panel, video, set) {
  panel.addEventListener('change', (e) => {
    const box = e.target.closest?.('[data-video-start-rate]');
    if (!box) return;
    e.stopImmediatePropagation();
    const r = startRate({ startRate: Number(box.value) }, null);
    if (!video() || r === startRate(video(), null)) return;
    set((x) => { if (r === 1) delete x.startRate; else x.startRate = r; }, 'Video Starting speed');
  }, true);
}

// The player hook. own: the visitor's speed is kept in this browser and wins (the page, not the editor's canvas).
export function startRates(document, rateOf, own = true) {
  const win = document.defaultView, KEY = 'fluid-editor:video-rate';
  const done = new WeakSet(), ours = new WeakMap();
  const block = (v) => v?.tagName === 'VIDEO' && (v.matches('.native-video-player video') || v.dataset.startRate !== undefined);
  const kept = () => { if (!own) return null; let r = win.__videoRate; try { r = Number(win.localStorage.getItem(KEY)) || r; } catch { /* storage shut */ } return r || null; };
  const keep = (r) => { if (!own) return; win.__videoRate = r; try { win.localStorage.setItem(KEY, String(r)); } catch { /* storage shut */ } };
  const apply = (v) => {
    done.add(v);
    const r = rateOf({ startRate: v.dataset.startRate }, kept());
    ours.set(v, r);
    v.defaultPlaybackRate = r; v.playbackRate = r;
    const p = v.closest('.native-video-player'), rows = p ? [...p.querySelectorAll('[data-vp-rate]')] : [], row = rows.find((x) => Number(x.dataset.vpRate) === r);
    rows.forEach((x) => x.setAttribute('aria-checked', String(x === row)));
    const now = p?.querySelector('.vp-now'); if (now && row) now.textContent = row.textContent;
  };
  for (const v of document.querySelectorAll('video')) if (block(v)) apply(v);
  // A video drawn later (a Save in another tab, the editor's canvas) starts at its speed when played.
  document.addEventListener('play', (e) => { if (block(e.target) && !done.has(e.target)) apply(e.target); }, true);
  // A speed the visitor picks (Speed menu, < and >) is kept for the next video.
  document.addEventListener('ratechange', (e) => {
    const v = e.target;
    if (!block(v) || Math.abs(v.playbackRate - (ours.get(v) ?? 1)) < 1e-9) return;
    done.add(v); ours.set(v, v.playbackRate); keep(v.playbackRate);
  }, true);
}
export const START_RATE_SCRIPT = `(${startRates})(document, ${startRate});`;
