const NAMED = {
  amp: '&', AMP: '&', lt: '<', LT: '<', gt: '>', GT: '>', quot: '"', QUOT: '"', apos: "'", nbsp: '\u00a0',
  copy: '©', COPY: '©', reg: '®', REG: '®', trade: '™', TRADE: '™', hellip: '…', mdash: '—', ndash: '–',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', colon: ':', Tab: '\t', NewLine: '\n',
};
// HTML reads numeric references in this range as Windows-1252, including the unused control positions.
const C1 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

// The common named references used in pasted text, and HTML's numeric references. Decode one pass.
export function decodeHtmlEntities(text) {
  return text.replace(/&(?:(#(?:[xX][\da-fA-F]+|\d+));?|([a-zA-Z][a-zA-Z\d]*);)/g, (all, number, name) => {
    if (name) return Object.hasOwn(NAMED, name) ? NAMED[name] : all;
    const n = Number(number.slice(1).replace(/^[xX]/, '0x'));
    if (!n || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return '\ufffd';
    return C1[n - 0x80] ?? String.fromCodePoint(n);
  });
}
