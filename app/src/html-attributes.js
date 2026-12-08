// Split an HTML fragment at whole tags. A quoted attribute can contain '<' or '>'.
export const HTML_PARTS = /(<!--[\s\S]*?(?:-->|$)|<\/?[a-z][\w:.-]*(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>|<![^>]*>)|([^<]+|<)/gi;
const ATTR = /\s+([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', colon: ':', tab: '\t', newline: '\n' };

export const decodeHtmlText = (s) => s.replace(/&(?:#(x[\da-f]+|\d+);?|([a-z]+);)/gi, (m, number, name) => {
  if (name) return Object.hasOwn(ENT, name.toLowerCase()) ? ENT[name.toLowerCase()] : m;
  const n = /^x/i.test(number) ? parseInt(number.slice(1), 16) : Number(number);
  return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '\ufffd';
});

export function htmlAttribute(tag, name) {
  for (const [, key, double, single, bare] of tag.matchAll(ATTR)) {
    if (key.toLowerCase() === name) return decodeHtmlText(double ?? single ?? bare ?? '');
  }
  return null;
}
