// A Video block's End Screen (ours, as video hosts' end screens; not read on the oracle). The Content tab's End Screen row,
// under Start at and End at: None, Replay, or Replay and button, with Button Text and its link. Stored on the block's
// video as endScreen ('replay' or 'button'), endLabel and endHref; each change is one undo step (video-trim.js
// bindTrimRows). When an uploaded video without Loop reaches its end, or its End at, the published player fades in a
// dark layer over the last frame with Replay, focused, and the button, an <a> drawn with the player (render.js) so the
// page's and the export's own link rewriting reach it, as a Button block's. Playing again, seeking back or Replay hides
// it; in the corner player (video-mini.js) only Replay shows. Less motion: no fade. The page, Preview and the exports
// run bindEndScreens as part of VIDEO_TRIM_SCRIPT, so it names nothing outside itself.
import { safeUrl } from './markdown.js';
import { linkValue } from './link-kinds.js';

export const END_KINDS = [['none', 'None'], ['replay', 'Replay'], ['button', 'Replay and button']];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// A link the link editor would refuse (javascript:, data:, a Copy text link) is none.
const hrefOf = (u) => { const t = String(u ?? '').trim(); return t && safeUrl(t) && !/^copy:/i.test(t) ? t : ''; };

// What the end shows: null for none or a looping video; a button only with a safe link, else Replay alone.
export function endOf(v) {
  const kind = v?.endScreen;
  if (v?.loop === true || (kind !== 'replay' && kind !== 'button')) return null;
  const href = kind === 'button' ? hrefOf(v.endHref) : '';
  return href ? { kind: 'button', label: String(v.endLabel || '').trim() || 'Next', href } : { kind: 'replay' };
}
// The <video>'s attributes (appended by video-trim.js trimAttrs).
export const endAttrs = (v) => {
  const e = endOf(v);
  return !e ? '' : ` data-end-screen="${e.kind}"${e.href ? ` data-end-label="${esc(e.label)}" data-end-href="${esc(e.href)}"` : ''}`;
};
// The layer, hidden until the end; drawn after the <video> in the player.
export const endLayerHtml = (v) => {
  const e = endOf(v);
  return !e ? '' : `<div class="fe-vend" hidden><button type="button" class="fe-vend-replay" data-vend="replay">Replay</button>${e.href ? `<a class="fe-vend-next" href="${esc(e.href)}">${esc(e.label)}</a>` : ''}</div>`;
};

// The panel's rows: End Screen, and with a button its text and link.
export const endRowsHtml = (v) => {
  const kind = v.endScreen === 'replay' || v.endScreen === 'button' ? v.endScreen : 'none';
  const text = (k, label, val, ph) => `<div class="sp-row bp-vend"><span class="sp-label">${label}</span><input class="bp-vend-text" type="text" aria-label="${label}" placeholder="${ph}" data-video-end="${k}" value="${esc(val)}"></div>`;
  return `<div class="sp-row"><span class="sp-label">End Screen</span><select class="bp-vselect" aria-label="End Screen" data-video-end="endScreen">${END_KINDS.map(([val, t]) => `<option value="${val}"${val === kind ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`
    + (kind !== 'none' && v.loop !== false ? '<p class="bp-help">The end screen shows when Loop is off.</p>' : '')
    + (kind === 'button' ? text('endLabel', 'Button Text', v.endLabel || '', 'Next') + text('endHref', 'Button Link', v.endHref || '', '/page, #section or https://…') : '');
};
// A typed change to one of the rows, for set(change, label): null when nothing changes or the link editor would refuse
// the link (linkValue: a typed domain gets https://, javascript: and the like are none).
export function endChange(v, k, raw) {
  const t = String(raw ?? '').trim();
  const put = k === 'endScreen' ? (t === 'replay' || t === 'button' ? t : '') : k === 'endHref' && t ? hrefOf(linkValue(t)) : t;
  if ((k === 'endHref' && t && !put) || (v[k] || '') === put) return null;
  return { put: (x) => { if (put) x[k] = put; else delete x[k]; }, label: k === 'endScreen' ? 'Video End Screen' : k === 'endLabel' ? 'Video end Button Text' : 'Video end Button Link' };
}

// The player hook.
export function bindEndScreens(document) {
  const css = document.createElement('style');
  css.textContent = `.fe-vend{position:absolute;inset:0;z-index:3;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;background:rgba(0,0,0,.6);opacity:1;transition:opacity .3s ease}
.fe-vend[hidden]{display:none}.fe-vend.is-in{opacity:0}.fe-video-dock-slot{position:relative}
.fe-vend button,.fe-vend a{font:600 15px/1.2 system-ui,sans-serif;color:#fff;background:transparent;border:2px solid #fff;border-radius:4px;padding:10px 18px;cursor:pointer;text-decoration:none}
.fe-vend a{background:#fff;color:#000}.fe-vend :focus-visible{outline:2px solid #fff;outline-offset:3px}
@media (prefers-reduced-motion:reduce){.fe-vend{transition:none}}`;
  document.head.append(css);
  const ours = (v) => v?.matches?.('video[data-end-screen]') && !v.loop;
  const startOf = (v) => Number(v.dataset.trimStart) || 0;
  const atEnd = (v) => { const b = Number(v.dataset.trimEnd); return v.ended || (b > startOf(v) && v.currentTime >= b - 0.05); };
  // The layer for where the video is now: its block's player, or the corner player with Replay alone.
  const layerOf = (v, make) => {
    const slot = v.parentElement;
    if (!slot) return null;
    let l = [...slot.children].find((c) => c.classList.contains('fe-vend'));
    if (!l && make && slot.closest('.fe-video-dock')) {
      slot.insertAdjacentHTML('beforeend', '<div class="fe-vend" hidden><button type="button" class="fe-vend-replay" data-vend="replay">Replay</button></div>');
      l = slot.lastElementChild;
    }
    return l;
  };
  const hideAll = (v) => { for (const l of document.querySelectorAll('.fe-vend:not([hidden])')) if (l.parentElement === v.parentElement || l.closest('.fe-video-dock')) l.hidden = true; };
  const show = (v) => {
    const l = layerOf(v, true);
    if (!l || !l.hidden) return;
    const still = document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    l.hidden = false;
    if (!still) { l.classList.add('is-in'); void l.offsetWidth; l.classList.remove('is-in'); }
    l.querySelector('[data-vend="replay"]')?.focus({ preventScroll: true });
  };
  document.addEventListener('ended', (e) => { if (ours(e.target)) show(e.target); }, true);
  // End at: the trim hook pauses the video there.
  document.addEventListener('pause', (e) => { const v = e.target; if (ours(v) && atEnd(v)) show(v); }, true);
  document.addEventListener('play', (e) => { if (ours(e.target)) hideAll(e.target); }, true);
  document.addEventListener('seeked', (e) => { const v = e.target; if (ours(v) && !atEnd(v)) hideAll(v); }, true);
  // A press on the layer is its own: the player under it does not play or pause; the button's link follows.
  document.addEventListener('click', (e) => {
    const l = e.target.closest?.('.fe-vend');
    if (!l) return;
    e.stopPropagation();
    const v = e.target.closest('[data-vend="replay"]') && [...l.parentElement.children].find((c) => c.tagName === 'VIDEO');
    if (!v) return;
    e.preventDefault();
    hideAll(v);
    v.currentTime = startOf(v);
    v.play()?.catch?.(() => {});
  }, true);
}
export const VIDEO_END_SCRIPT = `(${bindEndScreens})(document);`;
