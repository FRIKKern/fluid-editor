// A Line block's end marks (b.lineStart, b.lineEnd): None, Arrow, Open arrow, Dot or Bar, in the line's ink; ours, not read on the oracle.
// Each mark is its own small svg beside the line; its width is how much it takes off the line, so its tip sits at the block's edge.
// Drawn for the end, mirrored for the start; Rotate turns the whole block, marks and all.

export const LINE_MARKS = [['none', 'None'], ['arrow', 'Arrow'], ['open', 'Open arrow'], ['dot', 'Dot'], ['bar', 'Bar']];

// An arrow is three thicknesses long and wide, never under 8 px.
export function markSize(thickness) {
  return Math.max(8, 3 * Math.max(1, Number(thickness) || 1));
}

const n = (v) => +v.toFixed(2);

// A filled triangle, tip at x = len. With Round ends its corners round: the triangle shrinks about its incentre by half a thickness
// and a round-joined stroke of one thickness gives the size back.
function arrow(L, t, round) {
  const pts = [[0, -L / 2], [L, 0], [0, L / 2]];
  if (!round) return `<path d="M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z" fill="currentColor"/>`;
  const r = L / (1 + Math.sqrt(5)), k = (r - t / 2) / r;
  const p = pts.map(([x, y]) => [r + k * (x - r), k * y]);
  return `<path d="M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z" fill="currentColor" stroke="currentColor" stroke-width="${t}" stroke-linejoin="round"/>`;
}

// One mark as an svg of the line's height, overflowing above and below; '' for none.
// at: 'start' or 'end'; stroke: { thickness, cap } as lineStroke gives.
export function markSvg(kind, at, stroke) {
  const t = Math.max(1, Number(stroke?.thickness) || 1), round = stroke?.cap === 'round', L = markSize(t);
  let len, body;
  if (kind === 'arrow') { len = L; body = arrow(L, t, round); }
  else if (kind === 'open') {
    // The chevron's joint sits back from the edge by its own join, so the drawn tip meets the edge; the line runs under it.
    len = t;
    const tip = len - (round ? t / 2 : t * Math.sqrt(5) / 2);
    body = `<path d="M${n(len - L)} ${n(-L / 2)}L${n(tip)} 0L${n(len - L)} ${n(L / 2)}" fill="none" stroke="currentColor" stroke-width="${t}" stroke-linejoin="${round ? 'round' : 'miter'}" stroke-linecap="${round ? 'round' : 'butt'}"/>`;
  } else if (kind === 'dot') {
    const r = Math.max(3, t);
    len = 2 * r; body = `<circle cx="${n(r)}" cy="0" r="${n(r)}" fill="currentColor"/>`;
  } else if (kind === 'bar') {
    len = t; body = `<rect x="0" y="${n(-L / 2)}" width="${t}" height="${L}"${round ? ` rx="${n(t / 2)}"` : ''} fill="currentColor"/>`;
  } else return '';
  const turn = at === 'start' ? `matrix(-1 0 0 1 ${n(len)} ${n(t / 2)})` : `translate(0 ${n(t / 2)})`;
  return `<svg class="fe-line-mark" aria-hidden="true" width="${n(len)}" height="${t}" style="display:block;flex:none;overflow:visible"><g transform="${turn}">${body}</g></svg>`;
}
