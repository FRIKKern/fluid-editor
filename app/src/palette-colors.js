import { hexToRgb, hslToRgb } from './color-math.js';

const clamp = (n, max) => Math.min(max, Math.max(0, n));
const COMPONENT = /^([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?$/i;
const HUE_SCALE = { '': 1, deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };

function component(token) {
  const m = COMPONENT.exec(token);
  if (!m || !Number.isFinite(Number(m[1]))) return null;
  return { n: Number(m[1]), unit: m[2]?.toLowerCase() || '' };
}

function hslParts([h, s, l]) {
  if (!h || !Object.hasOwn(HUE_SCALE, h.unit) || s?.unit !== '%' || l?.unit !== '%') return null;
  const scale = HUE_SCALE[h.unit], degrees = (h.n % (360 / scale)) * scale;
  return [degrees < 0 ? degrees + 360 : degrees, clamp(s.n, 100), clamp(l.n, 100)];
}

// The same parts as s.split(/\s*<sep>\s*/), read once: the regex tries \s* from every space before it finds no <sep>,
// so a long run of spaces between two values took time that grew with its square. \s and trim() drop the same spaces.
const splitTrim = (s, sep) => {
  const parts = s.split(sep), last = parts.length - 1;
  return parts.map((p, i) => (i && i < last ? p.trim() : i ? p.trimStart() : i < last ? p.trimEnd() : p));
};

export const formatPaletteHsl = ([h, s, l]) => `${h},${s}%,${l}%`;
export const paletteHslParts = (value) => {
  const parts = typeof value === 'string' ? splitTrim(value.trim(), ',') : [];
  return parts.length === 3 ? hslParts(parts.map(component)) : null;
};

// Palette roles are opaque. Read the colour channels and validate any supplied alpha.
export function paletteRgb(token) {
  const hex = /^(?:(#[\da-f]{6})(?:[\da-f]{2})?|(#[\da-f]{3})[\da-f]?)$/i.exec(token);
  if (hex) return hexToRgb(hex[1] || hex[2]);

  const fn = /^(rgb|hsl)a?\(([^()]*)\)$/i.exec(token);
  if (!fn) return null;
  const body = fn[2].trim(), comma = body.includes(',');
  const groups = splitTrim(body, comma ? ',' : '/');
  const channels = comma ? groups.slice(0, 3) : groups[0].split(/\s+/);
  const alphaAt = comma ? 3 : 1;
  if (channels.length !== 3 || groups.length > alphaAt + 1) return null;
  if (groups.length > alphaAt) {
    const alpha = component(groups[alphaAt]);
    if (!alpha || (alpha.unit !== '' && alpha.unit !== '%')) return null;
  }
  const parts = channels.map(component);
  if (fn[1].toLowerCase() === 'hsl') {
    const hsl = hslParts(parts);
    return hsl && hslToRgb(formatPaletteHsl(hsl));
  }
  if (parts.some((c) => !c || (c.unit !== '' && c.unit !== '%')) || (comma && parts.some((c) => c.unit !== parts[0].unit))) return null;
  return parts.map(({ n, unit }) => Math.round(unit === '%' ? (clamp(n, 100) / 100) * 255 : clamp(n, 255)));
}
