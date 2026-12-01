// Blend preview in a block's Blend Mode list (ours; not read on the oracle), as Site Styles' pack preview (pack-preview.js):
// pointing at a mode draws the block on the canvas blended that way after a short pause. Only the block's own style
// attribute changes: the model, the undo stack and the published page stay as they are. One preview stands at a time;
// end() puts the block's own mode back.
import { PREVIEW_DELAY } from './pack-preview.js';

// getEl(bid): the block's element on the canvas (.fe-block-<id>, which carries mix-blend-mode, a Text's through
// --tweak-text-block-blend). The inline value with its priority wins over both.
export function blendPreview({ getEl }) {
  let timer = 0, key = null, shown = null; // shown: { el, value, priority }
  function draw(bid, mode) {
    clear();
    const el = getEl(bid);
    if (!el) return;
    shown = { el, value: el.style.getPropertyValue('mix-blend-mode'), priority: el.style.getPropertyPriority('mix-blend-mode') };
    el.style.setProperty('mix-blend-mode', mode, 'important');
  }
  function clear() {
    if (!shown) return;
    const { el, value, priority } = shown;
    if (value) el.style.setProperty('mix-blend-mode', value, priority);
    else el.style.removeProperty('mix-blend-mode');
    if (el.getAttribute('style') === '') el.removeAttribute('style');
    shown = null;
  }
  return {
    // A mode pointed at: it shows after the pause; the same mode again changes nothing.
    hover(bid, mode) {
      const k = `${bid}|${mode}`;
      if (k === key) return;
      clearTimeout(timer);
      key = k;
      timer = setTimeout(() => draw(bid, mode), PREVIEW_DELAY);
    },
    // The pointer left the list, Escape, a pick or a close: the block's own mode.
    end() {
      clearTimeout(timer);
      key = null;
      clear();
    },
    get active() { return !!shown; },
  };
}
