// A form field's Width (ours, not read on the oracle, decision 0005): Full or Half, as Name's First and Last share a
// line. Two Half fields in a row share one, each half the form less Space Between Columns (form-rows.js); a lone Half
// keeps the left half. The phone and a page under 480 px draw every field full width (site.css, Half width fields).
// Single-line kinds only: Name has its own pair, and the rest are too tall or too wide to share a line.
export const HALF_KINDS = ['text', 'email', 'phone', 'website', 'number', 'date', 'time', 'currency', 'select', 'x'];
export const widthOf = (f) => (f.width === 'half' && HALF_KINDS.includes(f.kind || 'text') ? 'half' : 'full');

// The class a field's outer element takes on the page.
export const halfClass = (html, f) => (widthOf(f) === 'half' ? html.replace('class="', 'class="form-half ') : html);

// The field view's Width row: two radios, each a data-ff-set the panel writes as one undo step (writeWidth).
export function widthRowHtml(f) {
  if (!HALF_KINDS.includes(f.kind || 'text')) return '';
  const now = widthOf(f);
  const one = (v, t) => `<label class="bp-ff-wopt"><input type="radio" name="bp-ff-width" data-ff-set="width:${v}"${now === v ? ' checked' : ''}><span>${t}</span></label>`;
  return `<div class="sp-row bp-ff-width" role="radiogroup" aria-label="Width"><span class="sp-label">Width</span><span class="bp-ff-wseg">${one('full', 'Full')}${one('half', 'Half')}</span></div>`;
}
export function writeWidth(f, v) {
  if (v === 'half') f.width = 'half';
  else delete f.width;
}
