// Special Characters by code (ours, not read on the oracle): what is typed in the popover's search box read as a code point.
// U+2014 or u2014, a bare hex of four or five digits (one at least a digit, so 'cafe' stays a word), an HTML name such as
// &mdash; or mdash;, or a number such as &#8212; or &#x2014;. Pure, so text-check.mjs reads it in node.
export const HTML_NAMES = {
  amp: 0x26, lt: 0x3c, gt: 0x3e, quot: 0x22, apos: 0x27, nbsp: 0xa0, iexcl: 0xa1, cent: 0xa2, pound: 0xa3, curren: 0xa4, yen: 0xa5,
  sect: 0xa7, uml: 0xa8, copy: 0xa9, ordf: 0xaa, laquo: 0xab, not: 0xac, shy: 0xad, reg: 0xae, macr: 0xaf, deg: 0xb0, plusmn: 0xb1,
  sup2: 0xb2, sup3: 0xb3, acute: 0xb4, micro: 0xb5, para: 0xb6, middot: 0xb7, sup1: 0xb9, ordm: 0xba, raquo: 0xbb, frac14: 0xbc,
  frac12: 0xbd, frac34: 0xbe, iquest: 0xbf, times: 0xd7, divide: 0xf7, szlig: 0xdf, eacute: 0xe9, egrave: 0xe8, aacute: 0xe1,
  agrave: 0xe0, uuml: 0xfc, ouml: 0xf6, auml: 0xe4, ntilde: 0xf1, oslash: 0xf8, aring: 0xe5, aelig: 0xe6, ccedil: 0xe7,
  ndash: 0x2013, mdash: 0x2014, lsquo: 0x2018, rsquo: 0x2019, sbquo: 0x201a, ldquo: 0x201c, rdquo: 0x201d, bdquo: 0x201e,
  dagger: 0x2020, Dagger: 0x2021, bull: 0x2022, hellip: 0x2026, permil: 0x2030, prime: 0x2032, Prime: 0x2033, lsaquo: 0x2039,
  rsaquo: 0x203a, euro: 0x20ac, trade: 0x2122, larr: 0x2190, uarr: 0x2191, rarr: 0x2192, darr: 0x2193, harr: 0x2194, rArr: 0x21d2,
  lArr: 0x21d0, hArr: 0x21d4, minus: 0x2212, infin: 0x221e, asymp: 0x2248, ne: 0x2260, le: 0x2264, ge: 0x2265, check: 0x2713,
  hearts: 0x2665, spades: 0x2660, clubs: 0x2663, diams: 0x2666, loz: 0x25ca, ensp: 0x2002, emsp: 0x2003, thinsp: 0x2009,
};

// The code point the query names, or null when it reads as words. A code past U+10FFFF is still a code (charFor refuses it).
export function codeOf(query) {
  const q = String(query || '').trim();
  let m;
  if ((m = /^u\+?([0-9a-f]{4,6})$/i.exec(q))) return parseInt(m[1], 16);
  if (/^[0-9a-f]{4,5}$/i.test(q) && /\d/.test(q)) return parseInt(q, 16);
  if ((m = /^&#x([0-9a-f]{1,6});?$/i.exec(q))) return parseInt(m[1], 16);
  if ((m = /^&#(\d{1,7});?$/.exec(q))) return parseInt(m[1], 10);
  if ((m = /^&([a-z][a-z0-9]*);?$/i.exec(q) || /^([a-z][a-z0-9]*);$/i.exec(q))) {
    const n = m[1], hit = HTML_NAMES[n] ?? HTML_NAMES[n.toLowerCase()];
    return hit ?? null;
  }
  return null;
}

// The character for a code point, or null for one that prints nothing: control, lone surrogate, unassigned or out of range.
export function charFor(cp) {
  if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff) return null;
  const ch = String.fromCodePoint(cp);
  return /[\p{Cc}\p{Cs}\p{Cn}]/u.test(ch) ? null : ch;
}

// 'U+2014': at least four hex digits, upper case.
export const codeLabel = (cp) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;

// The HTML name of a code point, if it has one here: '&mdash;'.
export function htmlNameOf(cp) {
  const n = Object.keys(HTML_NAMES).find((k) => HTML_NAMES[k] === cp);
  return n ? `&${n};` : '';
}
