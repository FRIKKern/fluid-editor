// Rich text pasted into a Markdown field (ours, not read on the oracle): the clipboard's HTML, from a web page, a word
// processor or an email, is walked tag by tag and written as Markdown. Styles, scripts, comments, classes and empty
// wrappers go; every address passes the reader's safeUrl, so a javascript: link or picture leaves only its words.
import { safeUrl } from './markdown.js';
import { linkDest } from './markdown-edit.js';

const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
const DROP = /^(?:script|style|template|noscript|head|title|meta|link|iframe|object|svg|math|button|select|textarea)$/;
const BLOCK = /^(?:address|article|aside|blockquote|body|center|dd|details|dialog|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|html|li|main|nav|ol|p|pre|section|summary|table|tbody|thead|tfoot|tr|td|th|ul)$/;
const FORMAT = /^(?:h[1-6]|a|ul|ol|li|blockquote|code|pre|kbd|samp|tt|table|img|s|del|strike)$/;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#\d{1,7}|#x[\da-f]{1,6}|[a-z][a-z\d]{1,31});?/gi, (m, e) => {
  if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
const ATTR = /([^\s=/"'<>]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;
const attrsOf = (s) => Object.fromEntries([...s.matchAll(ATTR)].map(([, k, v = '']) => [k.toLowerCase(), decode(v.replace(/^["']|["']$/g, ''))]));

// A plain parser for Node (the editor uses DOMParser): tags, text, comments; script and style skip to their end tag,
// a closing tag closes back to its opener, and a new li or p closes the open one.
function parse(html) {
  const root = { tag: 'body', attrs: {}, kids: [] }, stack = [root];
  const re = /<!--[\s\S]*?(?:-->|$)|<[!?][^>]*>?|<(\/?)([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|[^<]+|</gi;
  for (let m; (m = re.exec(html));) {
    if (!m[2]) { if (!/^<[!?]/.test(m[0])) stack.at(-1).kids.push(decode(m[0])); continue; }
    const tag = m[2].toLowerCase(), tags = stack.map((n) => n.tag);
    if (m[1]) { const i = tags.lastIndexOf(tag); if (i > 0) stack.length = i; continue; }
    if (/^(?:script|style|textarea|title)$/.test(tag)) { const end = html.toLowerCase().indexOf(`</${tag}`, re.lastIndex); re.lastIndex = end < 0 ? html.length : end; continue; }
    if (tag === 'li' && tags.lastIndexOf('li') > Math.max(tags.lastIndexOf('ul'), tags.lastIndexOf('ol'))) stack.length = tags.lastIndexOf('li');
    if (tag === 'p' && stack.at(-1).tag === 'p') stack.pop();
    const el = { tag, attrs: attrsOf(m[3]), kids: [] };
    stack.at(-1).kids.push(el);
    if (!VOID.test(tag) && !/\/\s*$/.test(m[3])) stack.push(el);
  }
  return root;
}
// The browser's parse, read into the same shape.
const fromDom = (n) => n.nodeType === 3 ? n.nodeValue : n.nodeType !== 1 ? '' : {
  tag: n.localName, kids: [...n.childNodes].map(fromDom).filter((k) => k !== ''),
  attrs: Object.fromEntries(['href', 'src', 'alt', 'start', 'style'].map((k) => [k, n.getAttribute(k) ?? '']).filter(([, v]) => v)),
};

const esc = (s) => s.replace(/[\\`*_[\]<]/g, '\\$&').replace(/&(?=#?\w+;)/g, '\\&');
const textOf = (k) => typeof k === 'string' ? k : k.tag === 'br' ? '\n' : DROP.test(k.tag) ? '' : k.kids.map(textOf).join('');
const has = (k, test) => typeof k !== 'string' && (test(k) || k.kids.some((c) => has(c, test)));
const styleOf = (k) => (k.attrs.style || '').toLowerCase();
// A bold or italic tag, or a span styled so (Google Docs); a heading or cell's own style is not read.
const isBold = (k) => /^(?:b|strong)$/.test(k.tag) ? !/font-weight:\s*(?:normal|[1-4]00)/.test(styleOf(k)) : !BLOCK.test(k.tag) && /font-weight:\s*(?:bold|[6-9]00)/.test(styleOf(k));
const isItalic = (k) => /^(?:i|em|cite|var)$/.test(k.tag) ? !/font-style:\s*normal/.test(styleOf(k)) : !BLOCK.test(k.tag) && /font-style:\s*italic/.test(styleOf(k));
// Spaces and line breaks at a mark's edges go outside it, and a mark round nothing goes.
const edges = (s, f) => { const m = s.match(/^((?:\s|\\\n)*)([\s\S]*?)((?:\s|\\\n)*)$/); return m[2] ? `${m[1]}${f(m[2])}${m[3]}` : s; };
const wrap = (mark, s) => edges(s, (c) => `${mark}${c}${mark}`);
const tick = (s) => { const run = '`'.repeat(Math.max(0, ...(s.match(/`+/g) || []).map((r) => r.length)) + 1), pad = /^`|`$/.test(s) ? ' ' : ''; return `${run}${pad}${s}${pad}${run}`; };

function inline(k, on = {}) {
  if (typeof k === 'string') return esc(k.replace(/\s+/g, ' '));
  const { tag, attrs } = k;
  if (DROP.test(tag) || /mso-list:\s*ignore/.test(styleOf(k))) return '';
  if (tag === 'br') return '\\\n';
  if (tag === 'img') return attrs.src && safeUrl(attrs.src) ? `![${esc(attrs.alt || '')}](${linkDest(attrs.src)})` : esc(attrs.alt || '');
  if (/^(?:code|kbd|samp|tt)$/.test(tag)) { const t = textOf(k).replace(/\s+/g, ' '); return t.trim() ? tick(t) : t; }
  const now = { ...on, b: on.b || isBold(k), i: on.i || isItalic(k), s: on.s || /^(?:s|del|strike)$/.test(tag) };
  let s = k.kids.map((c) => inline(c, now)).join('');
  if (now.s && !on.s) s = wrap('~~', s);
  if (now.i && !on.i) s = wrap('_', s);
  if (now.b && !on.b) s = wrap('**', s);
  if (tag === 'a' && attrs.href && safeUrl(attrs.href) && s.trim()) s = edges(s, (c) => `[${c}](${linkDest(attrs.href.trim())})`);
  return s;
}
// A paragraph's lines, trimmed, with a list, heading or quote marker at its start escaped so it stays words.
const para = (s) => s.replace(/ {2,}/g, ' ').split('\n').map((l) => l.replace(/^ +| +$/g, '')).join('\n').replace(/^\\\n|\\\n$/g, '').trim()
  .replace(/^([#>+-])(?= |$)/, '\\$1').replace(/^(\d{1,9})([.)])(?= |$)/, '$1\\$2');
const indent = (s, n) => s.replace(/\n(?=.)/g, `\n${' '.repeat(n)}`);
const isList = (s) => /^ *(?:[-*+]|\d{1,9}[.)]) /.test(s);
// Blocks a blank line apart; list after list stays one list, and in a list item (tight) a list under words is its child.
const join = (parts, tight) => parts.reduce((out, p, i) => i ? out + (isList(p) && (tight || isList(parts[i - 1])) ? '\n' : '\n\n') + p : p, '');

// The blocks of a container: inline runs between blocks are paragraphs; an inline wrapper round blocks
// (Google Docs wraps a whole copy in one <b>) is passed through.
function blocks(kids) {
  const out = [];
  let run = [];
  const flush = () => { const t = para(run.join('')); if (t) out.push(t); run = []; };
  for (const k of kids) {
    if (typeof k === 'string' || DROP.test(k.tag) || (!BLOCK.test(k.tag) && !has(k, (c) => BLOCK.test(c.tag)))) { run.push(inline(k)); continue; }
    flush();
    const b = BLOCK.test(k.tag) ? block(k) : join(blocks(k.kids));
    if (b) out.push(b);
  }
  flush();
  return out;
}
function block(k) {
  const { tag } = k, h = tag.match(/^h([1-6])$/);
  if (h) { const t = k.kids.map((c) => inline(c, { b: true })).join('').replace(/\\\n/g, ' ').replace(/\s+/g, ' ').trim(); return t && `${'#'.repeat(+h[1])} ${t}`; }
  if (tag === 'hr') return '---';
  if (tag === 'pre') { const t = textOf(k).replace(/\n$/, ''), fence = '`'.repeat(Math.max(3, ...(t.match(/`{3,}/g) || []).map((r) => r.length + 1))); return t.trim() ? `${fence}\n${t}\n${fence}` : ''; }
  if (tag === 'blockquote') { const t = join(blocks(k.kids)); return t && t.split('\n').map((l) => l ? `> ${l}` : '>').join('\n'); }
  if (tag === 'ul' || tag === 'ol') return list(k);
  if (tag === 'li') return list({ tag: 'ul', attrs: {}, kids: [k] });
  if (tag === 'table') return table(k);
  // A Word list paragraph: its hidden bullet is dropped and its level read from the style.
  const lv = /mso-list:\s*\S+\s+level(\d)/.exec(styleOf(k));
  if (tag === 'p' && lv && has(k, (c) => /mso-list:\s*ignore/.test(styleOf(c)))) { const t = join(blocks(k.kids)); return t && `${'    '.repeat(+lv[1] - 1)}${/\d/.test(textOf(k).trimStart()[0] || '') ? '1.' : '-'} ${t}`; }
  return join(blocks(k.kids));
}
function list(k) {
  let n = parseInt(k.attrs.start, 10), out = '', width = 2;
  if (!(n >= 0)) n = 1;
  for (const li of k.kids) {
    if (typeof li === 'string') { if (li.trim()) out += `${out ? '\n' : ''}- ${para(esc(li.replace(/\s+/g, ' ')))}`; continue; }
    if (li.tag === 'ul' || li.tag === 'ol') { const sub = list(li); if (sub) out += out ? `\n${' '.repeat(width)}${indent(sub, width)}` : sub; continue; }
    const mark = k.tag === 'ol' ? `${n++}. ` : '- ', body = join(li.tag === 'li' ? blocks(li.kids) : blocks([li]), true);
    if (!body) continue;
    width = mark.length;
    out += `${out ? '\n' : ''}${mark}${indent(body, width)}`;
  }
  return out;
}
// A grid of two or more rows and columns is a table; one row or column, or one holding a table (an email's
// layout), gives its cells as blocks.
function table(k) {
  const rows = [], cells = [];
  const walk = (n) => { for (const c of n.kids) if (typeof c !== 'string') { if (c.tag === 'tr') rows.push(c.kids.filter((x) => typeof x !== 'string' && /^t[dh]$/.test(x.tag))); else if (!/^(?:table|t[dh])$/.test(c.tag)) walk(c); } };
  walk(k);
  const width = Math.max(0, ...rows.map((r) => r.length));
  if (rows.length < 2 || width < 2 || rows.some((r) => r.some((c) => has(c, (x) => x.tag === 'table')))) {
    for (const r of rows) for (const c of r) cells.push(...blocks(c.kids));
    return join(cells);
  }
  const line = (r) => `| ${[...r, ...Array(width - r.length).fill('')].join(' | ')} |`;
  const text = rows.map((r) => r.map((c) => join(blocks(c.kids)).replace(/\\?\n+/g, ' ').replace(/\|/g, '\\|')));
  return [line(text[0]), line(Array(width).fill('---')), ...text.slice(1).map(line)].join('\n');
}

const treeOf = (html) => typeof DOMParser === 'function' ? fromDom(new DOMParser().parseFromString(html, 'text/html').body) : parse(html);
const toMarkdown = (root) => join(blocks(root.kids)).trim();
export const htmlToMarkdown = (html) => toMarkdown(treeOf(String(html ?? '')));
// The paste: null when the clipboard has no HTML or HTML with no formatting in it (a code editor's coloured lines), so
// the plain text goes in as typed. Else the Markdown goes over the selection, the caret after it; more than one line, or
// a heading, list, quote, table, fence or rule, goes on its own lines with a blank one between it and text around it.
export function mdPasteRich(v, s, e, html) {
  const root = html ? treeOf(String(html)) : null;
  if (!root || !has(root, (k) => FORMAT.test(k.tag) || isBold(k) || isItalic(k))) return null;
  const md = toMarkdown(root);
  if (!md) return null;
  const own = /\n|^(?:#|> |[-+] |\d{1,9}\. |\||```|---$)/.test(md), before = v.slice(0, s), after = v.slice(e);
  const lead = !own || !before.trim() || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const tail = !own || !after.trim() || after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const at = before.length + lead.length + md.length;
  return { value: before + lead + md + tail + after, start: at, end: at };
}
