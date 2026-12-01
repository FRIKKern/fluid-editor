// Ours: the marks a Line can end in (b.lineStart, b.lineEnd): an arrowhead, an open arrow, a dot or a bar, in the line's ink.
// A mark's size follows the Thickness (three thicknesses, never under 8px); the line is drawn short by the mark's length
// (markLen), so the mark's tip sits at the block's edge. Round ends round the marks' corners. Drawn inside the line's svg,
// they turn with it when the block is rotated.

export const LINE_MARKS = [['none', 'None'], ['arrow', 'Arrow'], ['open', 'Open arrow'], ['dot', 'Dot'], ['bar', 'Bar']];
const KINDS = new Set(LINE_MARKS.map(([k]) => k).filter((k) => k !== 'none'));
const n = (x) => +x.toFixed(2);

// How long and how wide an arrow is for a line this thick.
export const markSize = (thickness) => Math.max(8, 3 * Math.max(1, Number(thickness) || 1));

// How far the line stops short of the block's edge for this mark: an arrow its length, an open arrow past its tip's
// corner (the line runs into the tip), a dot its radius (the line runs into its middle), a bar its thickness; none 0.
export function markLen(kind, thickness, round = false) {
  if (!KINDS.has(kind)) return 0;
  const t = Math.max(1, Number(thickness) || 1);
  if (kind === 'arrow') return markSize(t);
  if (kind === 'open') return n(round ? t / 2 : (t * Math.sqrt(5)) / 2);
  if (kind === 'dot') return n(markSize(t) / 3);
  return t;
}

// One mark as svg, drawn from where the line stops (x 0) out to the block's edge: left at 'start', right at 'end'
// (a nested svg at x 100%). stroke is the Line's lineStroke: its thickness and cap. An unknown or 'none' kind draws nothing.
export function markSvg(kind, at, stroke = {}) {
  if (!KINDS.has(kind)) return '';
  const t = Math.max(1, Number(stroke.thickness) || 1), round = stroke.cap === 'round', c = t / 2, L = markSize(t);
  const d = at === 'start' ? -1 : 1, ink = 'fill="currentColor"', join = round ? ' stroke="currentColor" stroke-linejoin="round"' : '';
  let shape;
  if (kind === 'arrow') {
    const tip = n(d * (L - (round ? c : 0))), h = L / 2 - (round ? c : 0);
    shape = `<path d="M0 ${n(c - h)}L${tip} ${n(c)}L0 ${n(c + h)}Z" ${ink}${round ? ` stroke-width="${t}"` : ''}${join}/>`;
  } else if (kind === 'open') {
    const back = n(-d * L), h = L / 2 - (round ? c : 0);
    shape = `<path d="M${back} ${n(c - h)}L0 ${n(c)}L${back} ${n(c + h)}" fill="none" stroke="currentColor" stroke-width="${t}" stroke-linecap="${round ? 'round' : 'butt'}" stroke-linejoin="${round ? 'round' : 'miter'}"/>`;
  } else if (kind === 'dot') {
    shape = `<circle cx="0" cy="${n(c)}" r="${markLen('dot', t)}" ${ink}/>`;
  } else {
    shape = `<rect x="${d > 0 ? 0 : -t}" y="${n(c - L / 2)}" width="${t}" height="${L}"${round ? ` rx="${n(c)}"` : ''} ${ink}/>`;
  }
  return `<svg class="fe-line-mark" x="${d > 0 ? '100%' : 0}" overflow="visible" aria-hidden="true">${shape}</svg>`;
}
