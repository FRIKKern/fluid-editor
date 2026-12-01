// Ours: a Line's Start and End marks (b.lineStart, b.lineEnd): None, Arrow, Open arrow, Dot or Bar, in the line's own ink.
// A mark's size follows the Thickness: an arrow three thicknesses long and wide, never under 8 px. The line is drawn short by
// what the mark covers, so the mark's tip sits at the block's edge; Round ends round the arrow's corners and the bar's.
// No imports: line-style.js imports this.

export const LINE_MARKS = [['none', 'None'], ['arrow', 'Arrow'], ['open', 'Open arrow'], ['dot', 'Dot'], ['bar', 'Bar']];
const KINDS = new Set(LINE_MARKS.map(([v]) => v).filter((v) => v !== 'none'));
const n = (x) => +x.toFixed(2);
const thick = (s) => Math.max(1, Number(s?.thickness) || 1);

export const markSize = (thickness) => Math.max(8, 3 * Math.max(1, Number(thickness) || 1));

// The block's marks, each a kind or null.
export function marksOf(b) {
  return { start: KINDS.has(b?.lineStart) ? b.lineStart : null, end: KINDS.has(b?.lineEnd) ? b.lineEnd : null };
}

const openMiter = (t, round) => {
  const L = markSize(t), H = L / 2;
  return round ? t / 2 : (t / 2) * Math.hypot(L, H) / H;
};
const dotR = (t) => Math.max(3, t);

// How far the line is drawn short at that end: the mark reaches this far past the line's end, to the block's edge.
export function markCut(kind, stroke) {
  const t = thick(stroke), round = stroke?.cap === 'round';
  return KINDS.has(kind) ? n({ arrow: markSize(t), open: openMiter(t, round), dot: dotR(t), bar: t }[kind]) : 0;
}

// The mark's shape with the line's end at 0 and its tip at markCut, pointing +x.
function shape(kind, t, round) {
  const L = markSize(t), H = L / 2;
  if (kind === 'arrow') {
    if (!round) return `<path d="M0 ${-H}L${L} 0L0 ${H}Z" fill="currentColor"/>`;
    // Rounded: the triangle shrunk about its incentre by d, then stroked 2d wide with round joins, so it keeps its size.
    const side = Math.hypot(L, H), r = (L * H) / (H + side), cx = L - (side * L) / (H + side), d = Math.min(t / 2, r / 2), k = (r - d) / r;
    const p = (x, y) => `${n(cx + (x - cx) * k)} ${n(y * k)}`;
    return `<path d="M${p(0, -H)}L${p(L, 0)}L${p(0, H)}Z" fill="currentColor" stroke="currentColor" stroke-width="${n(2 * d)}" stroke-linejoin="round"/>`;
  }
  if (kind === 'open') return `<path d="M${n(-L)} ${n(-H)}L0 0L${n(-L)} ${n(H)}" fill="none" stroke="currentColor" stroke-width="${t}" stroke-linecap="${round ? 'round' : 'butt'}" stroke-linejoin="${round ? 'round' : 'miter'}"/>`;
  if (kind === 'dot') return `<circle cx="0" cy="0" r="${n(dotR(t))}" fill="currentColor"/>`;
  if (kind === 'bar') return `<rect x="0" y="${n(-H)}" width="${t}" height="${L}"${round ? ` rx="${n(t / 2)}"` : ''} fill="currentColor"/>`;
  return '';
}

// One mark at the start (x 0) or the end (x 100%) of the line's svg, a nested svg with its origin on the line's middle.
export function markSvg(kind, at, stroke) {
  if (!KINDS.has(kind)) return '';
  const t = thick(stroke), body = shape(kind, t, stroke?.cap === 'round');
  return `<svg class="fe-line-mark" x="${at === 'start' ? 0 : '100%'}" y="50%" style="overflow:visible">${at === 'start' ? `<g transform="scale(-1 1)">${body}</g>` : body}</svg>`;
}

export const marksSvg = (b, stroke) => { const m = marksOf(b); return markSvg(m.start, 'start', stroke) + markSvg(m.end, 'end', stroke); };

// The Start and End rows of the Line's Design tab, under Ends: each choice a small picture of a line with that mark, named in full.
function icon(kind, at) {
  const s = { thickness: 2 }, c = markCut(kind, s), x = at === 'start' ? 2 + c : 2;
  return `<svg width="24" height="14" aria-hidden="true" style="overflow:visible"><svg x="${x}" y="0" width="${n(20 - c)}" height="14" style="overflow:visible"><line x1="0" y1="7" x2="100%" y2="7" stroke="currentColor" stroke-width="2"/>${markSvg(kind, at, s)}</svg></svg>`;
}
export function marksRowsHtml(c) {
  const row = (label, key, at) => {
    const cur = KINDS.has(c[key]) ? c[key] : 'none';
    return `<div class="sp-row"><span class="sp-label">${label}</span><span class="sp-ctl" role="radiogroup" aria-label="${label}">${LINE_MARKS.map(([v, l]) => `<button type="button" role="radio" class="sp-seg${cur === v ? ' is-on' : ''}" aria-checked="${cur === v}" tabindex="${cur === v ? 0 : -1}" data-line-set="${key}" data-v="${v}" aria-label="${l}" title="${l}">${icon(v, at)}</button>`).join('')}</span></div>`;
  };
  return row('Start', 'lineStart', 'start') + row('End', 'lineEnd', 'end');
}
