// Focal spots: a 3 by 3 grid under an Image's picture in its Content tab. A press puts the focal point on a
// corner, an edge or the middle (0, 50 or 100 per cent across and down) through the ring's own store path,
// one undo step. The spot matching the current point is pressed; an in-between point presses none.
const ROWS = [['Top', 0], ['Middle', 0.5], ['Bottom', 1]], COLS = [['left', 0], ['', 0.5], ['right', 1]];
export const FOCAL_SPOTS = ROWS.flatMap(([row, y]) => COLS.map(([col, x]) => ({
  name: row === 'Middle' ? (col ? col[0].toUpperCase() + col.slice(1) : 'Middle') : `${row}${col ? ` ${col}` : ''}`,
  xy: [x, y],
})));
// The spot at a focal point, or null when the point sits between spots.
export const spotOf = (focal) => {
  const [x, y] = focal || [0.5, 0.5];
  return FOCAL_SPOTS.find((s) => s.xy[0] === x && s.xy[1] === y) || null;
};
export const focalSpotsHtml = (focal) => {
  const on = spotOf(focal);
  return `<div class="bp-focal-spots" role="group" aria-label="Focal point spots">${FOCAL_SPOTS.map((s, i) => `<button type="button" class="bp-focal-spot" data-focal-spot="${i}" aria-label="${s.name}" title="${s.name}" aria-pressed="${s === on}"><span aria-hidden="true"></span></button>`).join('')}</div>`;
};
// After a press, a drag or an arrow key: the pressed spot follows the point, with no new render.
export const markSpots = (root, focal) => {
  const on = spotOf(focal);
  root?.querySelectorAll('[data-focal-spot]').forEach((b) => b.setAttribute('aria-pressed', String(FOCAL_SPOTS[b.dataset.focalSpot] === on)));
};
