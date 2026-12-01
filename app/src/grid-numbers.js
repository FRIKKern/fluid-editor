// Show Grid's numbers (ours, not read on the oracle): with Show Grid on, every section counts its columns along the top
// of its first row, 1 to 24 on desktop and 1 to 8 in Mobile view, and its rows down its left margin, 1 to its row count.
// Each number is a grid item placed in its own track, so it follows row changes, the view and the canvas's width as the
// lines do. A held block's columns and rows are drawn bold. Editor marks only: never in the model or the published page.

// area: [row1, col1, row2, col2] in grid lines, as a block's layout holds it. Column n of the content is track n + 1
// (track 1 is the left margin), so it spans lines n + 1 to n + 2.
export const covers = (area, axis, n) => !!area && (axis === 'col' ? n + 1 >= area[1] && n + 2 <= area[3] : n >= area[0] && n + 1 <= area[2]);

// m: the grid's measure (its tracks, the two margins among them); rows: the rows drawn; held: the held block's area, or null.
export function numberMarks(m, rows, held = null) {
  const cols = Math.max(0, m.cols.length - 2);
  const marks = [];
  for (let n = 1; n <= cols; n++) marks.push({ axis: 'col', n, area: `1 / ${n + 1} / 2 / ${n + 2}`, bold: covers(held, 'col', n) });
  for (let n = 1; n <= rows; n++) marks.push({ axis: 'row', n, area: `${n} / 1 / ${n + 1} / 2`, bold: covers(held, 'row', n) });
  return marks;
}
