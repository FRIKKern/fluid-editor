// The Image Effect panel (parity/findings/IMAGEEFFECT.json): six tiles, then one effect's settings.
import { EFFECTS, EFFECT_ORDER, effectData, effectDefaults, effectRun, isEffectDefault } from './image-effects.js';

const pi = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const BACK = `<button type="button" class="bp-back bp-fx-back" data-fx-nav="back">${pi('<path d="M15 6l-6 6 6 6"/>')}Back</button>`;
const SHUFFLE = pi('<path d="M3 7h3c5 0 7 10 12 10h3M3 17h3c1.8 0 3.2-1.3 4.5-3M13.5 10c1.3-1.7 2.7-3 4.5-3h3M18 4l3 3-3 3M18 14l3 3-3 3"/>');
const SLIDERS = pi('<path d="M4 7h10M18 7h2M4 12h2M10 12h10M4 17h10M18 17h2"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="17" r="2"/>');
// Copy effect and Paste effect: one clip for this tab, an effect's kind with all its values. Ours, not read on the oracle.
let effectClip = null;
export const copyEffect = (e) => { if (e) effectClip = JSON.parse(JSON.stringify(e)); };
export const pastedEffect = () => (effectClip ? JSON.parse(JSON.stringify(effectClip)) : null);
export const effectClipMenuHtml = (has) => `<button type="button" role="menuitem" data-fx-clip="copy"${has ? '' : ' disabled'}>Copy effect</button>`
  + `<button type="button" role="menuitem" data-fx-clip="paste"${effectClip ? '' : ' disabled'}>Paste effect</button>`;
const DOTS = '<svg width="20" height="4" viewBox="0 0 20 4" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.5"/><circle cx="10" cy="2" r="1.5"/><circle cx="18" cy="2" r="1.5"/></svg>';

// Without WebGL no still can be drawn: each tile names its effect, and a warning at the top says why.
// Ours, not read on the oracle.
const NO_GL = 'This browser can\'t show image effects; they will show where WebGL works';
const FX_MORE = `<button type="button" class="bp-fx-more" aria-label="Effect actions" aria-haspopup="menu" data-fx-more>${DOTS}</button>`;
function webglWorks() {
  if (typeof document === 'undefined') return true;
  const gl = document.createElement('canvas').getContext('webgl');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
}

function tileHtml(kind, cur, gl) {
  const name = EFFECTS[kind].name;
  const still = gl ? `<canvas width="125" height="108" data-fx-still="${kind}"></canvas>` : `<span class="bp-fx-name">${name}</span>`;
  if (kind !== cur) return `<button type="button" class="bp-fx-tile" aria-label="${name}" aria-pressed="false" data-fx-tile="${kind}">${still}</button>`;
  return `<div class="bp-fx-tile is-on" role="group" aria-label="${name}"><span class="bp-fx-crop">${still}</span><button type="button" class="bp-fx-act" aria-label="Shuffle Settings" data-fx-shuffle>${SHUFFLE}</button><button type="button" class="bp-fx-act" aria-label="Edit Settings" data-fx-nav="settings">${SLIDERS}</button></div>`;
}

function listHtml(cur) {
  const gl = webglWorks();
  return `<div class="bp-ishape-head">${BACK}<span>Image Effect</span>${FX_MORE}</div><div class="bp-fx-body">`
    + (gl ? '' : `<p class="bp-fx-warn" role="status">${NO_GL}</p>`)
    + '<div class="bp-fx-grid">'
    + `<button type="button" class="bp-fx-tile bp-fx-none${cur ? '' : ' is-on'}" aria-label="None" aria-pressed="${!cur}" data-fx-tile="none">NONE</button>`
    + EFFECT_ORDER.map((k) => tileHtml(k, cur, gl)).join('')
    + '</div>' + (gl ? '<p class="bp-fx-note">Image effects will only appear in browsers that support WebGL.</p>' : '') + '</div>';
}

function rangeHtml([, label, key, min, max], v) {
  // The line fills from zero, or from the start when zero is out of range (Taper's fills from the middle).
  const at = (x) => ((x - min) / (max - min)) * 100, zero = at(Math.max(min, Math.min(max, 0))), p = at(v);
  return `<div class="bp-fx-range"><div class="bp-fx-head"><span>${label}</span><input type="text" aria-label="${label}" data-fx-field="${key}" data-min="${min}" data-max="${max}" value="${v}"></div>`
    + `<input type="range" aria-label="${label}" data-fx-range="${key}" min="${min}" max="${max}" step="1" value="${v}" style="--from:${Math.min(zero, p)}%;--to:${Math.max(zero, p)}%"></div>`;
}

function rowHtml(row, e) {
  const [type, label, key] = row;
  if (type === 'range') return row[5] && !row[5](e) ? '' : rangeHtml(row, e[key]);
  if (type === 'switch') return `<label class="bp-fx-switch"><span>${label}</span><span class="sp-switch"><input type="checkbox" aria-label="${label}" data-fx-switch="${key}"${e[key] ? ' checked' : ''}><span aria-hidden="true"></span></span></label>`;
  if (type === 'select') return `<button type="button" class="bp-fx-sel" aria-haspopup="listbox" aria-label="${label}" data-fx-sel="${key}"><span>${label}</span><span class="bp-fx-sel-v">${e[key]}${pi('<path d="M8 10l4-4 4 4M8 14l4 4 4-4"/>')}</span></button>`;
  const [, , , options, custom] = row, last = options.length - 1;
  const hasCustom = custom.length > 0;
  const buttons = options.map((o, i) => {
    const on = e[key] === o, more = hasCustom && i === last;
    return `<button type="button" role="radio" class="bp-fx-opt${on ? ' is-on' : ''}" aria-checked="${on}" aria-label="${o}" data-fx-seg="${key}" data-fx-val="${o}">${more ? DOTS : o}</button>`;
  }).join('');
  const rows = hasCustom && e[key] === options[last] ? custom.map((r) => rowHtml(r, e)).join('') : '';
  return `<div class="bp-fx-seglabel">${label}</div><div class="bp-fx-seg" role="radiogroup" aria-label="${label}" style="grid-template-columns:repeat(${options.length},1fr)">${buttons}</div>${rows}`;
}

function settingsHtml(e, open) {
  const def = EFFECTS[e.kind];
  const body = def.groups
    ? def.groups.map(([name, rows]) => {
      const on = open.includes(name);
      return `<button type="button" class="bp-fx-group" aria-expanded="${on}" data-fx-group="${name}">${pi(on ? '<path d="M6 9l6 6 6-6"/>' : '<path d="M9 6l6 6-6 6"/>')}<span>${name}</span></button>`
        + (on ? `<div class="bp-fx-rows">${rows.map((r) => rowHtml(r, e)).join('')}</div>` : '');
    }).join('')
    : `<div class="bp-fx-rows">${def.rows.map((r) => rowHtml(r, e)).join('')}</div>`;
  return `<div class="bp-ishape-head">${BACK}${FX_MORE}</div><div class="bp-fx-body">${body}<button type="button" class="bp-fx-shuffle" data-fx-shuffle>Shuffle Settings</button>`
    // Ours, not read on the oracle: back to the effect's defaults, greyed while it holds them.
    + `<button type="button" class="bp-fx-reset" data-fx-reset${isEffectDefault(e) ? ' disabled' : ''}>Reset Settings</button></div>`;
}

export const effectPanelHtml = ({ fxView, effect, fxOpen }) => (fxView === 'settings' && effect ? settingsHtml(effect, fxOpen) : listHtml(effect?.kind));

// A tile plays its effect live while pointed at or focused: the block's picture, the effect's defaults, and the pointer
// over the tile for its Mouse or Scroll motion. One WebGL canvas moves between tiles and lies over the still; nothing is
// stored. Without WebGL there are no stills, and reduced motion keeps them. Ours, not read on the oracle.
const fx = { canvas: null, run: null, want: null, src: null, ready: false, tile: null, kind: null, e: null, raf: 0, ptr: [0.5, 0.5], at: null, t0: 0 };
const bound = new WeakSet();
const tileOf = (el) => el?.closest?.('.bp-fx-tile') || null;
const stillOf = (el) => el?.querySelector('canvas[data-fx-still]') || null;
const pointedAt = (tile) => { const r = tile.getBoundingClientRect(), [x, y] = fx.at || [-1, -1]; return x >= r.left && x < r.right && y >= r.top && y < r.bottom; };
const held = (tile) => tile.isConnected && (tile.contains(document.activeElement) || pointedAt(tile));

function stopLive() {
  cancelAnimationFrame(fx.raf);
  fx.raf = 0; fx.tile = null; fx.kind = null;
  fx.canvas?.remove();
}

function frame() {
  fx.raf = 0;
  if (!fx.tile || !held(fx.tile)) { stopLive(); return; }
  if (fx.ready) fx.run.draw(fx.e, fx.canvas.width, fx.canvas.height, { time: (performance.now() - fx.t0) / 1000, scroll: fx.ptr[1], ptr: fx.ptr });
  fx.raf = requestAnimationFrame(frame);
}

function startLive(tile) {
  if (tile === fx.tile) return;
  stopLive();
  const still = stillOf(tile);
  if (!still || !fx.want || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!fx.canvas) { fx.canvas = document.createElement('canvas'); fx.run = effectRun(fx.canvas); fx.src = null; }
  if (!fx.run) return;
  if (fx.src !== fx.want) {
    const src = fx.want, img = new Image();
    fx.src = src; fx.ready = false;
    img.onload = () => { if (fx.src === src && fx.run) fx.ready = fx.run.image(img); };
    img.src = src;
  }
  const c = fx.canvas;
  if (c.width !== still.width || c.height !== still.height) { c.width = still.width; c.height = still.height; }
  c.style.cssText = `margin-top:-${still.height}px;pointer-events:none`;
  c.dataset.fxLive = still.dataset.fxStill;
  still.after(c);
  Object.assign(fx, { tile, kind: still.dataset.fxStill, e: JSON.parse(effectData(effectDefaults(still.dataset.fxStill))), ptr: [0.5, 0.5], t0: performance.now() });
  fx.raf = requestAnimationFrame(frame);
}

// Called after each panel render with the block's picture, or nothing when the list is not shown.
export function liveEffectTiles(root, src) {
  if (!bound.has(root)) {
    bound.add(root);
    root.addEventListener('pointerover', (ev) => { fx.at = [ev.clientX, ev.clientY]; const t = tileOf(ev.target); if (t) startLive(t); });
    root.addEventListener('pointermove', (ev) => {
      fx.at = [ev.clientX, ev.clientY];
      if (!fx.tile?.contains(ev.target)) return;
      const r = fx.tile.getBoundingClientRect();
      fx.ptr = [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height];
    });
    root.addEventListener('pointerout', (ev) => { if (!tileOf(ev.relatedTarget)) fx.at = null; });
    root.addEventListener('focusin', (ev) => { const t = tileOf(ev.target); if (t) startLive(t); });
  }
  fx.want = src || null;
  if (!stillOf(root)) { stopLive(); fx.run?.destroy(); Object.assign(fx, { canvas: null, run: null, src: null, ready: false }); return; }
  // A render replaced the tiles: carry on in the same effect's new tile while it is still pointed at or focused.
  if (fx.tile && !fx.tile.isConnected) {
    const kind = fx.kind, t = tileOf(root.querySelector(`canvas[data-fx-still="${kind}"]`));
    stopLive();
    if (t && held(t)) startLive(t);
  }
}
