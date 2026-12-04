// How a published chart writes its numbers (render.js chartHtml). Every label a visitor reads, a mark's words, its spoken
// name, the Show data table, writes the whole value with the page language's thousands separator and the typed decimals
// (1,500,000 and 2.75). The value axis shortens four digits and more (1.5K, 250K, 2M) so its labels fit left of the plot;
// under 1,000 a tick reads as before, rounded to 12 significant digits so a sum like a donut's total (0.1 + 0.2) reads 0.3,
// not 0.30000000000000004. The stored data and the editor's Chart Data grid keep what was typed.
export const fullNumber = (v, lang = 'en') => new Intl.NumberFormat(lang, { maximumFractionDigits: 20 }).format(v);
export const shortNumber = (v, lang = 'en') => (Math.abs(v) < 1000 ? String(+Number(v).toPrecision(12)) : new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 2 }).format(v));
