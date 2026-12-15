// The sample changes on every add (STANDINS.json). Use our own words and illustrations, with the mix of
// square and landscape thumbnails in CAP-T12PRESS-B. There is no collection metadata to position.
const POSTS = [
  ['The coastal path', 'Follow the path along the cliffs, past a little fishing harbour and out to the lighthouse on the headland.'],
  ['A quiet crossing', 'An early ferry, a still sea and the first light over the islands.'],
  ['Among the pines', 'A walk under the trees, with a stop for lunch on the rocks above the lake and a swim before heading home.'],
  ['The long way round', 'A small detour takes us through the old town to a sheltered beach on the far side of the bay.'],
  ['The last of the light', 'At the end of the day we climb the hill to watch the sun disappear behind the mountains.'],
];
const integer = (n, fallback, min, max) => Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;

export function summaryHtml(b) {
  const v = b.sp || {}, layout = ['Grid', 'List', 'Carousel'].includes(v.smLayout) ? v.smLayout.toLowerCase() : 'wall';
  const count = integer(v.smItems, 3, 1, 30), width = integer(v.smColumn, 270, 50, 600), gap = integer(v.smGutter, 60, 0, 100);
  const align = ['center', 'right'].includes(v.smAlign) ? v.smAlign : 'left';
  if (v.smImage === false && v.smTitle === false && v.smExcerpt === false) return '';
  const cards = Array.from({ length: count }, (_, i) => {
    const [title, excerpt] = POSTS[i % POSTS.length];
    const image = v.smImage === false ? '' : '<div class="summary-thumbnail-image" aria-hidden="true"></div>';
    const name = v.smTitle === false ? '' : `<div class="summary-title">${title}</div>`;
    const text = v.smExcerpt === false ? '' : `<div class="summary-excerpt">${excerpt}</div>`;
    return `<div class="summary-item">${image}${name || text ? `<div class="summary-body">${name}${text}</div>` : ''}</div>`;
  });
  return `<div class="summary-${layout}" style="--card-width:${width}px;--gutter:${gap}px;text-align:${align}">${cards.join('')}</div>`;
}

// The Wall puts the next card below the shortest column (CAP-T12PRESS-B, cards 4 and 5). Keep DOM order.
// CSS supplies the columns and a normal grid without scripts. Measure at that width, then place in 1px rows.
export function fitSummaryWalls(root, add) {
  const doc = root.ownerDocument || root;
  const fit = () => {
    for (const wall of root.querySelectorAll('.summary-block-tile .summary-wall')) {
      if (!wall.clientWidth) continue;
      const cards = [...wall.children];
      wall.classList.remove('is-packed');
      for (const card of cards) card.style.removeProperty('grid-area'); // the new width may have fewer columns
      const css = doc.defaultView.getComputedStyle(wall), gap = parseFloat(css.columnGap);
      const ends = Array(css.gridTemplateColumns.split(' ').length).fill(0);
      const heights = cards.map((card) => card.offsetHeight);
      wall.classList.add('is-packed');
      cards.forEach((card, i) => {
        const top = Math.min(...ends), col = ends.indexOf(top);
        card.style.gridArea = `${top + 1} / ${col + 1} / span ${heights[i]} / auto`;
        ends[col] = top + heights[i] + gap;
      });
    }
  };
  fit();
  if (add) {
    add('resize', fit);
    doc.fonts.ready.then(fit);
  }
}
export const SUMMARY_SCRIPT = `(${fitSummaryWalls})(document, addEventListener);`;
