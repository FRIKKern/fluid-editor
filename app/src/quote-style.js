// A Quote's Style on its Design tab (ours, not read on the oracle): Plain is the quote as it always was; Large marks, Side
// bar and Card add a class to the quote's figure, drawn by site.css on the canvas, in Preview, on the published page and in
// the export alike. The words keep Assign Styles' text styles and Edit Color Theme's Quote rows: Side bar's bar is the
// Quote Text colour (currentColor), Large marks' mark the theme's accent, and Card sits on the block's Background colour.
export const QUOTE_STYLES = [['', 'Plain'], ['marks', 'Large marks'], ['bar', 'Side bar'], ['card', 'Card']];

// The Style row: four choices, the one on checked. data-quote-style is '' for Plain, which the block does not store.
export const quoteStyleRowHtml = (cur = '') => `<div class="bp-nl-cap bp-nl-dcap">Style</div><div class="bp-nl-segs bp-q-style" role="radiogroup" aria-label="Style">${QUOTE_STYLES
  .map(([v, l]) => `<button type="button" role="radio" class="bp-nl-seg${(cur || '') === v ? ' is-on' : ''}" aria-checked="${(cur || '') === v}" aria-label="${l}" data-quote-style="${v}">${l}</button>`).join('')}</div>`;

// What the figure carries for the block's Style: a class, and for Card the block's own Background colour when it has one.
export function quoteStyleAttrs(b) {
  const v = QUOTE_STYLES.find(([k]) => k && k === b.quoteStyle)?.[0];
  if (!v) return { cls: '', style: '' };
  const c = String(b.design?.bgColor || '').replace(/[^#\w(),.%\s-]/g, ''); // a colour only: nothing that leaves the attribute
  const bg = v === 'card' && c && !b.design?.bgClear ? ` style="--quote-card-bg: ${c}"` : '';
  return { cls: ` quote-style-${v}`, style: bg };
}
