// How a published chart writes its numbers (render.js chartHtml). Every label a visitor reads, a mark's words, its spoken
// name, the Show data table, writes the whole value with the page language's thousands separator and the typed decimals
// (1,500,000 and 2.75; on a German page 1.500.000 and 2,75: render.js passes pageLang). The value axis shortens four digits
// and more (1.5K, 250K, 2M) so its labels fit left of the plot; under 1,000 a tick is rounded to 12 significant digits so a
// sum like a donut's total (0.1 + 0.2) reads 0.3, not 0.30000000000000004, and written in the language too (0,5 in German).
// A language that does not shorten thousands still groups them: German writes 1.500, not 1500.
// The stored data and the editor's Chart Data grid keep what was typed. Both are self-contained: pages run them as source.
export const fullNumber = (v, lang = 'en') => {
  const a = Math.abs(v);
  return a > 0 && a < 1e-6
    ? new Intl.NumberFormat(lang, { notation: 'scientific', maximumFractionDigits: 15 }).format(v)
    : new Intl.NumberFormat(lang, { maximumFractionDigits: 20 }).format(v);
};
export const shortNumber = (v, lang = 'en') => {
  // Compact notation still emits long digit strings when the locale runs out of magnitude suffixes.
  if (Math.abs(v) >= 1e18 && Number.isFinite(Number(v))) return new Intl.NumberFormat(lang, { notation: 'scientific', maximumFractionDigits: 2 }).format(v);
  const n = +Number(v).toPrecision(12), a = Math.abs(n);
  if (a > 0 && a < 1e-6) return new Intl.NumberFormat(lang, { notation: 'scientific', maximumFractionDigits: 11 }).format(n);
  return a < 1000
    ? new Intl.NumberFormat(lang, { maximumFractionDigits: 20 }).format(n)
    : new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 2, useGrouping: true }).format(v);
};

// Keep compact labels where they distinguish the ticks, and add significant digits when values are close together.
export const tickLabels = (ticks, lang = 'en') => {
  let labels = ticks.map((tick) => shortNumber(tick, lang));
  for (let digits = 4; digits <= 17 && new Set(labels).size < ticks.length; digits++) {
    const fmt = new Intl.NumberFormat(lang, { notation: 'scientific', maximumSignificantDigits: digits });
    labels = ticks.map((tick) => fmt.format(tick));
  }
  return labels;
};
