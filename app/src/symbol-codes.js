// A character asked for by its code in the Special Characters search box (text-symbols.js; ours, not read on the oracle):
// U+2014 or u2014, a bare hex of four or five digits (one at least a number, so a word like 'face' stays a word), an HTML
// name such as &mdash; or mdash;, or a number such as &#8212; or &#x2014;. Pure, so the node checks read it as is.
const NAMED = {
  nbsp: 0xa0, iexcl: 0xa1, cent: 0xa2, pound: 0xa3, curren: 0xa4, yen: 0xa5, brvbar: 0xa6, sect: 0xa7, uml: 0xa8, copy: 0xa9, ordf: 0xaa,
  laquo: 0xab, not: 0xac, shy: 0xad, reg: 0xae, macr: 0xaf, deg: 0xb0, plusmn: 0xb1, sup2: 0xb2, sup3: 0xb3, acute: 0xb4, micro: 0xb5,
  para: 0xb6, middot: 0xb7, cedil: 0xb8, sup1: 0xb9, ordm: 0xba, raquo: 0xbb, frac14: 0xbc, frac12: 0xbd, frac34: 0xbe, iquest: 0xbf,
  times: 0xd7, divide: 0xf7, szlig: 0xdf, aring: 0xe5, Aring: 0xc5, aelig: 0xe6, AElig: 0xc6, oslash: 0xf8, Oslash: 0xd8,
  eacute: 0xe9, Eacute: 0xc9, egrave: 0xe8, agrave: 0xe0, aacute: 0xe1, uuml: 0xfc, Uuml: 0xdc, ouml: 0xf6, Ouml: 0xd6, auml: 0xe4,
  Auml: 0xc4, ntilde: 0xf1, Ntilde: 0xd1, ccedil: 0xe7, Ccedil: 0xc7, amp: 0x26, lt: 0x3c, gt: 0x3e, quot: 0x22, apos: 0x27,
  ndash: 0x2013, mdash: 0x2014, lsquo: 0x2018, rsquo: 0x2019, sbquo: 0x201a, ldquo: 0x201c, rdquo: 0x201d, bdquo: 0x201e,
  dagger: 0x2020, Dagger: 0x2021, bull: 0x2022, hellip: 0x2026, permil: 0x2030, prime: 0x2032, Prime: 0x2033, lsaquo: 0x2039,
  rsaquo: 0x203a, euro: 0x20ac, trade: 0x2122, larr: 0x2190, uarr: 0x2191, rarr: 0x2192, darr: 0x2193, harr: 0x2194, lArr: 0x21d0,
  rArr: 0x21d2, hArr: 0x21d4, minus: 0x2212, infin: 0x221e, asymp: 0x2248, ne: 0x2260, le: 0x2264, ge: 0x2265, check: 0x2713,
  alpha: 0x3b1, beta: 0x3b2, gamma: 0x3b3, delta: 0x3b4, pi: 0x3c0, mu: 0x3bc, sigma: 0x3c3, omega: 0x3c9, Omega: 0x3a9,
  hearts: 0x2665, spades: 0x2660, clubs: 0x2663, diams: 0x2666, loz: 0x25ca, emsp: 0x2003, ensp: 0x2002, thinsp: 0x2009,
};

// The code point the query names, or null when it is no code (a plain word). A code past U+10FFFF still gives its number,
// so the box can say there is no character for it.
export function codeOf(query) {
  const q = String(query ?? '').trim();
  let m;
  if ((m = /^u(?:\+([0-9a-f]{1,6})|([0-9a-f]{4,6}))$/i.exec(q))) return parseInt(m[1] || m[2], 16);
  if (/^[0-9a-f]{4,5}$/i.test(q) && /\d/.test(q)) return parseInt(q, 16);
  if ((m = /^&?#x([0-9a-f]{1,6});?$/i.exec(q))) return parseInt(m[1], 16);
  if ((m = /^&?#(\d{1,7});?$/.exec(q))) return parseInt(m[1], 10);
  if ((m = /^(&)?([a-z][a-z0-9]{1,15})(;)?$/i.exec(q)) && (m[1] || m[3])) {
    const n = m[2];
    if (Object.hasOwn(NAMED, n)) return NAMED[n];
    const low = Object.keys(NAMED).find((k) => k.toLowerCase() === n.toLowerCase());
    return low ? NAMED[low] : null;
  }
  return null;
}

// Typed like a code (U+…, &#…;, &name; or name;) even when it names no character: the box then says so.
export const looksLikeCode = (query) => codeOf(query) !== null || /^(u\+[0-9a-f]+|&#x?[0-9a-f]*;?|&[a-z][a-z0-9]*;?|[a-z][a-z0-9]*;)$/i.test(String(query ?? '').trim());

// The character for a code point, or null for a control, a lone surrogate, a private or unassigned one, or past U+10FFFF.
export function charFor(cp) {
  if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff) return null;
  const ch = String.fromCodePoint(cp);
  return /^[\p{Cc}\p{Cs}\p{Co}\p{Cn}]$/u.test(ch) ? null : ch;
}

export const codeLabel = (cp) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
