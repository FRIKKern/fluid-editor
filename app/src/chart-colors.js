// A Chart series' own colour (ours, not read on the oracle). The block keeps chartColors, a colour per series name, picked
// from the swatch in the series' Data header (a Pie's or a flipped chart's colours go by row, so its swatches sit in the row
// labels). A series without one takes the palette's colour in order, so a palette change still recolours it. Kept by name,
// a colour moves with its series when the grid is moved, sorted or swapped, and goes when the series does.
const COLOR = /^(#[\da-f]{3,8}|rgba?\(\s*[\d.]+%?\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(,\s*[\d.]+%?\s*)?\))$/i;
const own = (colors, name) => (colors && Object.hasOwn(colors, name) && COLOR.test(String(colors[name])) ? colors[name] : null);

// The names the chart's colours go by: the rows' labels on a Pie or a flipped chart, else the series' names.
export const seriesNames = (c) => (c.flip || c.type === 'Pie Chart' ? c.data.slice(1).map((r) => r[0] || '') : c.data[0].slice(1).map((n) => n || ''));
// The colour of series k: its own, else the palette's kth, going round.
export const seriesColor = (c, k, pal) => own(c.colors, seriesNames(c)[k]) || pal[k % pal.length];
// A series renamed in its header (or a row in its label) keeps its colour under the new name.
export const renameColors = (colors, from, to) => {
  if (!own(colors, from) || from === to) return colors;
  const { [from]: v, ...rest } = colors;
  return { ...rest, [to]: v };
};
// One series' colour set (css) or given back to the palette (null); null when none is left.
export const withColor = (colors, name, css) => {
  const out = { ...(colors || {}) };
  if (css) out[name] = css; else delete out[name];
  return Object.keys(out).length ? out : null;
};
// Only the colours whose name is still in the grid, as a series or a row; null when none is left.
export const keepColors = (colors, data) => {
  if (!colors) return null;
  const names = new Set([...(data[0] || []).slice(1), ...data.slice(1).map((r) => r[0])].map((n) => n || ''));
  const out = Object.fromEntries(Object.entries(colors).filter(([n]) => names.has(n)));
  return Object.keys(out).length ? out : null;
};
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
// The swatch in a header or label cell, at (x, y) in the grid: a press opens the block colour popup for that name.
export const swatchHtml = (color, name, x = 0, y = 0) => `<button type="button" class="dl-color" style="top:${y + 16}px;left:${x + 11}px;background:${esc(color)}" data-dl-color="${esc(name)}" aria-label="${esc(`Color of ${name || 'series'}`)}"></button>`;
