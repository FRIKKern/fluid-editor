// Spacing guide (ours): while Site Styles' Page Width (Max) or Site Margin is dragged or holds the focus, the canvas
// draws two dashed lines down the page at the content's left and right edges, a label between them with the width they
// make, and for Site Margin the margin's size at each side. The lines follow each change live and go with the focus.
// Like the section grid, they are editor layers over the canvas: never in the model, never published, no presses.
import { presetArrowKey } from './ss-spacing-presets.js';

const CONTROL = '[data-ss-set="space.width"], [data-ss-set="space.margin"]';
const ROOT = 'fe-space-guides';

// The content box the site styles make on a canvas `vw` wide (the --container-width rule in render.js):
// min(width, 100vw - 2 * margin), centered.
export function contentBox(vw, width, margin) {
  const side = (margin * vw) / 100, w = Math.max(0, Math.min(width, vw - 2 * side));
  return { left: (vw - w) / 2, width: w, side };
}

const valueOf = (panel, key) => {
  const el = document.activeElement?.matches?.(`.ss-slide > input[data-ss-set="${key}"]`) ? document.activeElement : panel.querySelector(`.ss-slide > input[type="range"][data-ss-set="${key}"]`);
  if (!el) return null;
  const range = el.parentElement.querySelector('input[type="range"]'), n = parseFloat(el.value);
  return Number.isFinite(n) ? Math.min(Number(range.max), Math.max(Number(range.min), n)) : Number(range.value);
};

export function hideSpacingGuide(doc) { doc?.getElementById(ROOT)?.remove(); }

function draw(doc, panel, key) {
  const width = valueOf(panel, 'space.width'), margin = valueOf(panel, 'space.margin');
  if (width == null || margin == null || !doc?.body) return;
  const vw = doc.defaultView.innerWidth, box = contentBox(vw, width, margin);
  const x0 = Math.round(box.left), x1 = Math.round(box.left + box.width);
  let root = doc.getElementById(ROOT);
  if (!root) {
    root = doc.createElement('div');
    root.id = ROOT;
    root.setAttribute('aria-hidden', 'true');
    root.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;';
    doc.body.append(root);
  }
  const line = (x) => `<div class="fe-space-guide" style="position:absolute;top:0;bottom:0;left:${x}px;width:0;border-left:1px dashed #3e7bfa"></div>`;
  const tag = (cls, x, text) => `<div class="${cls}" style="position:absolute;top:50%;left:${x}px;transform:translate(-50%,-50%);padding:2px 6px;border-radius:3px;background:#3e7bfa;color:#fff;font:500 12px/16px system-ui,sans-serif;white-space:nowrap">${text}</div>`;
  const side = key === 'space.margin' ? `${margin}vw, ${Math.round(box.side)}px` : '';
  root.innerHTML = line(x0) + line(x1) + tag('fe-space-guide-label', (x0 + x1) / 2, `${Math.round(box.width)}px`)
    + (side ? tag('fe-space-guide-side', x0 / 2, side) + tag('fe-space-guide-side', (x1 + vw) / 2, side) : '');
}

// panel: the Site Styles panel; canvas(): the canvas's document now. The panel redraws its rows after a change, so
// after each focus move, change or release the guide is drawn again from the control that holds the focus, or goes.
export function bindSpacingGuide(panel, canvas) {
  const settle = () => setTimeout(() => {
    const on = document.activeElement?.closest?.(CONTROL);
    if (on && panel.contains(on)) draw(canvas(), panel, on.dataset.ssSet); else hideSpacingGuide(canvas());
  });
  panel.addEventListener('focusin', (e) => { if (e.target.closest?.(CONTROL)) draw(canvas(), panel, e.target.dataset.ssSet); });
  panel.addEventListener('pointerdown', (e) => { if (e.target.closest?.(CONTROL)) draw(canvas(), panel, e.target.dataset.ssSet); });
  panel.addEventListener('input', (e) => { if (e.target.closest?.(CONTROL)) draw(canvas(), panel, e.target.dataset.ssSet); });
  panel.addEventListener('focusout', settle);
  panel.addEventListener('change', settle);
  window.addEventListener('pointerup', settle);
  // A spacing preset (ss-spacing-presets.js): the guide shows the new edges for a moment after the press, once the
  // panel has drawn the new values; a slider holding the focus by then keeps it. The arrows move between the tiles.
  let flash = 0;
  panel.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-ss-preset]')) return;
    clearTimeout(flash);
    setTimeout(() => draw(canvas(), panel, 'space.width'));
    flash = setTimeout(() => { if (!document.activeElement?.closest?.(CONTROL)) hideSpacingGuide(canvas()); }, 1200);
  });
  panel.addEventListener('keydown', presetArrowKey);
}
