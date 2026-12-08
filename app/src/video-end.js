// A Video block's End Screen (ours, as video hosts' end screens; not read on the oracle). The Content tab's row under
// Start at and End at: None, Replay, or Replay and button, with Button Text and its link. Stored on the block's video as
// endScreen ('replay' or 'button'), endLabel and endHref; None stores nothing. Each change is one undo step (set(change),
// video-trim.js bindTrimRows). When an uploaded video without Loop reaches its end, or its End at, the published page
// lays a dark layer over the last frame with Replay, focused, and the button, a plain link as a Button block's: a page,
// a #section or an address; one safeUrl refuses is no button. Playing again, seeking back or Replay takes it away; the
// corner player (video-mini.js) shows Replay alone. The page runs bindEndScreens from VIDEO_TRIM_SCRIPT, so it names
// nothing outside itself.
import { safeUrl } from './markdown.js';
import { linkValue } from './link-kinds.js';
import { videoTrimBounds } from './video-trim-bounds.js';

export const END_KINDS = [['none', 'None'], ['replay', 'Replay'], ['button', 'Replay and button']];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// What the end screen shows, or null for none. A button without a safe link, or without words, is Replay alone.
export function endOf(v) {
  if (!v || v.loop === true || !['replay', 'button'].includes(v.endScreen)) return null;
  const href = String(v.endHref ?? '').trim(), label = String(v.endLabel ?? '').trim();
  if (v.endScreen === 'button' && href && label && safeUrl(href)) return { kind: 'button', label, href };
  return { kind: 'replay' };
}
// The <video>'s attributes the end screen script reads.
export const endAttrs = (v) => {
  const e = endOf(v);
  if (!e) return '';
  return ` data-end-screen="${e.kind}"${e.kind === 'button' ? ` data-end-label="${esc(e.label)}" data-end-href="${esc(e.href)}"` : ''}`;
};

export const endRowsHtml = (v) => {
  const kind = ['replay', 'button'].includes(v.endScreen) ? v.endScreen : 'none';
  const box = (k, label, value, ph) => `<div class="sp-row bp-vend"><span class="sp-label">${label}</span><input class="bp-vend-text" type="text" aria-label="${label}" placeholder="${ph}" data-video-end="${k}" value="${esc(value ?? '')}"></div>`;
  return `<div class="sp-row bp-vend"><span class="sp-label">End Screen</span><select class="bp-vselect" aria-label="End Screen" data-video-end="screen">${END_KINDS.map(([val, text]) => `<option value="${val}"${val === kind ? ' selected' : ''}>${text}</option>`).join('')}</select></div>`
    + (kind === 'button' ? box('label', 'Button Text', v.endLabel, 'Next') + box('href', 'Button Link', v.endHref, '/page, #section or address') : '')
    + (kind !== 'none' && v.loop !== false ? '<p class="bp-help">The end screen shows when Loop is off.</p>' : '');
};

// The panel's rows: one change, one undo step. A link the link editor would refuse leaves the old one in the box.
export function bindEndRows(panel, video, set) {
  panel.addEventListener('change', (e) => {
    const box = e.target.closest?.('[data-video-end]');
    if (!box) return;
    e.stopImmediatePropagation();
    const v = video();
    if (!v?.src) return;
    const k = box.dataset.videoEnd;
    if (k === 'screen') {
      const val = box.value;
      if ((v.endScreen ?? 'none') === val) return;
      set((x) => { if (val === 'none') delete x.endScreen; else x.endScreen = val; }, 'Video End Screen');
    } else if (k === 'label') {
      const t = box.value.trim();
      if (t === (v.endLabel ?? '')) return;
      set((x) => { if (t) x.endLabel = t; else delete x.endLabel; }, 'Video end button text');
    } else if (k === 'href') {
      const raw = box.value.trim(), t = raw ? linkValue(raw) : '';
      if (raw && !t) { box.value = v.endHref ?? ''; return; }
      if (t === (v.endHref ?? '')) return;
      set((x) => { if (t) x.endHref = t; else delete x.endHref; }, 'Video end button link');
    }
  }, true);
}

// The player hook. A video's end: 'ended', or a pause at its End at (video-trim.js pauses it there).
export function bindEndScreens(document, bounds = videoTrimBounds) {
  const css = document.createElement('style');
  css.textContent = `.fe-vend{position:absolute;inset:0;z-index:5;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;background:rgba(0,0,0,.6)}
.fe-vend button,.fe-vend a{font:600 15px/1.2 system-ui,sans-serif;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.7);border-radius:4px;padding:10px 18px;cursor:pointer;text-decoration:none}
.fe-video-dock-slot{position:relative}.fe-vend a{background:#fff;color:#000}.fe-vend button:focus-visible,.fe-vend a:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (prefers-reduced-motion:no-preference){.fe-vend{animation:fe-vend-in .35s ease-out}}@keyframes fe-vend-in{from{opacity:0}}`;
  document.head.append(css);
  const layer = new WeakMap();
  const ours = (v) => v?.tagName === 'VIDEO' && !!v.dataset?.endScreen && !v.loop;
  const atEnd = (v) => {
    const end = Number(v.dataset.trimEnd), [from] = bounds(v);
    return v.ended || (end > from && end <= v.duration && v.currentTime >= end - 0.1);
  };
  const hide = (v) => { layer.get(v)?.remove(); layer.delete(v); };
  const show = (v) => {
    if (layer.get(v)?.isConnected || !v.parentNode) return;
    const box = document.createElement('div');
    box.className = 'fe-vend';
    const replay = document.createElement('button');
    replay.type = 'button'; replay.textContent = 'Replay';
    replay.addEventListener('click', (e) => { e.stopPropagation(); hide(v); v.currentTime = bounds(v)[0]; v.play()?.catch?.(() => {}); });
    box.append(replay);
    // The corner player has room for Replay alone.
    const docked = !v.parentNode.closest?.('.native-video-player');
    if (v.dataset.endScreen === 'button' && v.dataset.endHref && !docked) {
      const a = document.createElement('a');
      a.href = v.dataset.endHref; a.textContent = v.dataset.endLabel || 'Next';
      box.append(a);
    }
    v.parentNode.append(box);
    layer.set(v, box);
    replay.focus({ preventScroll: true });
  };
  document.addEventListener('ended', (e) => { if (ours(e.target)) show(e.target); }, true);
  document.addEventListener('pause', (e) => { const v = e.target; if (ours(v) && atEnd(v)) show(v); }, true);
  document.addEventListener('play', (e) => { if (e.target?.tagName === 'VIDEO') hide(e.target); }, true);
  document.addEventListener('seeking', (e) => { const v = e.target; if (v?.tagName === 'VIDEO' && !atEnd(v)) hide(v); }, true);
}
export const VIDEO_END_SCRIPT = `(${bindEndScreens})(document, ${videoTrimBounds});`;
