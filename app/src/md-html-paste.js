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
const TOKEN = /<!--[\s\S]*?(?:-->|$)|<![^>]*>|<\/([a-z][\w:-]*)\s*>|<([a-z][\w:-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|[^<]+|</gi;
const ATTR = /([^\s=/>]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;
function plainTree(html) {
  const root = { tag: 'body', at: {}, kids: [] }, stack = [root], re = new RegExp(TOKEN);
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const top = stack.at(-1);
    if (m[1]) {
      const name = m[1].toLowerCase(), k = stack.findLastIndex((n) => n.tag === name);
      if (k > 0) stack.length = k;
    } else if (m[2]) {
      const tag = m[2].toLowerCase(), at = {};
      for (const [, key, raw = ''] of m[3].matchAll(ATTR)) {
        const name = key.toLowerCase();
        if (!KEEP_AT.includes(name) || Object.hasOwn(at, name)) continue;
        const quoted = raw.length >= 2 && (raw[0] === '"' || raw[0] === "'") && raw.at(-1) === raw[0];
        at[name] = decodeHtmlEntities(quoted ? raw.slice(1, -1) : raw);
      }
      if (tag === 'li' && top.tag === 'li') stack.pop();
      const node = { tag, at, kids: [] };
      stack.at(-1).kids.push(node);
      if (VOID.test(tag) || m[0].endsWith('/>')) continue;
      // What a dropped tag holds goes with it: the reader carries on at its end tag.
      if (DROP.test(tag)) { const end = html.toLowerCase().indexOf(`</${tag}`, re.lastIndex); re.lastIndex = end < 0 ? html.length : end; }
      else stack.push(node);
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
const holdsBlock = (n) => typeof n !== 'string' && n.kids.some((c) => typeof c !== 'string' && (BLOCK.test(c.tag) || holdsBlock(c)));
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
