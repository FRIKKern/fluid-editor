// A series' swatch in Chart Data (chart-colors.js) opens a colour popup under it, with what a block's colour popup offers:
// the Recent row (color-recent.js), the site palette's colours, a Hex box and, when the series has its own colour, Reset,
// which gives the series back to the Color Palette. A pick is one undo step and closes the popup, the focus back on the
// swatch; Escape (close(), from the editor's own Escape), a second press on the swatch or a press elsewhere closes it as it was.
import { addRecentColor, recentRowHtml } from './color-recent.js';
import { cssHex, ownColor, seriesColor, seriesNames, setSeriesColor } from './chart-colors.js';
import { CHART_PALETTES } from './dialogs.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const W = 232;

export const seriesColorPopHtml = (name, own, now, swatches) => `<div class="dl-cc-pop" role="dialog" aria-label="${esc(`Color for ${name}`)}" style="width:${W}px">`
  + recentRowHtml('dl-cc-recent')
  + `<div class="dl-cc-sw" role="group" aria-label="Site colors">${swatches.map(([label, hex]) => `<button type="button" class="dl-cc-pick${hex === now ? ' is-on' : ''}" data-cc-pick="${hex}" aria-pressed="${hex === now}" aria-label="${esc(`${label} ${hex}`)}" title="${hex}" style="background:${hex}"></button>`).join('')}</div>`
  + `<label class="dl-cc-hex"><span>Hex</span><input type="text" aria-label="Hex" data-cc-hex value="${now}" maxlength="7" spellcheck="false" autocomplete="off"></label>`
  + (own ? '<button type="button" class="dl-cc-reset" data-cc-reset>Reset</button>' : '')
  + '</div>';

// read(): the open chart (chartOf) or null; write(colors): stores chartColors as one
// undo step; swatches(): the site palette as [[name, '#RRGGBB']].
export function bindChartSeriesColors(dialogEl, read, write, swatches) {
  let open = null;
  const live = () => { if (open && !open.pop.isConnected) open = null; return open; };
  const swatchAt = (k) => dialogEl.querySelector(`[data-dl-color="${k}"]`);
  const close = (back = true) => {
    if (!live()) return false;
    const { k, pop } = open;
    open = null;
    pop.remove();
    swatchAt(k)?.setAttribute('aria-expanded', 'false');
    if (back) swatchAt(k)?.focus({ preventScroll: true });
    return true;
  };
  const start = (sw, k) => {
    const c = read(), name = c && seriesNames(c)[k];
    if (name == null) return;
    const own = ownColor(c, k), now = cssHex(seriesColor(c, k, CHART_PALETTES[c.palette] || CHART_PALETTES.Grayscale));
    dialogEl.insertAdjacentHTML('beforeend', seriesColorPopHtml(name || `Series ${k + 1}`, own, now, swatches()));
    const pop = dialogEl.lastElementChild, r = sw.getBoundingClientRect(), d = dialogEl.getBoundingClientRect();
    pop.style.top = `${r.bottom - d.top + dialogEl.scrollTop + 6}px`;
    pop.style.left = `${Math.max(8, Math.min(r.left - d.left - 8, dialogEl.clientWidth - W - 8))}px`;
    open = { k, name, now, pop };
    sw.setAttribute('aria-expanded', 'true');
    const hex = pop.querySelector('[data-cc-hex]');
    hex.focus({ preventScroll: true }); hex.select();
  };
  // hex '#RRGGBB' sets the series' colour, null gives it back to the palette.
  const pick = (hex) => {
    const c = read(), { k, name } = open;
    close(false);
    if (hex) addRecentColor(hex);
    const next = c && setSeriesColor(c.colors, name, hex);
    if (next && next !== c.colors) write(next);
    swatchAt(k)?.focus({ preventScroll: true });
  };
  dialogEl.addEventListener('mousedown', (e) => { if (e.target.closest?.('.dl-cc-pop') && !e.target.matches('input')) e.preventDefault(); });
  dialogEl.addEventListener('click', (e) => {
    const sw = e.target.closest?.('[data-dl-color]');
    if (sw) { const k = Number(sw.dataset.dlColor), was = live()?.k; close(false); if (was !== k) start(sw, k); return; }
    if (!live()) return;
    const p = e.target.closest('[data-cc-pick], [data-recent-color]');
    if (p) { pick(cssHex(p.dataset.ccPick || p.dataset.recentColor)); return; }
    if (e.target.closest('[data-cc-reset]')) { pick(null); return; }
    if (!e.target.closest('.dl-cc-pop')) close(false);
  });
  // The Hex box takes '#RRGGBB', '#RGB' or the same without the '#' on Enter; anything else is marked invalid and changes nothing.
  const typed = (input) => {
    const v = input.value.trim(), hex = cssHex(v.startsWith('#') ? v : `#${v}`);
    if (!hex) { input.setAttribute('aria-invalid', 'true'); return; }
    if (hex === open.now) close(); else pick(hex); // the colour it already has stays as it is, own or the palette's
  };
  dialogEl.addEventListener('keydown', (e) => {
    if (!live() || !e.target.matches?.('[data-cc-hex]') || e.key !== 'Enter') return;
    e.preventDefault(); e.stopPropagation();
    typed(e.target);
  });
  dialogEl.addEventListener('input', (e) => { if (e.target.matches?.('[data-cc-hex]')) e.target.removeAttribute('aria-invalid'); });
  dialogEl.addEventListener('focusout', (e) => {
    const to = e.relatedTarget;
    if (!live() || !to || open.pop.contains(to) || to === swatchAt(open.k)) return;
    close(false);
  });
  return { close };
}
