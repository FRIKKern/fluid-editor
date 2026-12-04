// A Text block list's marker (ours): a bulleted list can show check marks, arrows or dashes, a numbered list numbers in
// circles. The pick is a class on that list alone (fe-list-check and so on), so a nested list keeps its own, and Accent
// (fe-list-accent) draws the markers in the site's accent instead of the paragraph's colour. The markers are drawn in CSS at
// the bullets' indent and in the text's size; the list stays a list of n items, and the published-text filter keeps class.
export const LIST_MARKERS = [
  ['bullet', 'Bullet', false], ['check', 'Check', false], ['arrow', 'Arrow', false], ['dash', 'Dash', false],
  ['number', 'Number', true], ['circled', 'Circled number', true],
];
const GLYPHS = { check: '✓', arrow: '→', dash: '–' };
const CLASSES = LIST_MARKERS.map(([k]) => `fe-list-${k}`);
const isOl = (list) => String(list?.tagName || '').toUpperCase() === 'OL';
const classes = (list) => String(list?.className || '').split(/\s+/).filter(Boolean);

// The list's marker: the first marker class on it, else its plain one.
export function listMarker(list) {
  const own = classes(list).find((c) => CLASSES.includes(c));
  return own ? own.slice(8) : isOl(list) ? 'number' : 'bullet';
}

// Sets `kind` on the list, the plain one taking the class off. A marker of the other list type is refused: false.
export function setListMarker(list, kind) {
  const m = LIST_MARKERS.find(([k]) => k === kind);
  if (!list || !m || m[2] !== isOl(list)) return false;
  const rest = classes(list).filter((c) => !CLASSES.includes(c));
  list.className = [...rest, ...(kind === 'bullet' || kind === 'number' ? [] : [`fe-list-${kind}`])].join(' ');
  return true;
}

export function setListAccent(list, on) {
  if (!list) return false;
  list.className = [...classes(list).filter((c) => c !== 'fe-list-accent'), ...(on ? ['fe-list-accent'] : [])].join(' ');
  return true;
}

// The list the caret is in, inside `root`: the innermost one.
export function currentList(root, sel) {
  const n = sel?.anchorNode;
  const list = n && (n.nodeType === 1 ? n : n.parentElement)?.closest('ul, ol');
  return list && root.contains(list) ? list : null;
}

// The marker menu under the text bar: the markers of this list's type, the current one checked, and Accent.
export function listMarkerMenuHtml(list) {
  const kind = listMarker(list), ordered = isOl(list), accent = classes(list).includes('fe-list-accent');
  const item = (v, label, on, fmt = 'marker') => `<button type="button" role="menuitemradio" aria-checked="${on}" data-fmt="${fmt}" data-v="${v}" aria-label="${label}"><span class="tx-check">${on ? '✓' : ''}</span><span class="tx-sname">${label}</span></button>`;
  const rows = LIST_MARKERS.filter(([, , o]) => o === ordered).map(([k, l]) => item(k, l, k === kind)).join('');
  return `<div class="tx-pop tx-markers" role="menu" aria-label="Marker">${rows}<span class="tx-msep" aria-hidden="true"></span>${item(accent ? 'off' : 'on', 'Accent', accent, 'marker-accent').replace('menuitemradio', 'menuitemcheckbox')}</div>`;
}

// The page's CSS for the markers. A marker sits where the bullet does (site.css draws it on the item's paragraph); an item
// with its words straight in it draws it on the item. The glyphs say nothing to a screen reader (the alt text after "/").
const TEXT = ':is(p, h1, h2, h3, h4)';
const at = (cls) => `.sqs-html-content .${cls} > li::before, .sqs-html-content .${cls} > li > ${TEXT}::before`;
export function listMarkerCss() {
  const all = ':is(.fe-list-check, .fe-list-arrow, .fe-list-dash, .fe-list-circled)';
  return [
    `.sqs-html-content ${all} > li::before { display: inline-block; box-sizing: border-box; min-width: 40px; margin-left: -40px; padding-right: 10px; text-align: right; white-space: pre; }`,
    `.sqs-html-content ${all} > li:has(> ${TEXT})::before { content: none; }`,
    ...Object.entries(GLYPHS).map(([k, g]) => `${at(`fe-list-${k}`)} { content: "${g}"; content: "${g}" / ""; }`),
    `${at('fe-list-circled')} { content: counter(list-item); content: counter(list-item) / ""; min-width: 1.6em; height: 1.6em; margin-left: calc(-1.6em - 10px); margin-right: 10px; padding: 0; border: .08em solid currentColor; border-radius: 50%; font-size: .75em; line-height: 1.44em; text-align: center; }`,
    `${at('fe-list-accent')} { color: hsla(var(--accent-hsl), 1); }`,
  ].join('\n');
}
