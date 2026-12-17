// Split an HTML fragment at whole tags. A quoted attribute can contain '<' or '>'.
const PARTS = String.raw`(<!--[\s\S]*?(?:-->|$)|<\/?[a-z][\w:.-]*(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>|<![^>]*>)|([^<]+|<)`;
// The same parts without <![^>]*>, which cannot match past the last '>'.
const TAIL = PARTS.replace('|<![^>]*>', '');
// Tried past the last '>', each '<!' read the rest of the text, and a long run of them took seconds. exec reads from
// there with TAIL, which finds what PARTS finds from any start past it, so exec, match, matchAll (its copy is a Parts
// too), replace, split and test give what /PARTS/gi gives, lastIndex included.
class Parts extends RegExp {
  #text; #last; #tail;
  exec(text) {
    const s = String(text), at = this.global || this.sticky ? this.lastIndex : 0;
    if (s !== this.#text) { this.#text = s; this.#last = s.lastIndexOf('>'); }
    let m;
    if (typeof at === 'number' && at > this.#last) {
      const tail = this.#tail ??= new RegExp(TAIL, this.flags);
      tail.lastIndex = at;
      m = tail.exec(s);
      if (this.global || this.sticky) this.lastIndex = tail.lastIndex;
    } else m = super.exec(s);
    if (!m) this.#text = undefined;
    return m;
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
