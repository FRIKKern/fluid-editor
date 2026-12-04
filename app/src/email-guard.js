// Email addresses on the published page and in the exports (ours, not read on the oracle): written so address-harvesting
// bots cannot read them. A mailto: href becomes # with the address reversed and encoded in data-fe-mail; an address in
// the text is written as entities split by spans, "ada [at] x [dot] io" with scripts off. EMAIL_GUARD_SCRIPT puts the
// real href and text back as the page loads. Code (pre, code, a Code block's own HTML) and script stay as typed; the
// canvas and Export Markdown never call this.

// Parts kept as typed: raw-text and code elements, and a Code block's container (its divs counted to its end).
const KEEP = /<(pre|code|script|style|textarea|title|noscript|option)\b[\s\S]*?<\/\1\s*>/gi;
const CODE_BOX = '<div class="sqs-code-container">';
const EMAIL = /(?<![\w.%+-])[a-z0-9][\w.%+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?![\w-])/gi;
const MAIL_HREF = /(\shref\s*=\s*)(?:"(mailto:[^"]*)"|'(mailto:[^']*)')/gi;

const unescape = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// The address reversed, each character as its code point in base 36, joined by dashes: only [0-9a-z-] in the attribute.
export const encodeEmail = (s) => [...String(s)].reverse().map((c) => c.codePointAt(0).toString(36)).join('-');
export function restoreEmail(data) {
  return String(data || '').split('-').map((n) => parseInt(n, 36)).filter((n) => n >= 0 && n <= 0x10ffff).map((n) => String.fromCodePoint(n)).reverse().join('');
}

const entities = (s) => [...s].map((c) => `&#${c.codePointAt(0)};`).join('');
const textHtml = (addr) => {
  const [name, host] = [addr.slice(0, addr.lastIndexOf('@')), addr.slice(addr.lastIndexOf('@') + 1)];
  return `<span data-fe-mail-text="${encodeEmail(addr)}">${entities(name)}<span> [at] </span>${host.split('.').map(entities).join('<span> [dot] </span>')}</span>`;
};

// Plain text (the page's automatic description in the head, Page Links, llms.txt and the feed): each address as the
// guarded page reads with scripts off, "ada [at] x [dot] io".
export const guardEmailText = (s) => String(s ?? '').replace(EMAIL, (a) => `${a.slice(0, a.lastIndexOf('@'))} [at] ${a.slice(a.lastIndexOf('@') + 1).split('.').join(' [dot] ')}`);

// One stretch of HTML outside the kept parts: tags have a mailto: href swapped, text between tags its addresses.
const guardPart = (html) => html.split(/(<[^>]*>)/).map((p, i) => (i % 2
  ? (/^<a\b/i.test(p) ? p.replace(MAIL_HREF, (_, pre, d, s) => `${pre}"#" data-fe-mail="${encodeEmail(unescape(d ?? s))}"`) : p)
  : p.replace(EMAIL, textHtml))).join('');

// Where each Code block's container ends: its own divs counted.
function codeBoxEnd(html, from) {
  const tag = /<(\/?)div\b[^>]*>/gi;
  tag.lastIndex = from;
  for (let depth = 0, m; (m = tag.exec(html));) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return tag.lastIndex;
  }
  return html.length;
}

export function guardEmails(html) {
  const s = String(html ?? '');
  let out = '', at = 0;
  for (let box = s.indexOf(CODE_BOX); box >= 0; box = s.indexOf(CODE_BOX, at)) {
    out += guardKeeping(s.slice(at, box));
    at = codeBoxEnd(s, box);
    out += s.slice(box, at);
  }
  return out + guardKeeping(s.slice(at));
}
const guardKeeping = (s) => {
  let out = '', at = 0;
  for (const m of s.matchAll(KEEP)) { out += guardPart(s.slice(at, m.index)) + m[0]; at = m.index + m[0].length; }
  return out + guardPart(s.slice(at));
};

// On the page: each guarded link gets its mailto: href back, each guarded address its plain text.
export function restoreEmails(doc, restore = restoreEmail) {
  for (const a of doc.querySelectorAll('a[data-fe-mail]')) { a.setAttribute('href', restore(a.getAttribute('data-fe-mail'))); a.removeAttribute('data-fe-mail'); }
  for (const t of doc.querySelectorAll('[data-fe-mail-text]')) t.replaceWith(restore(t.getAttribute('data-fe-mail-text')));
}
export const EMAIL_GUARD_SCRIPT = `(${restoreEmails})(document, ${restoreEmail});`;
