// A Chart series' own colour (ours, not on the oracle): picked from the swatch in its Data header, kept by the series' name in
// the block's chartColors ({ name: '#RRGGBB' }), so it moves with its series when the series is moved, sorted or swapped.
// A series without one takes the Color Palette's colour at its place, as before. A Pie's slices, and a flipped chart's
// marks, are the rows, so there the rows' labels name the colours.
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

// The names the chart's colours go by, in mark order: the rows' labels on a Pie or a flipped chart, else the series' names.
export const colorKeys = (c) => (c.flip || c.type === 'Pie Chart' ? c.data.slice(1).map((r) => r[0] || '') : c.data[0].slice(1));

// The colour of the k-th series (or row, by names): its own, else the palette's in order. Only a hex colour counts as its own,
// as it is written into the published page's markup.
const HEX = /^#(?:[0-9a-f]{3}){1,2}$/i;
export function seriesColor(c, k, pal, names = c.data[0].slice(1)) {
  const own = c.colors && Object.hasOwn(c.colors, names[k] ?? '') ? c.colors[names[k] ?? ''] : null;
  return typeof own === 'string' && HEX.test(own) ? own : pal[k % pal.length];
}

// A series renamed takes its colour with it; a name with no colour leaves the colours as they are.
export function renameColors(colors, from, to) {
  if (!colors || from === to || !Object.hasOwn(colors, from)) return colors;
  const out = {};
  for (const [k, v] of Object.entries(colors)) if (k !== from) out[k] = v;
  out[to] = colors[from];
  return out;
}

// The swatch in a series' header (or a row's label cell): its colour now; a press opens the colour popup (editor.js).
export const swatchHtml = (color, name, style = '') => `<button type="button" class="dl-swatch" style="${style}background:${esc(color)}" data-dl-swatch="${esc(name)}" aria-haspopup="dialog" aria-label="${esc(`Color for ${name || 'unnamed'}`)}"></button>`;
