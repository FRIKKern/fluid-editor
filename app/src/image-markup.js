// Edit image's Markup tab (ours, not read on the oracle): Pen, Arrow, Box, Circle, Text and Blur box (image-redact.js)
// marks on the picture, drawn above Adjust and Filter and into the saved picture. A mark lives in st.marks in the
// picture's own pixels, before any turn or flip, so it moves and turns with Crop; each is one undo step. drawMarks is
// pure on a 2D context set to those pixels.
import { canPickColor } from './site-palette.js';
import { BLUR_TOOL, redactInto } from './image-redact.js';

const svg = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const MARKUP_ICON = '<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>';
export const TOOLS = [
  ['pen', 'Pen', MARKUP_ICON], ['arrow', 'Arrow', '<path d="M5 19L19 5M10 5h9v9"/>'], ['box', 'Box', '<rect x="4" y="6" width="16" height="12"/>'],
  ['circle', 'Circle', '<circle cx="12" cy="12" r="8"/>'], ['text', 'Text', '<path d="M5 6h14M12 6v13"/>'], BLUR_TOOL,
];
export const WIDTH = [2, 24];
// The palette's five, light to dark as Edit Palette shows them, from the site's ten hsl values (VARS order); none, the base palette's.
const BASE = ['0,0%,100%', '0,0%,0%', '3.87,70.45%,82.75%', '42.55,100%,67.65%', '273.06,90.18%,68.04%'];
export const inksOf = (vars) => [0, 3, 2, 4, 1].map((i) => `hsl(${(vars || BASE)[i]})`);
// Text size in css px for a width.
export const textSize = (w) => 12 + w * 2;

// Shift on Arrow keeps it to steps of 45 degrees; on Box, Circle and Blur box, square. Points in screen px.
export function constrain(k, [x0, y0], [x1, y1]) {
  const dx = x1 - x0, dy = y1 - y0;
  if (k === 'arrow') { const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), r = Math.hypot(dx, dy); return [x0 + r * Math.cos(a), y0 + r * Math.sin(a)]; }
  const s = Math.max(Math.abs(dx), Math.abs(dy));
  return [x0 + (dx < 0 ? -s : s), y0 + (dy < 0 ? -s : s)];
}
// A dragged shape from screen point a to b, in picture pixels: an arrow is its two ends; a box or circle its middle
// and the ends of its two half axes, so it keeps the shape it was drawn with under any turn or straighten.
export function shapeOf(k, a, b, toPic) {
  if (k === 'arrow') return [toPic(...a), toPic(...b)];
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  return [toPic(mx, my), toPic(b[0], my), toPic(mx, b[1])];
}

// Pen: smoothed by curves through the middles of its points.
function pen(g, p) {
  g.moveTo(...p[0]);
  for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  g.lineTo(...p.at(-1));
}
function arrow(g, [x0, y0], [x1, y1], w) {
  const a = Math.atan2(y1 - y0, x1 - x0), h = w * 4;
  g.moveTo(x0, y0); g.lineTo(x1, y1);
  g.moveTo(x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)); g.lineTo(x1, y1); g.lineTo(x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45));
}
const frame = (g, [[ox, oy], [ax, ay], [bx, by]]) => g.transform(ax - ox, ay - oy, bx - ox, by - oy, ox, oy);
export function drawMarks(g, marks) {
  for (const m of marks || []) {
    if (m.k === 'blur') { redactInto(g, m); continue; } // its own pixels, no ink
    g.save();
    g.strokeStyle = g.fillStyle = m.c; g.lineWidth = m.w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    if (m.k === 'text') {
      // Its frame is one screen px across and down where it was typed, so the words keep the size and slant they were typed at.
      frame(g, m.p); g.font = `${m.f}px sans-serif`; g.textBaseline = 'top'; g.fillText(m.s, 0, 0);
    } else {
      if (m.k === 'pen') pen(g, m.p);
      else if (m.k === 'arrow') arrow(g, m.p[0], m.p[1], m.w);
      else { g.save(); frame(g, m.p); if (m.k === 'box') g.rect(-1, -1, 2, 2); else g.arc(0, 0, 1, 0, 2 * Math.PI); g.restore(); }
      g.stroke(); // stroked outside the frame, so the line keeps its width
    }
    g.restore();
  }
}

// The tab's panel: the tools in a column, the five colours and the eyedropper (off on Blur box, which has no colour), then the width.
export function markupPanelHtml(ui, inks) {
  const list = inks.includes(ui.c) ? inks : [...inks, ui.c], [lo, hi] = WIDTH, at = ((ui.w - lo) / (hi - lo)) * 100, off = ui.tool === 'blur' ? ' disabled' : '';
  const sw = (c, i) => `<button type="button" aria-label="Color ${c}" aria-pressed="${ui.c === c}" data-ie-ink="${c}"${off} style="position:absolute;left:${22 + 36 * i}px;top:422px;width:28px;height:28px;padding:0;border:1px solid #c4c4c4;border-radius:50%;background:${c};box-shadow:${ui.c === c ? '0 0 0 2px #fff,0 0 0 4px #0e0e0e' : 'none'}"></button>`;
  const eye = canPickColor() ? `<button type="button" aria-label="Pick a color from the screen" title="Pick a color from the screen" data-ie-eye${off} style="position:absolute;left:${22 + 36 * list.length}px;top:422px;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:#f0f0f0;display:grid;place-items:center">${svg('<path d="M14.5 6.5l3 3M4 20l1.5-.5L16 9l-1-1L4.5 18.5zM15 5l1.8-1.8a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3L18 8"/>')}</button>` : '';
  return TOOLS.map(([k, n, d], i) => `<button type="button" class="ie-opt has-icon${ui.tool === k ? ' is-on' : ''}" style="left:11px;top:${130 + 48 * i}px;height:44px" aria-pressed="${ui.tool === k}" data-ie-tool="${k}">${svg(d)}<span>${n}</span></button>`).join('')
    + `<div role="group" aria-label="Markup color"${off ? ' aria-disabled="true" style="opacity:.4"' : ''}>${list.map(sw).join('')}${eye}</div>`
    + `<div style="position:absolute;left:22px;top:478px;width:276px;display:flex;justify-content:space-between;line-height:20px"><span>Width</span><output>${ui.w} px</output></div>`
    + `<input type="range" class="ie-range" aria-label="Width" data-ie-width min="${lo}" max="${hi}" step="1" value="${ui.w}" style="position:absolute;left:22px;top:494px;width:276px;--from:0%;--to:${at}%">`;
}
