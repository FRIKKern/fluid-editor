// Copy Properties > Design and Paste Properties > Design (ours, not read on the oracle): one block's Background (colour or
// theme colour), Stroke (width, colour, style), Corners and Drop Shadow go onto others. A Shape keeps its colour and corners
// on the block (b.color, b.gradient, b.corners, b.radius), the rest in desktop's Design values (d.background, d.bgColor,
// d.corner, d.corners); the clip holds them in one form so either kind can take the other's. Drop Shadow is a Shape's row
// alone. Kinds whose Design tab has none of these rows are left out (takesDesign). Pure: the editor commits the step.
export const STROKE_KEYS = ['stroke', 'strokeSize', 'strokePx', 'strokeColor'];
export const SHADOW_KEYS = ['shadow', 'shadowX', 'shadowY', 'shadowBlur', 'shadowColor'];
export const DESIGN_KEYS = ['background', 'bgColor', 'bgClear', ...STROKE_KEYS, 'corner', 'corners', ...SHADOW_KEYS];

// Button, Image, Line, Code, Embed and Form: their Design tab has no Background, Stroke or Corner rows (block-panel.js).
const LEFT_OUT = new Set(['button', 'image', 'line', 'code', 'embed', 'form']);
export const takesDesign = (b) => !!b && !b.standin && !LEFT_OUT.has(b.type);

const pick = (d, keys) => Object.fromEntries(keys.filter((k) => k in d).map((k) => [k, structuredClone(d[k])]));

// bg: false (no background), or { color } where '' is the theme's colour and 'transparent' a cleared fill.
export function copyDesign(b) {
  const d = b.design || {}, shape = b.type === 'shape';
  const stroke = pick(d, STROKE_KEYS);
  // A stroke with no size is the kind's own default, M on a Shape and S elsewhere: kept as that size, so it looks the same.
  if (stroke.stroke && !stroke.strokeSize && stroke.strokePx == null) stroke.strokeSize = shape ? 'M' : 'S';
  if (shape) {
    return {
      bg: { color: b.color || b.fill || '' }, gradient: b.gradient ? structuredClone(b.gradient) : null,
      corners: b.corners ? [...b.corners] : null, corner: b.corners ? 0 : parseFloat(b.radius) || 0,
      stroke, shadow: pick(d, SHADOW_KEYS),
    };
  }
  return {
    bg: d.background ? { color: d.bgClear ? 'transparent' : d.bgColor || '' } : false, gradient: null,
    corners: d.corners ? [...d.corners] : null, corner: d.corners ? 0 : d.corner || 0,
    stroke, shadow: pick(d, SHADOW_KEYS),
  };
}

// Puts the clip on b; false when b's kind is left out. Other values (transforms, padding, blend, blur) stay.
export function pasteDesign(b, clip) {
  if (!takesDesign(b) || !clip) return false;
  const shape = b.type === 'shape', d = { ...(b.design || {}) };
  for (const k of STROKE_KEYS) delete d[k];
  Object.assign(d, structuredClone(clip.stroke));
  if (shape) {
    // A Shape always has a fill: a clip from a block with no background leaves its colour.
    if (clip.bg) {
      delete b.color; delete b.fill; delete b.gradient;
      if (clip.bg.color && clip.bg.color !== 'transparent') b.color = clip.bg.color;
      if (clip.gradient) b.gradient = structuredClone(clip.gradient);
    }
    delete b.corners; delete b.radius;
    if (clip.corners) b.corners = [...clip.corners]; else if (clip.corner) b.radius = `${clip.corner}px`;
    for (const k of SHADOW_KEYS) delete d[k];
    Object.assign(d, structuredClone(clip.shadow));
  } else {
    delete d.background; delete d.bgColor; delete d.bgClear;
    if (clip.bg) {
      d.background = 1;
      if (clip.bg.color === 'transparent') d.bgClear = 1; else if (clip.bg.color) d.bgColor = clip.bg.color;
    }
    delete d.corner; delete d.corners;
    if (clip.corners) d.corners = [...clip.corners]; else if (clip.corner) d.corner = clip.corner;
  }
  if (Object.keys(d).length) b.design = d; else delete b.design;
  return true;
}

// The note after a paste: how many of the blocks took it.
export const designNote = (took, of) => (of === 1 ? (took ? 'Design pasted' : 'This block has no Design rows to paste on') : `Design pasted on ${took} of ${of} blocks`);
// Cmd+Alt+Shift+V (Ctrl off a Mac): Paste Properties > Design on every block of the selection. e.code, as Option changes e.key.
export const isDesignPasteKey = (e) => (e.metaKey || e.ctrlKey) && e.altKey && e.shiftKey && e.code === 'KeyV';
