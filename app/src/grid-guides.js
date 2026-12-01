// Show Grid's guides (ours, not read on the oracle): with Show Grid on, a press on a section's column number pins a thin
// dashed guide down that column's left line, a press on a row number one along that row's top line. The same press takes
// it away, Alt+press clears all of the section's guides. A dragged or resized block whose edge sits on a guide turns it
// solid. Guides never move blocks (the grid stays the only snap). Kept in the section (s.guides) so Duplicate Section and
// Save Section carry them; render.js never reads them, so the published page has none.

// guide: { axis: 'col' | 'row', n }. Column n's left line is grid line n + 1 (track 1 is the left margin); row n's top is line n.
const line = (g) => (g.axis === 'col' ? g.n + 1 : g.n);

// The guides an area ([row1, col1, row2, col2] in grid lines) has an edge on.
export function onGuide(area, guides) {
  if (!area || !guides?.length) return [];
  return guides.filter((g) => (g.axis === 'col' ? [area[1], area[3]] : [area[0], area[2]]).includes(line(g)));
}

// The section's guides after a press on number n of axis: added, or taken away when it was there; alt clears them all.
export function pressGuide(guides = [], axis, n, alt = false) {
  if (alt) return [];
  const had = guides.some((g) => g.axis === axis && g.n === n);
  return had ? guides.filter((g) => !(g.axis === axis && g.n === n)) : [...guides, { axis, n }];
}

// The guides to draw in a grid of cols content columns and rows rows, each with its grid area (a 1-track box whose left or
// top border is the line).
export function guideMarks(guides, cols, rows) {
  return (guides || []).filter((g) => g.n >= 1 && g.n <= (g.axis === 'col' ? cols : rows))
    .map((g) => ({ ...g, area: g.axis === 'col' ? `1 / ${g.n + 1} / ${rows + 1} / ${g.n + 2}` : `${g.n} / 2 / ${g.n + 1} / ${cols + 2}` }));
}
