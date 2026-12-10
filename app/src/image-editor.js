// The full-screen image editor behind Edit > Edit image (T4, parity/findings/IMAGEEDITOR.json): Adjust,
// Crop and Filter over one picture, and Markup (ours, image-markup.js), with its own undo. Save writes one
// new picture to the block; Cancel asks first if anything changed. Its numbers live in image-edit.js and image-filters.js.
import { ADJUST, RATIOS, SWAP_RATIO, applyColor, autoAdjust, boxForSize, coverScale, dragBox, filterPixel, ratioBox, savedSize, startState, turnBox, turned } from './image-edit.js';
import { FILTER_ORDER, MORE_ORDER } from './image-filters.js';
import { drawHistogram, histogramHtml } from './image-histogram.js';
import { keep as keepEdits, recalled } from './image-recall.js';
import { applyPreset, openPresets } from './image-presets.js';
import { encode, keepPick, outSize, savedPick, sizeListHtml, weightText } from './image-save-size.js';
import { fileEnding, formatListHtml, formatNote, hasQuality, keepFormat, keptFormat, webpWorks } from './image-format.js';
import { MARKUP_ICON, TOOLS, constrain, drawMarks, inksOf, markupPanelHtml, shapeOf, textSize } from './image-markup.js';
import { pickScreenColor } from './site-palette.js';
import { SOCIAL_SIZES, socialBox, socialNote, socialOut, turnedFocal } from './crop-social.js';

const svg = (d, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// Markup (ours) comes first, so the oracle's three tabs keep their places at the bar's right end.
const TABS = [
  ['markup', 'Markup', MARKUP_ICON],
  ['adjust', 'Adjust', '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>'],
  ['crop', 'Crop', '<path d="M7 3v14h14M3 7h14v14"/>'],
  ['filter', 'Filter', '<circle cx="10" cy="10" r="6.5"/><circle cx="14" cy="14" r="6.5"/>'],
];
const ICON = {
  Brightness: '<circle cx="12" cy="12" r="5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  Contrast: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  Saturation: '<defs><linearGradient id="ie-g"><stop stop-color="#fff"/><stop offset="1" stop-color="#222"/></linearGradient></defs><circle cx="12" cy="12" r="8" fill="url(#ie-g)"/>',
  Sharpness: '<path d="M12 5l8 14H4z"/>',
  Blur: '<circle cx="12" cy="12" r="8" fill="#888" stroke="#ccc" stroke-width="2"/>',
  Highlights: '<circle cx="12" cy="12" r="8"/><path d="M12 7h6M12 10h8M12 14h8M12 17h6"/>',
  Shadows: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/><path d="M12 8h7M12 12h8M12 16h7"/>',
  Warmth: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M18 6h3M18 10h3"/>',
  Tint: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/><path d="M12 9v11"/>',
  Vignette: '<rect x="3" y="5" width="18" height="14" rx="2"/><ellipse cx="12" cy="12" rx="5" ry="3.5"/>',
  Grain: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h.01M11 11h.01M15 9h.01M9 14h.01M13 15h.01M17 13h.01" stroke-width="2.5" stroke-linecap="round"/>',
};
const CROP_ROWS = [
  ['Original', 11, 130, 40], ['2:3', 11, 176, 44], ['3:4', 11, 225, 44], ['4:5', 11, 275, 44], ['9:16', 11, 324, 44], ['Custom', 11, 374, 40],
  ['1:1', 171, 130, 44], ['3:2', 171, 180, 44], ['4:3', 171, 229, 44], ['5:4', 171, 279, 44], ['16:9', 171, 328, 44],
];
const CROP_ACTS = [
  ['Flip X', 11, 452, '<path d="M12 4v16M3 7l6 5-6 5zM21 7l-6 5 6 5z"/>', 'flipX'], ['Flip Y', 171, 452, '<path d="M4 12h16M7 3l5 6 5-6zM7 21l5-6 5 6z"/>', 'flipY'],
  ['-90°', 11, 502, '<path d="M5 5v5h5M5.5 10a8 8 0 1 1-.5 4"/>', 'left'], ['90°', 171, 502, '<path d="M19 5v5h-5M18.5 10a8 8 0 1 0 .5 4"/>', 'right'],
];
// Adjust's Reset sits under its rows: read at 707 under seven, four rows (Warmth, Tint, Vignette and Grain, ours) lower now.
const RESET_TOP = { adjust: 707 + 77 * (ADJUST.length - 7), crop: 589 };
const fill = (min, max, v) => { const at = (x) => ((x - min) / (max - min)) * 100, z = at(Math.max(min, Math.min(max, 0))); return `--from:${Math.min(z, at(v))}%;--to:${Math.max(z, at(v))}%`; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Narrower than this the tools sit under the picture (ours): the oracle was read at 1440 only, and its 320 px panel
// beside the picture leaves a phone no room for either.
const PHONE_MAX = 700;

// opener: the control that opened it, which takes the focus back on close while it is still on the page.
// blockAspect: the width over height of the block it came from, for Crop's Fit to block; none leaves that off.
// vars: the site's ten palette values, whose five are Markup's colours. focal: the block's focal point, [x, y] in fractions.
export function openImageEditor({ src, onSave, onFail, opener = document.activeElement, blockAspect = null, vars = null, focal = null }) {
  const img = new Image();
  img.onerror = () => onFail?.();
  img.onload = () => start(img, onSave, onFail, opener, blockAspect > 0 && Number.isFinite(blockAspect) ? blockAspect : null, inksOf(vars), Array.isArray(focal) ? focal : [0.5, 0.5]);
  img.src = src;
}

function start(img, onSave, onFail, opener, blockAspect, inks, focal) {
  const NW = img.naturalWidth, NH = img.naturalHeight, FIRST = startState(), LAST = recalled();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let st = startState(), tab = 'adjust', past = [], future = [], before = null, queued = false, held = false, box = null, thumbKey = '', thumb = null;
  // The view on Adjust and Filter: z is picture pixels per screen pixel (1 is 100%, 0 is fit), x and y the pan in
  // css px from the middle. Only what is shown; never in st, the undo or the save.
  let view = { z: 0, x: 0, y: 0 };
  let pick = savedPick(), fmt = keptFormat(), weighing = 0;
  let closePresets = () => false; // the Presets menu's, while it is open
  let socialOpen = false; // Crop's Social sizes list
  const canWebp = webpWorks();
  const mk = { tool: 'pen', c: inks[2], w: 4 }; // Markup's tool, colour and width: what is shown, never in st
  const root = document.createElement('div');
  root.id = 'image-editor';
  root.tabIndex = -1;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Edit Image');
  root.innerHTML = `<div class="ie-bar"><button type="button" class="ie-save" data-ie="save">Save</button><button type="button" class="ie-cancel" data-ie="cancel">Cancel</button>`
    + `<button type="button" class="ie-hist" aria-label="Undo" title="Undo" data-ie="undo" disabled>${svg('<path d="M8 7L4 11l4 4M4 11h11a5 5 0 0 1 0 10h-3"/>')}</button><button type="button" class="ie-hist" aria-label="Redo" title="Redo" data-ie="redo" disabled>${svg('<path d="M16 7l4 4-4 4M20 11H9a5 5 0 0 0 0 10h3"/>')}</button>`
    + `<button type="button" class="ie-hist ie-compare" aria-label="Compare" aria-pressed="false" data-ie="compare">${svg('<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M12 3v18"/><path d="M12 5h8v14h-8z" fill="currentColor" stroke="none"/>')}</button>`
    // More (ours): when Apply last edits, Save size and Format do not fit between Compare and the tabs (fitBar), they sit
    // in one popover under it, as the editor's View menu holds the top bar's switches (#2045).
    + `<button type="button" class="ie-hist ie-more" aria-label="More options" title="More options" aria-expanded="false" aria-controls="ie-extra" data-ie="more" hidden>${svg('<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>')}</button>`
    + `<div class="ie-extra" id="ie-extra">${LAST ? '<button type="button" class="ie-recall" data-ie="recall">Apply last edits</button>' : ''}${sizeListHtml(pick, formatListHtml(fmt))}</div>`
    + `<div class="ie-tabs" role="tablist">${TABS.map(([k, l, d]) => `<button type="button" role="tab" class="ie-tab" id="ie-tab-${k}" aria-label="${l}" aria-controls="ie-panel" data-ie-tab="${k}">${svg(d)}<span class="ie-tip">${l}</span></button>`).join('')}</div></div>`
    + '<div class="ie-panel" id="ie-panel" role="tabpanel"></div><canvas class="ie-canvas"></canvas><div class="ie-frame" hidden></div><div class="ie-under"></div>'
    + '<div class="ie-zoom" role="group" aria-label="Zoom"><output aria-live="polite"></output><button type="button" data-ie="zoom-fit">Fit</button><button type="button" data-ie="zoom-100">100%</button></div>';
  document.body.append(root);
  const canvas = root.querySelector('.ie-canvas'), frame = root.querySelector('.ie-frame'), under = root.querySelector('.ie-under'), panel = root.querySelector('.ie-panel'), zoomBox = root.querySelector('.ie-zoom');
  const more = root.querySelector('[data-ie="more"]'), extra = root.querySelector('.ie-extra'), tabsEl = root.querySelector('.ie-tabs');
  // A phone (ours; the oracle was read at 1440 only): the picture on top, under it Straighten or Strength and the zoom,
  // then the tabs, then the tab's tools in a panel that scrolls. The bar keeps Save, Cancel, Undo, Redo, Compare and More.
  let phone = false, shownTab = null;
  const setPhone = () => { phone = innerWidth < PHONE_MAX; root.classList.toggle('ie-phone', phone); };
  setPhone();
  frame.tabIndex = 0; frame.setAttribute('role', 'group'); frame.setAttribute('aria-label', 'Crop frame');

  // Set g to the picture's own pixels as they are drawn at outW by outH: turned, flipped, straightened, the crop or all.
  function place(g, outW, outH, cropped) {
    const [W, H] = turned(NW, NH, st.rot), b = cropped ? st.box : [0, 0, 1, 1], sx = outW / (b[2] * W), sy = outH / (b[3] * H), k = coverScale(st.straighten, W, H);
    g.setTransform(sx, 0, 0, sy, -b[0] * W * sx, -b[1] * H * sy);
    g.translate(W / 2, H / 2);
    g.scale(st.flipX ? -1 : 1, st.flipY ? -1 : 1);
    g.rotate(((st.rot + st.straighten) * Math.PI) / 180);
    g.scale(k, k);
    g.translate(-NW / 2, -NH / 2);
  }
  // Draw the picture as it stands, or only its crop, at a given size in pixels.
  function draw(c, outW, outH, cropped) {
    c.width = outW; c.height = outH;
    const g = c.getContext('2d', { willReadFrequently: true });
    place(g, outW, outH, cropped);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return g;
  }
  // The marks, over the colour work.
  const ink = (g, outW, outH, cropped) => { place(g, outW, outH, cropped); drawMarks(g, st.marks); g.setTransform(1, 0, 0, 1, 0, 0); };
  // A screen point in the picture's own pixels.
  function toPic(x, y) {
    const r = canvas.getBoundingClientRect(), g = canvas.getContext('2d');
    place(g, canvas.width, canvas.height, tab !== 'crop');
    const m = g.getTransform().invertSelf();
    g.setTransform(1, 0, 0, 1, 0, 0);
    const q = m.transformPoint(new DOMPoint(((x - r.left) * canvas.width) / r.width, ((y - r.top) * canvas.height) / r.height));
    return [q.x, q.y];
  }
  function placed() {
    const [sx, sy, maxW, maxH] = frameOf().stage, [W, H] = turned(NW, NH, st.rot);
    const b = tab === 'crop' ? [0, 0, 1, 1] : st.box, w = b[2] * W, h = b[3] * H, fit = Math.min(maxW / w, maxH / h) * dpr;
    const z = tab === 'crop' || !view.z ? fit : Math.max(fit, view.z), k = z / dpr, dw = Math.round(w * k), dh = Math.round(h * k);
    // Zoomed in, the picture covers the stage: the pan stops at its edges.
    const px = dw > maxW ? Math.max(-(dw - maxW) / 2, Math.min((dw - maxW) / 2, view.x)) : 0, py = dh > maxH ? Math.max(-(dh - maxH) / 2, Math.min((dh - maxH) / 2, view.y)) : 0;
    // Drawn at the zoomed size up to the picture's own pixels, and at most 16 million of them.
    const most = Math.min(Math.max(fit, 1), Math.sqrt(16e6 / (w * h))), back = Math.min(z, most) / z;
    return { left: Math.round(sx + maxW / 2 - dw / 2 + px), top: Math.round(sy + (maxH - dh) / 2 + py), w: dw, h: dh, z, fit, px, py, back, stage: [sx, sy, maxW, maxH], pictureWidth: ((dw * dpr * back) / b[2]) };
  }
  // Where the picture may sit: beside the 320 px panel (the oracle's), or on a phone a band under the bar whose height
  // leaves the panel the larger part of the window; under it a 60 px row, the 48 px tabs, then the panel.
  function frameOf() {
    if (!phone) return { stage: [22, 89, innerWidth - 364, innerHeight - (tab === 'adjust' ? 123 : 199)] };
    const h = Math.round(Math.max(140, Math.min(420, (innerHeight - 56) * 0.4))), under = 68 + h + 8;
    return { stage: [16, 68, innerWidth - 32, h], under, tabs: under + 60, panel: under + 108 };
  }
  // On a phone the rows under the picture take their places from frameOf; Straighten or Strength leaves room for the zoom.
  function placeChrome() {
    if (!phone) return;
    const f = frameOf();
    root.style.setProperty('--ie-under-top', `${f.under}px`);
    root.style.setProperty('--ie-tabs-top', `${f.tabs}px`);
    root.style.setProperty('--ie-panel-top', `${f.panel}px`);
    root.style.setProperty('--ie-under-right', `${zoomBox.hidden ? 16 : 16 + zoomBox.offsetWidth + 12}px`);
  }
  // The canvas where it stands; zoomed in, clipped to the stage.
  function placeCanvas() {
    const { left, top, w, h, stage: [sx, sy, sw, sh] } = box, zoomed = box.z > box.fit;
    const clip = (zoomed ? `;clip-path:inset(${Math.max(0, sy - top)}px ${Math.max(0, left + w - sx - sw)}px ${Math.max(0, top + h - sy - sh)}px ${Math.max(0, sx - left)}px);cursor:grab` : '') + (tab === 'markup' ? ';cursor:crosshair;touch-action:none' : '');
    canvas.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px${clip}`;
    if (zoomed) canvas.tabIndex = 0; else canvas.removeAttribute('tabindex');
    zoomBox.hidden = tab === 'crop';
    zoomBox.dataset.fit = String(Math.round(box.fit * 100));
    zoomBox.querySelector('output').textContent = `${Math.round(box.z * 100)}%`;
    zoomBox.querySelector('[data-ie="zoom-fit"]').setAttribute('aria-pressed', String(!zoomed));
    placeChrome();
  }
  // Zoom to z about a point on the screen: the picture's point under it stays there.
  function zoomTo(z, cx, cy) {
    if (tab === 'crop' || !box) return;
    const b = box, to = Math.max(b.fit, Math.min(Math.max(8, b.fit), z)), r = to / b.z, [sx, sy, sw, sh] = b.stage;
    view = to <= b.fit + 1e-6 ? { z: 0, x: 0, y: 0 } : { z: to, x: cx - (cx - (b.left + b.w / 2)) * r - (sx + sw / 2), y: cy - (cy - (b.top + b.h / 2)) * r - (sy + sh / 2) };
    paint();
  }
  const zoomMid = (z) => { const [sx, sy, sw, sh] = box.stage; zoomTo(z, sx + sw / 2, sy + sh / 2); };
  function pan(dx, dy) {
    if (!view.z || tab === 'crop') return;
    view.x = box.px + dx; view.y = box.py + dy;
    box = placed(); view.x = box.px; view.y = box.py;
    placeCanvas();
  }
  // While Compare is held the canvas shows the picture as it came in; st itself never changes.
  function paint() {
    const keep = st;
    if (held) st = FIRST;
    try { paintNow(); } finally { st = keep; }
    weigh();
  }
  function paintNow() {
    box = placed();
    const outW = Math.max(1, Math.round(box.w * dpr * box.back)), outH = Math.max(1, Math.round(box.h * dpr * box.back)), g = draw(canvas, outW, outH, tab !== 'crop');
    placeCanvas();
    const d = g.getImageData(0, 0, outW, outH);
    applyColor(d.data, outW, outH, st, box.pictureWidth);
    g.putImageData(d, 0, 0);
    drawHistogram(panel.querySelector('.ie-histo'), d.data); // on Adjust only; held Compare gives the first picture's
    ink(g, outW, outH, tab !== 'crop'); // held Compare shows none: the first picture has no marks
    canvas.dataset.marks = String(st.marks.length);
    placeFrame();
  }
  // The picture Save writes, at the Save size and Format, and a short pause after each change the line under the list
  // weighs it: trial draws it at most about a million pixels, its file scaled back up by the pixels left out.
  function output(trial = false) {
    const [W, H] = turned(NW, NH, st.rot), crop = [st.box[2] * W, st.box[3] * H], [fullW, fullH] = st.social ? socialOut(st.social, crop) : outSize(pick, crop, savedSize(NW, NH, st));
    const k = trial ? Math.min(1, Math.sqrt(1e6 / (fullW * fullH))) : 1, outW = Math.max(1, Math.round(fullW * k)), outH = Math.max(1, Math.round(fullH * k));
    const c = document.createElement('canvas'), g = draw(c, outW, outH, true), px = g.getImageData(0, 0, outW, outH);
    applyColor(px.data, outW, outH, st, outW / st.box[2]);
    g.putImageData(px, 0, 0);
    ink(g, outW, outH, true);
    const { url, f } = encode(c, px.data, pick, fmt, canWebp);
    return { src: url, f, scale: (fullW * fullH) / (outW * outH), aspect: (st.box[2] * W) / (st.box[3] * H) };
  }
  const weigh = () => {
    clearTimeout(weighing);
    weighing = setTimeout(() => { if (!root.isConnected) return; try { const o = output(true); root.querySelector('.ie-weight').textContent = weightText(o.src, o.scale); root.querySelector('.ie-fmt-note').textContent = formatNote(o.f); fitBar(); } catch { /* left as it was */ } }, 400);
  };
  const soon = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; paint(); }); };

  function placeFrame() {
    frame.hidden = tab !== 'crop' || held;
    if (frame.hidden) return;
    const [x, y, w, h] = st.box, X = x * box.w, Y = y * box.h, W = w * box.w, H = h * box.h;
    frame.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.w}px;height:${box.h}px`;
    const mid = st.ratio === 'Custom' ? ['n', 's', 'w', 'e'].map((m) => `<i class="ie-h ie-mid ie-${m}" data-h="${m}"></i>`).join('') : '';
    if (!frame.firstChild || frame.dataset.mid !== String(!!mid)) {
      frame.dataset.mid = String(!!mid);
      frame.innerHTML = `<b class="ie-dim"></b><b class="ie-dim"></b><b class="ie-dim"></b><b class="ie-dim"></b><div class="ie-box" data-h="move"><u></u><u></u><u></u><u></u>${['nw', 'ne', 'sw', 'se'].map((m) => `<i class="ie-h ie-c ie-${m}" data-h="${m}"></i>`).join('')}${mid}</div>`;
    }
    const dims = frame.querySelectorAll('.ie-dim');
    dims[0].style.cssText = `left:0;top:0;width:100%;height:${Y}px`;
    dims[1].style.cssText = `left:0;top:${Y + H}px;width:100%;bottom:0`;
    dims[2].style.cssText = `left:0;top:${Y}px;width:${X}px;height:${H}px`;
    dims[3].style.cssText = `left:${X + W}px;top:${Y}px;right:0;height:${H}px`;
    frame.querySelector('.ie-box').style.cssText = `left:${X}px;top:${Y}px;width:${W}px;height:${H}px`;
    const size = panel.querySelector('.ie-size');
    if (size && st.ratio === 'Custom') for (const i of size.querySelectorAll('[data-ie-px]')) i.value = pxOf(i.dataset.iePx);
    else if (size) size.textContent = sizeText();
    const note = panel.querySelector('.ie-size-note');
    if (note) note.textContent = st.social ? socialNote(st.social, cropPx()) : '';
  }
  // A Social size saves at its own pixels, or the crop's when the crop is smaller (crop-social.js).
  const cropPx = () => { const [W, H] = turned(NW, NH, st.rot); return [st.box[2] * W, st.box[3] * H]; };
  const sizeText = () => { const [w, h] = st.social ? socialOut(st.social, cropPx()) : savedSize(NW, NH, st); return `${w} x ${h} px`; };
  // On Custom the size line is two boxes, W and H in pixels of the picture as it stands.
  const pxOf = (k) => { const [W, H] = turned(NW, NH, st.rot); return String(Math.round(k === 'w' ? st.box[2] * W : st.box[3] * H)); };
  const sizeHtml = () => (st.ratio === 'Custom'
    ? `<div class="ie-size ie-size-set" role="group" aria-label="Crop size">${[['w', 'W', 'Width'], ['h', 'H', 'Height']].map(([k, l, n]) => `<label>${l} <input type="text" inputmode="numeric" aria-label="${n} in pixels" data-ie-px="${k}" value="${pxOf(k)}"></label>`).join(' x ')} px</div>`
    : `<div class="ie-size" aria-label="Saved size" aria-live="polite">${sizeText()}</div><div class="ie-size-note" aria-live="polite"></div>`);

  function paintThumbs() {
    const key = JSON.stringify([st.adjust, st.box, st.rot, st.flipX, st.flipY, st.straighten]);
    if (key !== thumbKey) {
      thumbKey = key;
      const c = document.createElement('canvas'), [W, H] = turned(NW, NH, st.rot), w = st.box[2] * W, h = st.box[3] * H, k = 130 / Math.min(w, h);
      const g = draw(c, Math.round(w * k), Math.round(h * k), true), x = Math.round((c.width - 130) / 2), y = Math.round((c.height - 130) / 2);
      const d = g.getImageData(x, y, 130, 130);
      applyColor(d.data, 130, 130, { ...st, filter: null }, c.width / st.box[2]);
      thumb = d;
    }
    for (const t of panel.querySelectorAll('canvas[data-ie-thumb]')) {
      const out = new ImageData(new Uint8ClampedArray(thumb.data), 130, 130), name = t.dataset.ieThumb;
      if (name !== 'Original') for (let i = 0; i < out.data.length; i += 4) { const f = filterPixel(name, out.data[i], out.data[i + 1], out.data[i + 2]); out.data[i] = f[0]; out.data[i + 1] = f[1]; out.data[i + 2] = f[2]; }
      t.getContext('2d').putImageData(out, 0, 0);
    }
  }

  const resetOn = () => (tab === 'adjust' ? !same(st.adjust, FIRST.adjust) : !same([st.ratio, st.box, st.rot, st.flipX, st.flipY, st.straighten], [FIRST.ratio, FIRST.box, FIRST.rot, FIRST.flipX, FIRST.flipY, FIRST.straighten]));
  const resetHtml = () => `<button type="button" class="ie-reset" style="top:${RESET_TOP[tab]}px" data-ie="reset"${resetOn() ? '' : ' disabled'}>Reset</button>`;
  function panelHtml() {
    const title = `<div class="ie-title">${TABS.find(([k]) => k === tab)[1]}</div>`;
    if (tab === 'markup') return title + markupPanelHtml(mk, inks);
    if (tab === 'adjust') return title + '<button type="button" class="ie-presets" data-ie="presets" aria-haspopup="dialog" aria-expanded="false">Presets</button><button type="button" class="ie-auto" data-ie="auto">Auto</button>' + ADJUST.map(([n, min, max], i) => `<div class="ie-row" style="top:${141 + 77 * i}px"><span>${n}</span><input type="text" aria-label="${n}" data-ie-field="${n}" data-min="${min}" data-max="${max}" value="${st.adjust[n]}"><span class="ie-icon">${svg(ICON[n])}</span><input type="range" class="ie-range" aria-label="${n}" data-ie-range="${n}" min="${min}" max="${max}" step="1" value="${st.adjust[n]}" style="${fill(min, max, st.adjust[n])}"></div>`).join('') + resetHtml() + histogramHtml(RESET_TOP.adjust + 48);
    if (tab === 'crop') {
      const icon = (r) => { const big = 16, w = r >= 1 ? big : big * r, h = r >= 1 ? big / r : big; return `<svg class="ie-ratio" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><rect x="${10 - w / 2}" y="${10 - h / 2}" width="${w}" height="${h}"/></svg>`; };
      // The ratios are one Tab stop, held by the picked one; the arrows move along them (onKey).
      const stop = CROP_ROWS.some(([n]) => n === st.ratio) ? st.ratio : 'Original';
      return title + CROP_ROWS.map(([n, x, y, h]) => `<button type="button" class="ie-opt${RATIOS[n] ? ' has-icon' : ''}${st.ratio === n ? ' is-on' : ''}" style="left:${x}px;top:${y}px;height:${h}px" aria-pressed="${st.ratio === n}" tabindex="${n === stop ? 0 : -1}" data-ie-ratio="${n}">${RATIOS[n] ? icon(RATIOS[n]) : ''}<span>${n}</span></button>`).join('')
        // Fit to block (ours): under the right column of ratios, so the read rows keep their places.
        + `<button type="button" class="ie-opt has-icon" style="left:171px;top:374px;height:40px" data-ie="fit"${blockAspect ? '' : ' disabled'}>${blockAspect ? icon(blockAspect) : svg('<rect x="4" y="7" width="16" height="10"/>', 20)}<span>Fit to block</span></button>`
        // Social sizes (ours): under Fit to block, a short list of social picture sizes (crop-social.js).
        + `<button type="button" class="ie-opt has-icon" style="left:171px;top:414px;height:34px" data-ie="social" aria-haspopup="listbox" aria-expanded="${socialOpen}">${svg('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', 20)}<span>Social sizes</span></button>`
        + (socialOpen ? `<div class="ie-social-list" role="listbox" aria-label="Social sizes">${SOCIAL_SIZES.map(([n, w, h]) => `<button type="button" role="option" aria-selected="${st.social === n}" tabindex="-1" data-ie-social="${n}">${n} <small>${w} x ${h}</small></button>`).join('')}</div>` : '')
        + CROP_ACTS.map(([n, x, y, d, act]) => `<button type="button" class="ie-opt has-icon" style="left:${x}px;top:${y}px;height:44px" data-ie-act="${act}">${svg(d, 20)}<span>${n}</span></button>`).join('')
        + sizeHtml() + resetHtml();
    }
    return `${title}<div class="ie-list">${FILTER_ORDER.map((n) => { const on = (st.filter || 'Original') === n, orig = n === 'Original', ours = MORE_ORDER.includes(n); return `<button type="button" class="ie-tile${on ? ' is-on' : ''}" aria-label="${n}" aria-pressed="${on}"${ours ? ` title="${n} · Ours: not read on the oracle"` : ''} tabindex="${on ? 0 : -1}" data-ie-filter="${n}"><canvas width="130" height="130" data-ie-thumb="${n}"></canvas>${orig ? '<em class="ie-orig"></em>' : `<em class="ie-chip">${n}</em>`}</button>`; }).join('')}</div>`;
  }
  function underHtml() {
    const cx = 22 + (innerWidth - 364) / 2, at = (dx, dy) => (phone ? '' : ` style="left:${cx - dx}px;top:${innerHeight - dy}px"`); // a phone's row is laid out by CSS
    if (tab === 'crop') return `<div class="ie-straight"${at(153, 77)}><span aria-hidden="true">${svg('<rect x="6" y="7" width="12" height="10" transform="rotate(-20 12 12)"/>', 18)}</span><input type="range" class="ie-range" aria-label="Straighten" data-ie-straight min="-30" max="30" step="1" value="${st.straighten}" style="${fill(-30, 30, st.straighten)}"><span aria-hidden="true">${svg('<rect x="6" y="7" width="12" height="10" transform="rotate(20 12 12)"/>', 18)}</span></div>`;
    if (tab === 'filter' && st.filter) return `<div class="ie-strength"${at(150, 75)}><div><span>Strength</span><output>${st.strength} %</output></div><input type="range" class="ie-range" aria-label="Strength" data-ie-strength min="0" max="100" step="1" value="${st.strength}" style="${fill(0, 100, st.strength)}"></div>`;
    return '';
  }
  function render() {
    if (tab === 'crop') view = { z: 0, x: 0, y: 0 }; // Crop always frames the whole picture
    else socialOpen = false;
    const list = panel.querySelector('.ie-list'), top = list?.scrollTop || 0;
    for (const t of root.querySelectorAll('[data-ie-tab]')) { const on = t.dataset.ieTab === tab; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; }
    panel.setAttribute('aria-labelledby', `ie-tab-${tab}`);
    hist();
    closePresets();
    const scrolled = shownTab === tab ? panel.scrollTop : 0;
    shownTab = tab;
    // The sheet holds the tab's tools at their read places; on a phone it is 320 wide in the middle of the panel, moved
    // up by the room the bar took beside it, and as tall as its tools and a margin, so the panel scrolls to its last one.
    panel.innerHTML = `<div class="ie-sheet">${panelHtml()}</div>`;
    under.innerHTML = underHtml();
    if (tab === 'filter') { paintThumbs(); panel.querySelector('.ie-list').scrollTop = top; }
    paint();
    if (phone) { const sheet = panel.firstElementChild; sheet.style.height = `${sheet.scrollHeight + 24}px`; panel.scrollTop = scrolled; }
    fitBar();
  }
  // More: on a phone always; wider, only while Apply last edits, Save size and Format would reach the tabs.
  function fitBar() {
    if (extra.classList.contains('is-open')) return; // measured again when it closes
    let tight = phone;
    if (!tight) { root.classList.remove('ie-tight'); tight = extra.getBoundingClientRect().right > tabsEl.getBoundingClientRect().left - 16; }
    root.classList.toggle('ie-tight', tight);
    more.hidden = !tight;
  }
  function openMore(on, back = false) {
    extra.classList.toggle('is-open', on);
    more.setAttribute('aria-expanded', String(on));
    if (on) {
      const r = more.getBoundingClientRect();
      extra.style.left = `${Math.max(8, Math.min(r.left, innerWidth - 8 - extra.offsetWidth))}px`;
      extra.querySelector('button, select')?.focus();
    } else {
      extra.style.left = '';
      if (back) more.focus();
      fitBar();
    }
  }
  extra.addEventListener('focusout', (e) => { if (extra.classList.contains('is-open') && !extra.contains(e.relatedTarget) && e.relatedTarget !== more && e.relatedTarget) openMore(false); });
  root.addEventListener('pointerdown', (e) => { if (extra.classList.contains('is-open') && !extra.contains(e.target) && !more.contains(e.target)) openMore(false); }, true);
  // Each undo entry keeps the name of the step it reverses; Undo and Redo carry the name on top, as the top bar's do.
  const keep = (old, n) => { past.push({ s: old, n }); future = []; };
  function hist() {
    for (const [k, list] of [['Undo', past], ['Redo', future]]) {
      const b = root.querySelector(`[data-ie="${k.toLowerCase()}"]`), name = list.length ? `${k} ${list.at(-1).n}` : k;
      b.disabled = !list.length; b.setAttribute('aria-label', name); b.title = name;
    }
  }
  function step(change, n) { const old = JSON.parse(JSON.stringify(st)); change(st); if (same(old, st)) return; keep(old, n); render(); }
  const close = () => {
    root.remove(); removeEventListener('keydown', onKey, true); removeEventListener('resize', onResize);
    if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
  };
  // A window resize re-centres the picture, the crop frame and the bar under it.
  const onResize = () => { const was = phone; setPhone(); if (was !== phone) { openMore(false); render(); return; } under.innerHTML = underHtml(); paint(); if (phone && panel.firstElementChild) { const sheet = panel.firstElementChild; sheet.style.height = ''; sheet.style.height = `${sheet.scrollHeight + 24}px`; } fitBar(); };

  // Compare: held by the pointer, or by Space while it has the focus. No undo step, nothing saved.
  const compare = root.querySelector('[data-ie="compare"]');
  const hold = (on) => { if (held === on) return; held = on; compare.setAttribute('aria-pressed', String(on)); paint(); };
  compare.addEventListener('pointerdown', (e) => { if (e.button) return; compare.setPointerCapture?.(e.pointerId); hold(true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) compare.addEventListener(t, () => hold(false));
  compare.addEventListener('keyup', (e) => { if (e.key === ' ') hold(false); });

  const toRatio = (n) => (s) => { s.ratio = n; delete s.social; if (n !== 'Custom') { const [W, H] = turned(NW, NH, s.rot); s.box = ratioBox(n, W, H); } };
  const toFilter = (n) => (s) => { s.filter = n === 'Original' ? null : n; s.strength = 100; };
  // A run of arrow presses on the Filter list or the ratios is one undo step: a press within a second of the
  // last one, with nothing done in between, folds into its step.
  let roved = null;
  function rove(kind, change, n, sel) {
    const now = Date.now(), top = past.at(-1);
    if (roved && roved.kind === kind && roved.e === top && now - roved.t < 1000) {
      change(st); top.n = n; future = [];
      if (same(top.s, st)) { past.pop(); roved = null; } else roved.t = now;
      render();
    } else {
      const len = past.length;
      step(change, n);
      if (past.length > len) roved = { kind, e: past.at(-1), t: now };
    }
    panel.querySelector(sel)?.focus();
  }
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    endWords(); // a press on any button keeps the words being typed first
    const d = t.dataset;
    if (socialOpen && d.ie !== 'social' && !d.ieSocial) socialOpen = false;
    if (d.ie === 'more') { openMore(!extra.classList.contains('is-open')); return; }
    if (d.ie === 'recall' && extra.classList.contains('is-open')) openMore(false, true); // the step is taken; the popover's work is done
    if (d.ieTab) { tab = d.ieTab; render(); return; }
    if (d.ieTool) { mk.tool = d.ieTool; render(); return; }
    if (d.ieInk) { mk.c = d.ieInk; render(); return; }
    if ('ieEye' in d) { pickScreenColor().then((rgb) => { if (rgb && root.isConnected) { mk.c = `rgb(${rgb.join(',')})`; if (tab === 'markup') render(); } }); return; }
    if (d.ieRatio) { step(toRatio(d.ieRatio), `Crop ${d.ieRatio}`); return; }
    // Fit to block: the biggest frame of the block's shape, in the middle, then a Custom one to move and size.
    if (d.ie === 'fit') { step((s) => { const [W, H] = turned(NW, NH, s.rot); s.ratio = 'Custom'; delete s.social; s.box = ratioBox(null, W, H, blockAspect); }, 'Fit to Block'); return; }
    // Social sizes opens or closes its list; a size in it is one undo step: its shape round the focal point, and its pixels to save at.
    if (d.ie === 'social') { socialOpen = !socialOpen; render(); (panel.querySelector('[data-ie-social][aria-selected="true"]') || panel.querySelector('[data-ie-social]'))?.focus(); return; }
    if (d.ieSocial) {
      const n = d.ieSocial;
      socialOpen = false;
      const at = past.length;
      step((s) => { const [W, H] = turned(NW, NH, s.rot); s.ratio = n; s.social = n; s.box = socialBox(n, W, H, turnedFocal(focal, s.rot, s.flipX, s.flipY)); }, `Crop ${n}`);
      if (past.length === at) render();
      panel.querySelector('[data-ie="social"]')?.focus();
      return;
    }
    if (d.ieAct) {
      const a = d.ieAct;
      step((s) => {
        if (a === 'flipX') s.flipX = !s.flipX;
        else if (a === 'flipY') s.flipY = !s.flipY;
        else {
          const by = a === 'right' ? 90 : -90, mirrored = s.flipX !== s.flipY;
          s.rot = (s.rot + (mirrored ? -by : by) + 360) % 360;
          s.box = turnBox(s.box, by === 90 ? 90 : -90);
          if (SWAP_RATIO[s.ratio]) s.ratio = SWAP_RATIO[s.ratio];
          else if (s.social) { s.ratio = 'Custom'; delete s.social; } // turned, it is no longer that size's shape
        }
      }, a === 'flipX' ? 'Flip X' : a === 'flipY' ? 'Flip Y' : `Rotate ${a === 'right' ? '90°' : '-90°'}`);
      return;
    }
    if (d.ieFilter) { step(toFilter(d.ieFilter), `Filter ${d.ieFilter}`); return; }
    // Auto reads the picture as it came in, crop and straighten applied, and sets Brightness and Contrast from it.
    if (d.ie === 'zoom-fit') { zoomTo(0, 0, 0); return; }
    if (d.ie === 'zoom-100') { zoomMid(1); return; }
    if (d.ie === 'auto') {
      const [W, H] = turned(NW, NH, st.rot), w = st.box[2] * W, h = st.box[3] * H, k = Math.min(1, 256 / Math.max(w, h));
      const c = document.createElement('canvas'), ow = Math.max(1, Math.round(w * k)), oh = Math.max(1, Math.round(h * k));
      const got = autoAdjust(draw(c, ow, oh, true).getImageData(0, 0, ow, oh).data);
      step((s) => { Object.assign(s.adjust, got); }, 'Auto');
      return;
    }
    if (d.ie === 'reset') { step((s) => { if (tab === 'adjust') s.adjust = { ...FIRST.adjust }; else { Object.assign(s, { ratio: 'Original', box: [0, 0, 1, 1], rot: 0, flipX: false, flipY: false, straighten: 0 }); delete s.social; } }, 'Reset'); return; }
    // Apply last edits: the Adjust, Filter and Strength the last Save used, one undo step; crop, turn and flip stay.
    if (d.ie === 'recall') { step((s) => { s.adjust = { ...LAST.adjust }; s.filter = LAST.filter; s.strength = LAST.strength; }, 'Apply Last Edits'); return; }
    // Presets (image-presets.js): a press opens or closes the menu; a preset in it is one undo step, as Apply last edits.
    if (d.ie === 'presets') {
      if (closePresets()) return;
      closePresets = openPresets({ button: t, current: () => st, apply: (p) => { step((s) => { applyPreset(s, p); }, 'Apply Preset'); panel.querySelector('[data-ie="presets"]')?.focus({ preventScroll: true }); } });
      return;
    }
    if (d.ie === 'undo') { const e = past.pop(); future.push({ s: st, n: e.n }); st = e.s; render(); return; }
    if (d.ie === 'redo') { const e = future.pop(); past.push({ s: st, n: e.n }); st = e.s; render(); return; }
    if (d.ie === 'cancel') {
      if (same(st, FIRST)) { close(); return; }
      if (root.querySelector('.ie-scrim')) return; // One question at a time
      const dlg = document.createElement('div');
      dlg.className = 'ie-scrim';
      dlg.innerHTML = '<div class="ie-dialog" role="alertdialog" aria-modal="true" aria-labelledby="ie-discard-q"><p id="ie-discard-q">Are you sure you want to discard your changes? This can\'t be undone.</p><div><button type="button" data-ie="resume">Resume</button><button type="button" data-ie="discard">Discard</button></div></div>';
      root.append(dlg);
      dlg.querySelector('[data-ie="resume"]').focus(); // The question holds the keys; Resume gives them back to Cancel
      return;
    }
    if (d.ie === 'resume') { root.querySelectorAll('.ie-scrim').forEach((n) => n.remove()); root.querySelector('[data-ie="cancel"]').focus(); return; }
    if (d.ie === 'discard') { close(); return; }
    if (d.ie === 'save') {
      if (same(st, FIRST) && pick === 'Original' && fmt.format === 'Automatic') { close(); return; }
      try {
        const { src: out, aspect, f } = output();
        keepEdits(st);
        close();
        // rename: the Alternate Filename with the chosen format's ending; none on Automatic, which changes nothing.
        const rename = fmt.format === 'Automatic' || f.fallback ? null : (name) => fileEnding(name, f.type);
        onSave({ src: out, aspect, rename });
      } catch { close(); onFail?.('save'); }
    }
  });
  // A slider moves the picture as it goes and is one undo step when let go.
  const live = (i, set) => { before ??= JSON.parse(JSON.stringify(st)); const v = Number(i.value); set(v); i.style.cssText = fill(Number(i.min), Number(i.max), v); soon(); };
  root.addEventListener('input', (e) => {
    const i = e.target;
    if (i.dataset.ieRange) live(i, (v) => { st.adjust[i.dataset.ieRange] = v; panel.querySelector(`[data-ie-field="${i.dataset.ieRange}"]`).value = v; });
    else if ('ieStraight' in i.dataset) live(i, (v) => { st.straighten = v; });
    else if ('ieStrength' in i.dataset) live(i, (v) => { st.strength = v; under.querySelector('output').textContent = `${v} %`; });
    else if ('ieWidth' in i.dataset) { mk.w = Number(i.value); i.style.setProperty('--to', `${((mk.w - 2) / 22) * 100}%`); i.previousElementSibling.querySelector('output').textContent = `${mk.w} px`; }
  });
  root.addEventListener('change', (e) => {
    const i = e.target;
    if ('ieOut' in i.dataset) { pick = i.value; keepPick(pick); weigh(); return; }
    if ('ieFmt' in i.dataset || 'ieQ' in i.dataset) {
      const q = root.querySelector('[data-ie-q]');
      fmt = { format: root.querySelector('[data-ie-fmt]').value, quality: q.value }; keepFormat(fmt);
      q.hidden = !hasQuality(fmt.format); weigh(); fitBar(); return;
    }
    if (i.dataset.ieField) { const n = parseFloat(i.value), name = i.dataset.ieField; const v = Number.isNaN(n) ? st.adjust[name] : Math.max(Number(i.dataset.min), Math.min(Number(i.dataset.max), Math.round(n))); step((s) => { s.adjust[name] = v; }, name); i.value = st.adjust[name]; return; }
    // A typed size is one undo step. The panel stays as it is, so Tab goes on to the next box.
    if (i.dataset.iePx) {
      const n = parseFloat(i.value), w = i.dataset.iePx === 'w' ? n : NaN, h = i.dataset.iePx === 'h' ? n : NaN, old = JSON.parse(JSON.stringify(st));
      st.box = boxForSize(NW, NH, st, w, h, [40 / box.w, 40 / box.h]);
      if (!same(old, st)) keep(old, 'Crop Size');
      hist();
      const r = panel.querySelector('[data-ie="reset"]');
      if (r) r.disabled = !resetOn();
      paint(); // The boxes show what was kept
      return;
    }
    // The slider is drawn again: one that had the focus keeps it, so the arrow keys go on moving it.
    if (i.type === 'range' && before) {
      const old = before, had = document.activeElement === i, sel = i.dataset.ieRange ? `[data-ie-range="${i.dataset.ieRange}"]` : 'ieStraight' in i.dataset ? '[data-ie-straight]' : '[data-ie-strength]';
      before = null; if (!same(old, st)) keep(old, i.dataset.ieRange || ('ieStraight' in i.dataset ? 'Straighten' : 'Strength')); render();
      if (had) root.querySelector(sel)?.focus({ preventScroll: true });
    }
  });
  // A double-click on a slider puts it back where it starts, one undo step: an Adjust slider or its name and
  // Straighten to 0, Strength to 100. The two presses before it may have nudged the slider: those steps fold into this one.
  let pressed = null;
  const knob = (t) => !!t.dataset && (!!t.dataset.ieRange || 'ieStraight' in t.dataset || 'ieStrength' in t.dataset);
  root.addEventListener('mousedown', (e) => { if (e.detail === 1 && knob(e.target)) pressed = { n: past.length, st: JSON.parse(JSON.stringify(st)), t: e.target, at: performance.now() }; });
  root.addEventListener('dblclick', (e) => {
    const t = e.target, d = t.dataset || {}, row = t.closest('.ie-row');
    let sel, back, n;
    if (row && (d.ieRange || t === row.firstElementChild)) { const name = row.querySelector('[data-ie-range]').dataset.ieRange; sel = `[data-ie-range="${name}"]`; back = (s) => { s.adjust[name] = 0; }; n = name; }
    else if ('ieStraight' in d) { sel = '[data-ie-straight]'; back = (s) => { s.straighten = 0; }; n = 'Straighten'; }
    else if ('ieStrength' in d) { sel = '[data-ie-strength]'; back = (s) => { s.strength = 100; }; n = 'Strength'; }
    else return;
    e.preventDefault();
    // Only the first press of this double-click is taken back: a single press long before left pressed set, and taking
    // that back undid every change since (Brightness and Contrast both to 0).
    if (pressed && knob(t) && pressed.t === t && performance.now() - pressed.at < 1000 && past.length >= pressed.n) { past.length = pressed.n; st = pressed.st; }
    pressed = null; before = null;
    const at = past.length;
    step(back, n);
    if (past.length === at) render();
    root.querySelector(sel)?.focus();
  });
  // The frame: a corner or an edge resizes, inside moves it, and the thirds show while it goes.
  frame.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('[data-h]')?.dataset.h;
    if (!h) return;
    e.preventDefault();
    const start = [...st.box], x0 = e.clientX, y0 = e.clientY, old = JSON.parse(JSON.stringify(st));
    // A picked ratio always keeps its shape; Shift on a Custom corner keeps the one it had. Alt sizes from the middle.
    const locked = st.ratio !== 'Custom', corner = h.length === 2, floor = [40 / box.w, 40 / box.h];
    frame.classList.add('is-drag');
    const move = (m) => {
      const dx = (m.clientX - x0) / box.w, dy = (m.clientY - y0) / box.h;
      let [x, y, w, h2] = start;
      if (h === 'move') { x = Math.max(0, Math.min(1 - w, x + dx)); y = Math.max(0, Math.min(1 - h2, y + dy)); } else {
        [x, y, w, h2] = dragBox(start, h, dx, dy, { lock: locked || (corner && m.shiftKey), centre: m.altKey, floor });
      }
      st.box = [x, y, w, h2];
      placeFrame();
    };
    // A cancelled drag puts the frame back where it started and leaves no undo step.
    const up = (ev) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      frame.classList.remove('is-drag');
      if (ev?.type === 'pointercancel') { st.box = [...start]; placeFrame(); return; }
      if (!same(old.box, st.box)) { keep(old, 'Crop Frame'); render(); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  // The frame from the keyboard (J14): an arrow moves it 1 percent of the picture, 10 with Shift; Alt+Arrow grows or
  // shrinks it from its right or bottom edge, a locked ratio kept. Each press is one undo step, inside the picture
  // and never under the drag's 40 px floor; the thirds show while a key is held.
  const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function nudge([ax, ay], by, size) {
    const [W, H] = turned(NW, NH, st.rot), MX = 40 / box.w, MY = 40 / box.h;
    step((s) => {
      let [x, y, w, h] = s.box;
      if (!size) { x = Math.max(0, Math.min(1 - w, x + ax * by)); y = Math.max(0, Math.min(1 - h, y + ay * by)); } else if (s.ratio === 'Custom') {
        w = Math.max(Math.min(MX, w), Math.min(1 - x, w + ax * by)); h = Math.max(Math.min(MY, h), Math.min(1 - y, h + ay * by));
      } else {
        // Width in picture pixels, from whichever edge the key moves; the height follows the ratio.
        const aspect = (w * W) / (h * H), want = ax ? (w + ax * by) * W : (h + ay * by) * H * aspect;
        const most = Math.min((1 - x) * W, (1 - y) * H * aspect), least = Math.min(w * W, Math.max(MX * W, MY * H * aspect));
        const px = Math.max(least, Math.min(most, want));
        w = px / W; h = px / aspect / H;
      }
      s.box = [x, y, w, h];
    }, 'Crop Frame');
  }
  // Markup: a drag draws the picked tool's mark, shown as it goes and one undo step when let go; Shift keeps an Arrow
  // to 45 degree steps and a Box, Circle or Blur box square. A cancelled drag, or one too short for its shape, leaves nothing.
  const NAMES = Object.fromEntries(TOOLS.map(([k, n]) => [k, n]));
  let words = null; // the Text box being typed in: { el, mark }
  function endWords() {
    if (!words) return;
    const { el, mark } = words, s = el.value.trim();
    words = null; el.remove();
    if (s && root.isConnected) step((x) => { x.marks.push({ ...mark, s }); }, 'Text');
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || tab !== 'markup' || held) return;
    e.preventDefault();
    endWords();
    const a = [e.clientX, e.clientY], k = mk.tool;
    // Text: a box of words where it was pressed, in the colour and size picked, kept when it loses the focus.
    if (k === 'text') {
      const up = () => {
        removeEventListener('pointerup', up);
        const f = textSize(mk.w), el = document.createElement('input');
        el.type = 'text'; el.setAttribute('aria-label', 'Markup text');
        el.style.cssText = `position:absolute;left:${a[0]}px;top:${a[1]}px;z-index:3;min-width:160px;padding:0;border:0;outline:1px dashed #888;background:none;color:${mk.c};font:${f}px sans-serif;line-height:1`;
        words = { el, mark: { k, c: mk.c, f, p: [toPic(...a), toPic(a[0] + 1, a[1]), toPic(a[0], a[1] + 1)] } };
        root.append(el);
        el.addEventListener('blur', () => { if (words?.el === el) endWords(); });
        el.focus({ preventScroll: true });
      };
      addEventListener('pointerup', up);
      return;
    }
    const old = JSON.parse(JSON.stringify(st)), p0 = toPic(...a), p1 = toPic(a[0] + 1, a[1]);
    // A Blur box's width is in the picture's own pixels, not the screen's: its squares are twice the Width across.
    const mark = { k, c: mk.c, w: k === 'blur' ? mk.w : mk.w * Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), p: k === 'pen' ? [p0] : [] };
    let last = a, far = 0;
    st.marks.push(mark);
    const move = (m) => {
      let b = [m.clientX, m.clientY];
      if (k === 'pen') { if (Math.hypot(b[0] - last[0], b[1] - last[1]) < 2) return; mark.p.push(toPic(...b)); last = b; } else {
        if (m.shiftKey) b = constrain(k, a, b);
        far = Math.min(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
        if (k === 'arrow') far = Math.hypot(b[0] - a[0], b[1] - a[1]);
        mark.p = shapeOf(k, a, b, toPic);
      }
      soon();
    };
    const up = (ev) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (ev.type === 'pointercancel' || (k !== 'pen' && far < 3)) { st = old; paint(); return; }
      keep(old, NAMES[k]); render();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  // Zoomed in, the picture drags with the pointer; Ctrl+wheel or a pinch zooms about the pointer, a plain wheel pans.
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || !view.z || tab === 'crop' || tab === 'markup') return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    let x0 = e.clientX, y0 = e.clientY;
    const move = (m) => { pan(m.clientX - x0, m.clientY - y0); x0 = m.clientX; y0 = m.clientY; };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  root.addEventListener('wheel', (e) => {
    if (tab === 'crop' || root.querySelector('.ie-scrim') || (e.target !== canvas && e.target !== root)) return;
    if (e.ctrlKey) { e.preventDefault(); e.stopPropagation(); zoomTo(box.z * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY); return; }
    if (view.z && e.target === canvas) { e.preventDefault(); e.stopPropagation(); pan(-e.deltaX, -e.deltaY); }
  }, { passive: false });
  let pinch = 0; // Safari's pinch
  root.addEventListener('gesturestart', (e) => { if (tab === 'crop' || !box) return; e.preventDefault(); pinch = box.z; });
  root.addEventListener('gesturechange', (e) => { if (!pinch) return; e.preventDefault(); zoomTo(pinch * e.scale, e.clientX, e.clientY); });
  root.addEventListener('gestureend', () => { pinch = 0; });
  frame.addEventListener('keyup', () => frame.classList.remove('is-drag'));
  frame.addEventListener('blur', () => frame.classList.remove('is-drag'));
  // Keys stay in the editor: the page under it never sees them. Escape is Cancel (or Resume while it asks),
  // Cmd+Z and Cmd+Shift+Z step the editor's own undo; a text field keeps its own.
  const pressOn = (k) => root.querySelector(`[data-ie="${k}"]`)?.click();
  // Caught on the way down, so a press that leaves the focus on the page still stays here.
  const onKey = (e) => {
    if (!root.contains(e.target)) root.focus({ preventScroll: true });
    e.stopPropagation();
    // Enter or Escape in a Text mark's box ends it, which keeps the words.
    if (e.target === words?.el && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); e.target.blur(); return; }
    const mod = e.metaKey || e.ctrlKey;
    if (e.key === 'Escape' && socialOpen) { e.preventDefault(); socialOpen = false; render(); panel.querySelector('[data-ie="social"]')?.focus({ preventScroll: true }); return; }
    // The Social sizes list: Up and Down move along it, Home and End to its ends; Enter or Space picks.
    if (e.target.dataset?.ieSocial && !mod && !e.altKey && ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const o = [...panel.querySelectorAll('[data-ie-social]')], i = o.indexOf(e.target);
      o[e.key === 'Home' ? 0 : e.key === 'End' ? o.length - 1 : Math.max(0, Math.min(o.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
      return;
    }
    if (e.key === 'Escape' && extra.classList.contains('is-open')) { e.preventDefault(); openMore(false, true); return; }
    if (e.key === 'Escape' && closePresets()) { e.preventDefault(); panel.querySelector('[data-ie="presets"]')?.focus({ preventScroll: true }); return; }
    if (e.key === 'Escape') { e.preventDefault(); pressOn(root.querySelector('.ie-scrim') ? 'resume' : 'cancel'); return; }
    const scrim = root.querySelector('.ie-scrim');
    if (e.key === 'Tab' && scrim) {
      // The question is modal: Tab and Shift+Tab go round Resume and Discard only.
      e.preventDefault();
      const b = [...scrim.querySelectorAll('button')], i = b.indexOf(document.activeElement);
      b[i < 0 ? 0 : (i + (e.shiftKey ? b.length - 1 : 1)) % b.length]?.focus();
      return;
    }
    // The editor is modal: Tab from its last control goes round to its first, Shift+Tab from its first to its last,
    // never to the page hidden under it.
    if (e.key === 'Tab' && !scrim && !mod && !e.altKey) {
      const f = [...root.querySelectorAll('button, input, select, [tabindex]')].filter((x) => x !== root && x.tabIndex >= 0 && !x.disabled && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
      const i = f.indexOf(document.activeElement);
      if (f.length && (e.shiftKey ? i === 0 || (i < 0 && document.activeElement === root) : i === f.length - 1)) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); return; }
    }
    // The tabs are one Tab stop: the arrow keys, Home and End move along them and select as they go.
    const tabKey = e.target.closest?.('[data-ie-tab]');
    if (tabKey && !scrim && !mod && !e.altKey && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const i = TABS.findIndex(([k]) => k === tabKey.dataset.ieTab), n = TABS.length;
      tab = TABS[e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n][0];
      render();
      root.querySelector(`[data-ie-tab="${tab}"]`).focus();
      return;
    }
    // The Filter list is one Tab stop the same way: the arrows, Home and End move one tile and pick it as a press does.
    const tile = e.target.dataset?.ieFilter, i0 = FILTER_ORDER.indexOf(tile);
    if (tile && !scrim && !mod && !e.altKey && (ARROW[e.key] || e.key === 'Home' || e.key === 'End')) {
      e.preventDefault();
      const n = FILTER_ORDER[e.key === 'Home' ? 0 : e.key === 'End' ? FILTER_ORDER.length - 1 : Math.max(0, Math.min(FILTER_ORDER.length - 1, i0 + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1)))];
      rove('filter', toFilter(n), `Filter ${n}`, `[data-ie-filter="${n}"]`);
      return;
    }
    // And the Crop ratios: Up and Down along a column, Left and Right across to the same row of the other.
    const ratio = e.target.dataset?.ieRatio;
    if (ratio && !scrim && !mod && !e.altKey && ARROW[e.key]) {
      e.preventDefault();
      const cols = [CROP_ROWS.filter((r) => r[1] === 11), CROP_ROWS.filter((r) => r[1] !== 11)].map((c) => c.map((r) => r[0]));
      const c = cols[0].includes(ratio) ? 0 : 1, r = cols[c].indexOf(ratio), [ax, ay] = ARROW[e.key];
      const col = ax ? cols[ax > 0 ? 1 : 0] : cols[c], n = col[Math.max(0, Math.min(col.length - 1, r + ay))];
      rove('crop', toRatio(n), `Crop ${n}`, `[data-ie-ratio="${n}"]`);
      return;
    }
    if (e.target === compare && e.key === ' ' && !scrim) { e.preventDefault(); hold(true); return; }
    if (e.target === frame && !scrim && !mod && ARROW[e.key]) { e.preventDefault(); frame.classList.add('is-drag'); nudge(ARROW[e.key], e.shiftKey ? 0.1 : 0.01, e.altKey); return; }
    // An Adjust value box takes the arrows: 1 a press, 10 with Shift, inside its slider's range, one undo step each.
    const field = e.target.dataset?.ieField, refocus = () => panel.querySelector(`[data-ie-field="${field}"]`)?.focus({ preventScroll: true });
    if (field && !scrim && !mod && !e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const i = e.target, n = parseFloat(i.value), from = Number.isNaN(n) ? st.adjust[field] : Math.round(n);
      const v = Math.max(Number(i.dataset.min), Math.min(Number(i.dataset.max), from + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1)));
      i.value = v; // A later change event from this box is then no step of its own
      step((s) => { s.adjust[field] = v; }, field);
      refocus();
      return;
    }
    // + and - zoom about the middle, 0 goes back to fit; the arrows pan while the canvas has the focus.
    if (!scrim && !mod && !e.altKey && tab !== 'crop' && !e.target.matches?.('input[type="text"]')) {
      const by = { '+': 1.25, '=': 1.25, '-': 0.8, _: 0.8 }[e.key];
      if (by) { e.preventDefault(); zoomMid(box.z * by); return; }
      if (e.key === '0') { e.preventDefault(); zoomTo(0, 0, 0); return; }
      if (e.target === canvas && ARROW[e.key] && view.z) { e.preventDefault(); const [ax, ay] = ARROW[e.key], n = e.shiftKey ? 200 : 40; pan(-ax * n, -ay * n); return; }
    }
    // Cmd+Z in a value box with nothing typed in it steps the editor's undo; a box being typed in keeps its own.
    if (mod && !e.altKey && e.code === 'KeyZ' && (!e.target.matches?.('input[type="text"]') || (field && e.target.value === String(st.adjust[field])) || (e.target.dataset?.iePx && e.target.value === pxOf(e.target.dataset.iePx)))) { e.preventDefault(); if (!root.querySelector('.ie-scrim')) pressOn(e.shiftKey ? 'redo' : 'undo'); if (field) refocus(); return; }
    if (!root.contains(e.target) && !mod) e.preventDefault();
  };
  addEventListener('keydown', onKey, true);
  addEventListener('resize', onResize);
  try { render(); root.focus({ preventScroll: true }); } catch { close(); onFail?.(); }
}
