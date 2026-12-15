import { ASPECTS } from './dialogs.js';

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

// CAP-T12PRESS-B shows three per row, 3:2 and the four size buttons. Other ratios use the
// gallery menu. The slider bounds and the scale away from the measured 20/14px are inferred.
export const CAROUSEL_MAX = 6;
export const CAROUSEL_SIZES = ['S', 'M', 'L', 'XL'];
function carousel(v, align, cards) {
  const across = integer(v.smAcross, 3, 1, CAROUSEL_MAX);
  const ratio = ASPECTS.find(([name]) => name === v.smAspect)?.[1] ?? 2 / 3;
  const size = CAROUSEL_SIZES.includes(v.smSize) ? v.smSize : 'M';
  const header = typeof v.smHeader === 'string' ? v.smHeader.replaceAll('&', '&amp;').replaceAll('<', '&lt;') : '';
  return `<div class="summary-slider" style="text-align:${align}">
    <div class="summary-header">${header}</div>
    <div class="summary-carousel" data-size="${size}" style="--across:${across};--aspect:${1 / ratio}">${cards.join('')}</div>
  </div>`;
}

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
  if (layout === 'carousel') return carousel(v, align, cards);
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
      // Only the default three-post Wall has evidence for a narrower fourth track
      // (246px at 20 spans, STANDINS.json). Custom spacing uses CSS auto-fill.
      const width = parseFloat(css.getPropertyValue('--card-width'));
      const slots = Math.floor((wall.clientWidth + gap) / (246 + gap));
      if (cards.length === 3 && width === 270 && gap === 60 && slots > cards.length) {
        wall.style.setProperty('--wall-tracks', `repeat(${slots}, minmax(0, 1fr))`);
      } else wall.style.removeProperty('--wall-tracks');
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
