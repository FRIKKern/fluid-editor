// Rich text pasted into a Markdown field (ours): the clipboard's HTML, from a web page, a word processor or an email,
// written as Markdown. A small tag walker over a tree read by DOMParser in the editor, or by the plain reader below in Node.
// Styles, scripts, comments, classes and empty wrappers go; every address passes the page reader's safeUrl.
import { safeUrl } from './markdown.js';
import { linkDest } from './markdown-edit.js';
import { decodeHtmlEntities } from './html-entities.js';

const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
const DROP = /^(?:script|style|head|title|meta|link|template|noscript|iframe|object|svg|button|select|textarea)$/;
const RICH = /^(?:h[1-6]|b|strong|i|em|a|ul|ol|blockquote|pre|code|table|img|s|del|strike|hr)$/;
// A node is a string (text) or { tag, at: { href, src, alt, start, style }, kids }.
const KEEP_AT = ['href', 'src', 'alt', 'start', 'style'];
function fromDom(n) {
  if (n.nodeType === 3) return n.nodeValue;
  if (n.nodeType !== 1) return null;
  const tag = n.localName, at = {};
  for (const k of KEEP_AT) if (n.hasAttribute(k)) at[k] = n.getAttribute(k);
  return { tag, at, kids: DROP.test(tag) ? [] : [...n.childNodes].map(fromDom).filter((k) => k !== null) };
}
// The reader reads, in this order at each <, what one pattern read before:
//   <!--[\s\S]*?(?:-->|$) | <![^>]*> | <\/([a-z][\w:-]*)\s*> | <([a-z][\w:-]*)(ATTRS)\s*\/?> | [^<]+ | <
// with ATTRS (?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*. As a pattern it read to the end of the text
// from every <! and every <tag with no > after it, so a long run of them took the square of its length, and a quoted
// value holding a space is also a bare value up to that space, so each such attribute of a tag with no > doubled the
// time: 24 of them took over a second. The reader below takes the pattern's first match by the same choices, and keeps
// where the attributes from each place ended, so no place is read twice.
const END = /<\/([a-z][\w:-]*)\s*>/iy;
const ATTR = /([^\s=/>]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;
// \s as the pattern reads it.
const space = (c) => c === 32 || (c >= 9 && c <= 13) || c === 160 || c === 5760 || (c >= 8192 && c <= 8202)
  || c === 8232 || c === 8233 || c === 8239 || c === 8287 || c === 12288 || c === 65279;
const letter = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
const nameChar = (c) => letter(c) || (c >= 48 && c <= 57) || c === 95 || c === 58 || c === 45;
// [^\s=/>] and [^\s>]; past the end charCodeAt is NaN, which is neither.
const keyChar = (c) => c === c && !space(c) && c !== 61 && c !== 47 && c !== 62;
const bareChar = (c) => c === c && !space(c) && c !== 62;
// Where a start tag's attributes end and the tag ends, read from q, the end of its name or of an attribute; null when
// no > closes it. The only choice is a quoted value: quoted first, then bare up to a space or >.
function tagEnds(html, memo, q0) {
  const at = (k) => html.charCodeAt(k), skip = (k) => { while (space(at(k))) k++; return k; };
  const step = (q) => {
    const r = skip(q);
    if (r > q && keyChar(at(r))) {
      let s = r + 1;
      while (keyChar(at(s))) s++;
      const t = skip(s);
      if (at(t) !== 61) return [s];
      const u = skip(t + 1), c = at(u), next = [];
      if (c === 34 || c === 39) { const close = html.indexOf(html[u], u + 1); if (close >= 0) next.push(close + 1); }
      let w = u;
      while (bareChar(at(w))) w++;
      if (w > u) next.push(w);
      return next;
    }
    return at(r) === 62 ? { ends: [q, r + 1] } : at(r) === 47 && at(r + 1) === 62 ? { ends: [q, r + 2] } : { ends: null };
  };
  const path = [];
  for (let q = q0; ;) {
    let ends;
    if (memo.has(q)) ends = memo.get(q);
    else {
      const s = step(q);
      if (Array.isArray(s) && s.length) { path.push({ q, next: s, k: 0 }); q = s[0]; continue; }
      ends = Array.isArray(s) ? null : s.ends;
      memo.set(q, ends);
    }
    for (;;) {
      if (!path.length) return ends;
      const p = path.at(-1);
      if (!ends && ++p.k < p.next.length) { q = p.next[p.k]; break; }
      memo.set(p.q, ends);
      path.pop();
    }
  }
}
// Each token as the pattern's match gave it: [whole, end tag name, start tag name, its attributes], and the next place.
function token(html, i, state) {
  const len = html.length;
  if (html.charCodeAt(i) !== 60) {
    const j = html.indexOf('<', i);
    return [[html.slice(i, j < 0 ? len : j)], j < 0 ? len : j];
  }
  if (html.startsWith('<!--', i)) {
    const j = html.indexOf('-->', i + 4);
    return [[html.slice(i, j < 0 ? len : j + 3)], j < 0 ? len : j + 3];
  }
  if (html.charCodeAt(i + 1) === 33) {
    // The first > after the reader: it only moves on, so it is looked for again only once the reader passes it.
    if (state.gt !== -1 && state.gt < i + 2) state.gt = html.indexOf('>', i + 2);
    if (state.gt >= 0) return [[html.slice(i, state.gt + 1)], state.gt + 1];
  }
  END.lastIndex = i;
  const m = END.exec(html);
  if (m) return [[m[0], m[1]], END.lastIndex];
  if (letter(html.charCodeAt(i + 1))) {
    let n = i + 2;
    while (nameChar(html.charCodeAt(n))) n++;
    const ends = tagEnds(html, state.memo, n);
    if (ends) return [[html.slice(i, ends[1]), undefined, html.slice(i + 1, n), html.slice(n, ends[0])], ends[1]];
  }
  return [['<'], i + 1];
}
function plainTree(html) {
  // open: each tag name's places on the stack, so an end tag finds its element without reading the whole stack.
  const root = { tag: 'body', at: {}, kids: [] }, stack = [root], open = new Map([['body', [0]]]);
  const state = { gt: 0, memo: new Map() };
  let lower;
  const push = (node) => { if (!open.has(node.tag)) open.set(node.tag, []); open.get(node.tag).push(stack.length); stack.push(node); };
  const pop = () => open.get(stack.pop().tag).pop();
  for (let i = 0; i < html.length;) {
    const [m, next] = token(html, i, state);
    i = next;
    const top = stack.at(-1);
    if (m[1]) {
      const name = m[1].toLowerCase(), k = open.get(name)?.at(-1) ?? -1;
      if (k > 0) while (stack.length > k) pop();
    } else if (m[2]) {
      const tag = m[2].toLowerCase(), at = {};
      for (const [, key, raw = ''] of m[3].matchAll(ATTR)) {
        const name = key.toLowerCase();
        if (!KEEP_AT.includes(name) || Object.hasOwn(at, name)) continue;
        const quoted = raw.length >= 2 && (raw[0] === '"' || raw[0] === "'") && raw.at(-1) === raw[0];
        at[name] = decodeHtmlEntities(quoted ? raw.slice(1, -1) : raw);
      }
      if (tag === 'li' && top.tag === 'li') pop();
      const node = { tag, at, kids: [] };
      stack.at(-1).kids.push(node);
      if (VOID.test(tag) || m[0].endsWith('/>')) continue;
      // What a dropped tag holds goes with it: the reader carries on at its end tag. The text is lowercased once, not
      // at each dropped tag, and its places are read as before (a few letters lowercase to two).
      if (DROP.test(tag)) { lower ??= html.toLowerCase(); const end = lower.indexOf(`</${tag}`, i); i = end < 0 ? html.length : end; }
      else push(node);
    } else if (m[0][0] !== '<' || m[0] === '<') top.kids.push(decodeHtmlEntities(m[0]));
  }
  return root;
}
const tree = (html) => typeof DOMParser === 'function' ? fromDom(new DOMParser().parseFromString(html, 'text/html').body) : plainTree(html);

const textOf = (n) => typeof n === 'string' ? n : n.tag === 'br' ? '\n' : n.kids.map(textOf).join('');
// Backticks one more than the longest run inside, and at least min.
const ticks = (s, min) => '`'.repeat(Math.max(min, ...(s.match(/`+/g) || []).map((r) => r.length + 1)));
// The spaces before, the words, and the spaces after. One pass from each end: /^(\s*)([\s\S]*?)(\s*)$/ tried the end
// spaces again at every space inside, so a long run of &nbsp; or <br> in a bold or a link took time in its square.
const edges = (s) => {
  const from = s.search(/\S/);
  if (from < 0) return [s, '', ''];
  let to = s.length;
  while (/\s/.test(s[to - 1])) to--;
  return [s.slice(0, from), s.slice(from, to), s.slice(to)];
};
// Marks hug their words: spaces stay outside, and a mark around nothing is none.
const wrap = (mark, s) => { const m = edges(s); return m[1] ? `${m[0]}${mark}${m[1]}${mark}${m[2]}` : s; };
const weight = (n) => /font-weight\s*:\s*(?:bold|[6-9]00)/i.test(n.at.style || '');
const slant = (n) => /font-style\s*:\s*italic/i.test(n.at.style || '');
// These values came from HTML already. Quoting Markdown's syntax also keeps literal entities through its reader.
const mdDest = (s) => linkDest(s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`));
const mdAlt = (s) => s.replace(/[&\\[\]]/g, (c) => `&#${c.charCodeAt(0)};`);
// \n in inline output is a line break the paragraph writes as a backslash break.
function inline(n) {
  if (typeof n === 'string') return n.replace(/[\t\n\r ]+/g, ' ').replace(/\u00a0/g, ' ')
    .replace(/[\\`*_[\]<~]|&(?=(?:#\d{1,7}|#x[\da-f]{1,6}|[a-z][a-z\d]{1,31});)/gi, '\\$&');
  const t = n.tag, inner = () => n.kids.map(inline).join('');
  if (DROP.test(t)) return '';
  if (t === 'br') return '\n';
  if (t === 'img') return n.at.src && safeUrl(n.at.src) ? `![${mdAlt(n.at.alt || '')}](${mdDest(n.at.src)})` : '';
  if (t === 'code' || t === 'kbd' || t === 'samp' || t === 'tt') { const s = textOf(n).replace(/\s+/g, ' '); if (!s.trim()) return s; const f = ticks(s, 1), pad = /^`|`$/.test(s) ? ' ' : ''; return `${f}${pad}${s}${pad}${f}`; }
  if (t === 'a') {
    const s = inner(), href = n.at.href?.trim(), m = edges(s);
    return href && m[1] && !href.startsWith('#') && safeUrl(href) ? `${m[0]}[${m[1]}](${mdDest(href)})${m[2]}` : s;
  }
  if ((t === 'b' || t === 'strong') && !/font-weight\s*:\s*(?:normal|[1-4]00)/i.test(n.at.style || '')) return wrap('**', inner());
  if (t === 'i' || t === 'em') return wrap('_', inner());
  if (t === 's' || t === 'del' || t === 'strike') return wrap('~~', inner());
  if (t === 'span' && weight(n)) return wrap('**', slant(n) ? wrap('_', inner()) : inner());
  if (t === 'span' && slant(n)) return wrap('_', inner());
  return inner();
}
// Line breaks at a paragraph's edges go; they are taken off pair by pair, as /(?:\\\n)+$/ tried them from every break.
const BREAK = '\\\n';
const para = (s) => {
  const t = s.split('\n').map((l) => l.trim()).join(BREAK);
  let from = 0, to = t.length;
  while (t.startsWith(BREAK, from)) from += 2;
  while (to - from >= 2 && t.startsWith(BREAK, to - 2)) to -= 2;
  return t.slice(from, to).trim();
};
const BLOCK = /^(?:address|article|aside|blockquote|body|center|dd|details|div|dl|dt|figcaption|figure|footer|h[1-6]|header|hr|html|li|main|nav|ol|p|pre|section|summary|table|ul)$/;
// An inline wrapper holding paragraphs (a word processor's <b> around the whole copy) is read as a container.
// Kept per element: blocks() asks again at each wrapper it opens, and each ask read the whole of what it holds.
const held = new WeakMap();
const holdsBlock = (n) => {
  if (typeof n === 'string') return false;
  let h = held.get(n);
  if (h === undefined) held.set(n, h = n.kids.some((c) => typeof c !== 'string' && (BLOCK.test(c.tag) || holdsBlock(c))));
  return h;
};
const indent = (s, pad) => s.split('\n').map((l, k) => (k && l ? pad + l : l)).join('\n');
function blocks(n) {
  const out = []; let run = '';
  const flush = () => { const p = para(run); if (p) out.push(p); run = ''; };
  for (const k of n.kids) {
    if (typeof k === 'string' || (!BLOCK.test(k.tag) && !(holdsBlock(k) && !DROP.test(k.tag)))) { run += inline(k); continue; }
    flush();
    if (!BLOCK.test(k.tag)) { out.push(...blocks(k)); continue; }
    const b = block(k);
    if (b) out.push(b);
  }
  flush();
  return out;
}
function block(n) {
  const t = n.tag;
  if (/^h[1-6]$/.test(t)) { const s = para(n.kids.map(inline).join('')).replace(/\\\n/g, ' '); return s && `${'#'.repeat(+t[1])} ${s}`; }
  if (t === 'hr') return '---';
  if (t === 'pre') { const s = textOf(n).replace(/\r\n?/g, '\n').replace(/^\n|\n$/g, ''); if (!s.trim()) return ''; const f = ticks(s, 3); return `${f}\n${s}\n${f}`; }
  if (t === 'blockquote') { const s = blocks(n).join('\n\n'); return s && s.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n'); }
  if (t === 'ul' || t === 'ol') {
    let k = t === 'ol' ? parseInt(n.at.start, 10) || 1 : 0;
    const items = n.kids.filter((c) => typeof c !== 'string' && (c.tag === 'li' || c.tag === 'ul' || c.tag === 'ol')).map((c) => {
      if (c.tag !== 'li') return indent(block(c), '  ').replace(/^/, '  ');
      const mark = t === 'ol' ? `${k++}. ` : '- ', body = blocks(c).join('\n');
      return `${mark}${indent(body, ' '.repeat(mark.length))}`;
    });
    return items.join('\n');
  }
  if (t === 'table') {
    const rows = [], walk = (c) => { if (typeof c === 'string') return; if (c.tag === 'tr') rows.push(c.kids.filter((d) => typeof d !== 'string' && (d.tag === 'td' || d.tag === 'th'))); else if (c.tag !== 'table') c.kids.forEach(walk); };
    n.kids.forEach(walk);
    const cells = rows.map((r) => r.map((d) => para(d.kids.map(inline).join('')).replace(/\\\n/g, ' ').replace(/\|/g, '\\|'))).filter((r) => r.length);
    if (!cells.length) return '';
    const width = Math.max(...cells.map((r) => r.length)), line = (r) => `| ${[...r, ...Array(width - r.length).fill('')].join(' | ')} |`;
    return [line(cells[0]), line(Array(width).fill('---')), ...cells.slice(1).map(line)].join('\n');
  }
  return blocks(n).join('\n\n');
}
export function htmlToMarkdown(html) {
  return blocks(tree(String(html ?? ''))).join('\n\n').trim();
}
const rich = (n) => typeof n !== 'string' && (RICH.test(n.tag) || n.kids.some(rich));
// The paste over the selection, or null when the clipboard has no HTML, or HTML with no formatting the Markdown can keep:
// then the plain text goes in as before. Markdown of more than one line goes on its own lines, as a pasted table does.
export function mdPasteRich(v, s, e, html) {
  if (!html || !rich(tree(String(html)))) return null;
  const md = htmlToMarkdown(html);
  if (!md) return null;
  const before = v.slice(0, s), after = v.slice(e), lines = md.includes('\n') || /^(?:#|>|- |\d+\. |```|\|)/.test(md);
  const lead = !lines || !before.trim() || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const tail = !lines || !after ? '' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const at = before.length + lead.length + md.length;
  return { value: before + lead + md + tail + after, start: at, end: at };
}
