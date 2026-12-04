// Line Breaks (ours): Site Styles > Fonts > Headings and Paragraphs each get a Line Breaks list under their sizes.
// Headings' Balanced shares a heading's words evenly between its lines (text-wrap: balance, Heading 1 to 4);
// Paragraphs' No lone last word keeps a single word off a paragraph's last line (text-wrap: pretty). Normal writes
// nothing; a browser without text-wrap ignores the rule and wraps as before. Stored as type.h.wrap and type.p.wrap.
export const WRAPS = { h: ['Normal', 'Balanced'], p: ['Normal', 'No lone last word'] };

// The row, as the view's other lists: select is subHtml's list row, v reads a value of type k ('h' or 'p').
export const wrapRowHtml = (select, v, k) => select(`type.${k}.wrap`, 'Line Breaks', WRAPS[k].includes(v('wrap')) ? v('wrap') : 'Normal', WRAPS[k]);

// The site's rules for the picks, or '' when both are Normal.
export function wrapCss(styles) {
  const t = styles?.type || {};
  return (t.h?.wrap === 'Balanced' ? 'h1, h2, h3, h4 { text-wrap: balance; }\n' : '') + (t.p?.wrap === 'No lone last word' ? 'p { text-wrap: pretty; }\n' : '');
}
