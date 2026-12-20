// Compare on an Image block (ours, inferred: not read on the oracle). With b.compare on and a second picture (b.compareSrc,
// After, from this computer, 20 MB at most) the published page, Preview and the export draw After over the first picture,
// cut at a handle the visitor drags across (down, with b.compareDir 'vertical'); the handle is a slider named Before and
// after, reached by Tab and moved by the arrows, Page Up and Down, Home and End, as the focal point's ring (editor.js).
// Labels Before and After (b.beforeLabel, b.afterLabel; empty hides one) sit in the corners. Both pictures take the
// block's crop: object-fit and the focal point. The canvas draws the handle at the middle, still. A linked or Lightbox
// picture keeps its press and has no Compare.
//
//   .fluid-image-container > div.fe-compare[.is-vertical]  style --at: 50%
//     img.fe-compare-after                 clipped at --at
//     span.fe-compare-label.is-before / .is-after
//     div.fe-compare-handle  role slider, aria-valuenow 0..100
import { bindCompareHint, swingAt, SWING_MS } from './compare-hint.js'; // the first swing, run with the slider

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Where x cuts the box { left, width }, as a whole part of 100. Runs as text on the page, so it names nothing outside itself.
export const splitAt = (rect, x) => (rect.width > 0 ? Math.round(Math.min(100, Math.max(0, ((x - rect.left) / rect.width) * 100))) : 50);

export const compareOn = (b, linked) => !!(b.compare && b.compareSrc && !b.lightbox && !linked);

export const compareLabels = (b) => [b.beforeLabel ?? 'Before', b.afterLabel ?? 'After'];

// The layer over the picture (render.js); focal is the base img's own style attribute, so After crops the same.
export function compareHtml(b, safe, focal = '') {
  if (!compareOn(b, !!safe(b.href))) return '';
  const v = b.compareDir === 'vertical', [before, after] = compareLabels(b);
  return `<div class="fe-compare${v ? ' is-vertical' : ''}" style="--at:50%"><img class="fe-compare-after" src="${esc(b.compareSrc)}" alt="${esc(b.compareAlt)}"${focal}>`
    + (before ? `<span class="fe-compare-label is-before">${esc(before)}</span>` : '') + (after ? `<span class="fe-compare-label is-after">${esc(after)}</span>` : '')
    + `<div class="fe-compare-handle" role="slider" tabindex="0" aria-label="Before and after" aria-orientation="${v ? 'vertical' : 'horizontal'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50%"></div></div>`;
}

// The Content tab's Compare group, under the alt text (block-panel.js); each change is one undo step (editor.js).
export function compareRowsHtml(c) {
  const sw = `<div class="sp-row"><span class="sp-label">Compare</span><label class="sp-switch"><input type="checkbox" aria-label="Compare" data-compare-on${c.compare ? ' checked' : ''}><span aria-hidden="true"></span></label></div>`;
  if (!c.compare) return `<div class="bp-thead"><span>Compare</span></div>${sw}`;
  const field = (key, label, value) => `<div class="bp-field"><span class="bp-flabel">${label}</span><input class="bp-text" type="text" aria-label="${label}" data-compare="${key}" value="${esc(value)}"></div>`;
  const dir = (v, label) => `<button type="button" role="radio" class="bp-mode${(c.compareDir || 'horizontal') === v ? ' is-on' : ''}" aria-checked="${(c.compareDir || 'horizontal') === v}" data-compare-dir="${v}">${label}</button>`;
  const pic = c.compareSrc ? `<div class="bp-compare-pic"><img alt="" src="${esc(c.compareSrc)}"></div>` : '';
  const off = c.lightbox || c.href ? '<p class="bp-help">Compare shows on a picture without a link or Lightbox.</p>' : '';
  return `<div class="bp-thead"><span>Compare</span></div>${sw}${pic}`
    + `<div class="bp-field"><span class="bp-flabel">After picture · 20 MB max</span><button type="button" class="bp-attach" data-compare-add>${c.compareSrc ? 'Replace After' : 'Add After picture'}</button></div>`
    + `<input type="file" accept="image/*" hidden data-compare-file>`
    + field('compareAlt', 'After alt text', c.compareAlt) + field('beforeLabel', 'Before label', c.beforeLabel ?? 'Before') + field('afterLabel', 'After label', c.afterLabel ?? 'After')
    + `<div class="sp-row"><span class="sp-label">Direction</span><span class="sp-ctl"><span class="bp-modes" role="radiogroup" aria-label="Direction" style="margin:0;width:150px">${dir('horizontal', 'Horizontal')}${dir('vertical', 'Vertical')}</span></span></div>${off}`;
}

// Bound once on the document: on the page (IMAGE_COMPARE_SCRIPT, with LIGHTBOX_SCRIPT) and on the canvas (editor.js),
// where live() is Preview. It names nothing outside itself.
export function bindImageCompare(d, live = () => true, at = splitAt) {
  const set = (box, v) => {
    const h = box.querySelector('.fe-compare-handle'), n = Math.round(Math.min(100, Math.max(0, v)));
    box.style.setProperty('--at', `${n}%`);
    h.setAttribute('aria-valuenow', String(n));
    h.setAttribute('aria-valuetext', `${n}%`);
  };
  const pick = (box, e) => {
    const r = box.getBoundingClientRect();
    set(box, box.classList.contains('is-vertical') ? at({ left: r.top, width: r.height }, e.clientY) : at(r, e.clientX));
  };
  d.addEventListener('pointerdown', (e) => {
    const box = e.target.closest?.('.fe-compare');
    if (!box || e.button || !live()) return;
    e.preventDefault();
    box.querySelector('.fe-compare-handle').focus({ preventScroll: true });
    pick(box, e);
    const move = (ev) => pick(box, ev);
    const up = () => { d.removeEventListener('pointermove', move); d.removeEventListener('pointerup', up); d.removeEventListener('pointercancel', up); };
    d.addEventListener('pointermove', move);
    d.addEventListener('pointerup', up);
    d.addEventListener('pointercancel', up);
  });
  d.addEventListener('keydown', (e) => {
    const h = e.target.closest?.('.fe-compare-handle');
    if (!h || !live() || e.metaKey || e.ctrlKey || e.altKey) return;
    const v = Number(h.getAttribute('aria-valuenow')) || 0, s = e.shiftKey ? 10 : 1, down = h.parentElement.classList.contains('is-vertical') ? s : -s;
    const to = { ArrowLeft: v - s, ArrowRight: v + s, ArrowUp: v - down, ArrowDown: v + down, PageDown: v - 10, PageUp: v + 10, Home: 0, End: 100 }[e.key];
    if (to == null) return;
    e.preventDefault();
    e.stopPropagation();
    set(h.parentElement, to);
  });
}
export const IMAGE_COMPARE_SCRIPT = `(${bindImageCompare})(document, undefined, ${splitAt});
(${bindCompareHint})(document, () => true, ${swingAt}, ${SWING_MS});`;
