// Split an HTML fragment at whole tags. A quoted attribute can contain '<' or '>'.
const PARTS = String.raw`(<!--[\s\S]*?(?:-->|$)|<\/?[a-z][\w:.-]*(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>|<![^>]*>)|([^<]+|<)`;
const FULL = new RegExp(PARTS, 'gi');
// The same parts without <![^>]*>, which cannot match past the last '>'.
const TAIL = new RegExp(PARTS.replace('|<![^>]*>', ''), 'gi');
// Every match starts where the last one ended, so the parts past the last '>' are read with TAIL: tried there, each
// '<!' read the rest of the text, and a long run of them took seconds. The matches are the ones /PARTS/gi gives.
class Parts extends RegExp {
  *[Symbol.matchAll](text) {
    const s = String(text), last = s.lastIndexOf('>');
    for (let at = 0, m; at < s.length; at = m.index + m[0].length) {
      const re = at > last ? TAIL : FULL;
      re.lastIndex = at;
      if (!(m = re.exec(s))) return;
      yield m;
    }
  }
}
export const HTML_PARTS = new Parts(PARTS, 'gi');
// (?<!\s): a match never starts inside a run of spaces, which each start in the run read to its end.
const ATTR = /(?<!\s)\s+([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', colon: ':', tab: '\t', newline: '\n' };

export const decodeHtmlText = (s) => s.replace(/&(?:#(x[\da-f]+|\d+);?|([a-z]+);)/gi, (m, number, name) => {
  if (name) return Object.hasOwn(ENT, name.toLowerCase()) ? ENT[name.toLowerCase()] : m;
  const n = /^x/i.test(number) ? parseInt(number.slice(1), 16) : Number(number);
  return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '�';
});

export function htmlAttribute(tag, name) {
  for (const [, key, double, single, bare] of tag.matchAll(ATTR)) {
    if (key.toLowerCase() === name) return decodeHtmlText(double ?? single ?? bare ?? '');
  }
  return null;
}
