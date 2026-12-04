// A Chart series' own colour (ours, not on the oracle). chartColors keeps one colour per series name, so a colour moves
// with its series when the series is moved, sorted or swapped, or another one is removed. A series without its own takes
// the Color Palette's colours in order, as before, so a palette change still recolours it. The names are the series'
// headers, or the rows' labels where the rows take the colours: a Pie's slices and a flipped chart's bars and lines.
// Pure: no imports, so render.js and dialogs.js can both read it.
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

export const isSeriesColor = (v) => typeof v === 'string' && HEX.test(v);
export const rowsColored = (c) => c.type === 'Pie Chart' || !!c.flip;
export const seriesNames = (c) => (rowsColored(c) ? c.data.slice(1).map((r) => r[0]) : c.data[0].slice(1)).map((n) => String(n ?? ''));
// The k-th series' own colour, or null. Only a hex colour is kept, so a stored value never leaves its attribute.
export const ownColor = (c, k) => {
  const name = seriesNames(c)[k], m = c.colors || {};
  return name != null && Object.hasOwn(m, name) && isSeriesColor(m[name]) ? m[name] : null;
};
export const seriesColor = (c, k, pal) => ownColor(c, k) || pal[k % pal.length];

// The colours with one series' set (hex) or given back to the palette (null); the same object when nothing changes.
export const setSeriesColor = (colors = {}, name, hex) => {
  if (hex ? colors[name] === hex && Object.hasOwn(colors, name) : !Object.hasOwn(colors, name)) return colors;
  return Object.fromEntries([...Object.entries(colors).filter(([n]) => n !== name), ...(hex ? [[name, hex]] : [])]);
};
// A series renamed keeps its colour under its new name.
export const renameColors = (colors, from, to) => (!colors || from === to || !Object.hasOwn(colors, from) ? colors
  : Object.fromEntries(Object.entries(colors).filter(([n]) => n !== to).map(([n, v]) => [n === from ? to : n, v])));
// A typed change to cell [r, k]: a series' header or a row's label renames its colour, any other cell leaves them.
export const colorsAfterEdit = (c, r, k, value) => ((r === 0) !== (k === 0) ? renameColors(c.colors, String(c.data[r]?.[k] ?? ''), value) : c.colors);

// '#abc', '#aabbcc' or 'rgb(r, g, b)' as '#AABBCC' (the Hex box's text); anything else as ''.
export const cssHex = (css) => {
  const s = String(css || '').trim();
  if (isSeriesColor(s)) return `#${(s.length === 4 ? s.slice(1).replace(/./g, '$&$&') : s.slice(1)).toUpperCase()}`;
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
  return m ? `#${m.slice(1, 4).map((v) => Math.min(255, Number(v)).toString(16).padStart(2, '0')).join('').toUpperCase()}` : '';
};

// The swatch in Chart Data at a series' header (or a row's label), in the colour its marks are drawn in; k is its place.
export const swatchHtml = (color, name, k, top, left) => `<button type="button" class="dl-series-sw" style="top:${top}px;left:${left}px;background:${color}" data-dl-color="${k}" aria-haspopup="dialog" aria-label="${esc(`Color for ${name || `Series ${k + 1}`}`)}"></button>`;
