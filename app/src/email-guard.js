// Email addresses on the published page and in the exports (ours, not read on the oracle): written so address-harvesting
// bots cannot read them. A mailto: href becomes # with the address reversed and encoded in data-fe-mail; an address in
// the text is written as entities split by spans, "ada [at] x [dot] io" with scripts off. EMAIL_GUARD_SCRIPT puts the
// real href and text back as the page loads. Code (pre, code, a Code block's own HTML) and script stay as typed; the
// canvas and Export Markdown never call this.

// Parts kept as typed: raw-text and code elements, and a Code block's container (its divs counted to its end). An element
// runs from its opening name to the first closing tag of the same name, any case; one opened and never closed is not kept.
const KEEP_OPEN = /<(pre|code|script|style|textarea|title|noscript|option)\b/gi;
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

// Text and tags in turn, as html.split(/(<[^>]*>)/) gives them: a tag runs from a < to the first > after it, so a <
// with no > after it starts no tag, nor does any < after that one. In one pass, not one scan to the end per <.
function textsAndTags(html) {
  const out = [];
  let at = 0;
  for (let lt = html.indexOf('<'), gt; lt >= 0 && (gt = html.indexOf('>', lt)) >= 0; lt = html.indexOf('<', at)) {
    out.push(html.slice(at, lt), html.slice(lt, gt + 1));
    at = gt + 1;
  }
  out.push(html.slice(at));
  return out;
}

// One stretch of HTML outside the kept parts: tags have a mailto: href swapped, text between tags its addresses.
const guardPart = (html) => textsAndTags(html).map((p, i) => (i % 2
  ? (/^<a\b/i.test(p) ? p.replace(MAIL_HREF, (_, pre, d, s) => `${pre}"#" data-fe-mail="${encodeEmail(unescape(d ?? s))}"`) : p)
  : p.replace(EMAIL, textHtml))).join('');

// Where each Code block's container ends: its own divs counted. A div tag runs from <div or </div (any case) to the first >
// after it, as /<(\/?)div\b[^>]*>/gi reads it; once no > is left, no tag is, so the rest is not scanned again per <div.
function codeBoxEnd(html, from) {
  const tag = /<(\/?)div\b/gi;
  tag.lastIndex = from;
  for (let depth = 0, m; (m = tag.exec(html));) {
    const gt = html.indexOf('>', tag.lastIndex);
    if (gt < 0) break;
    depth += m[1] ? -1 : 1;
    if (depth === 0) return gt + 1;
    tag.lastIndex = gt + 1;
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
// The kept elements of s as [start, end], as s.matchAll(/<(pre|…)\b[\s\S]*?<\/\1\s*>/gi) finds them. A name with no
// closing tag after one opening has none after any later opening either, so its closing tag is looked for once.
function keptSpans(s) {
  const out = [], open = new RegExp(KEEP_OPEN.source, 'gi'), unclosed = new Set();
  for (let m; (m = open.exec(s));) {
    const name = m[1].toLowerCase();
    if (unclosed.has(name)) continue;
    const close = new RegExp(`<\\/${name}\\s*>`, 'gi');
    close.lastIndex = open.lastIndex;
    if (!close.exec(s)) { unclosed.add(name); continue; }
    out.push([m.index, close.lastIndex]);
    open.lastIndex = close.lastIndex;
  }
  return out;
}
const guardKeeping = (s) => {
  let out = '', at = 0;
  for (const [start, end] of keptSpans(s)) { out += guardPart(s.slice(at, start)) + s.slice(start, end); at = end; }
  return out + guardPart(s.slice(at));
};

// On the page: each guarded link gets its mailto: href back, each guarded address its plain text.
export function restoreEmails(doc, restore = restoreEmail) {
  for (const a of doc.querySelectorAll('a[data-fe-mail]')) { a.setAttribute('href', restore(a.getAttribute('data-fe-mail'))); a.removeAttribute('data-fe-mail'); }
  for (const t of doc.querySelectorAll('[data-fe-mail-text]')) t.replaceWith(restore(t.getAttribute('data-fe-mail-text')));
}
export const EMAIL_GUARD_SCRIPT = `(${restoreEmails})(document, ${restoreEmail});`;
