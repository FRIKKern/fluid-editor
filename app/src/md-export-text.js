// Export Markdown's Text-block parts (export-markdown.js), ours: a table as a pipe table, a callout as a GitHub-style alert
// and an Accordion item as a <details> section, so tools that read GitHub's Markdown keep them whole. A table with a merged
// cell (colspan or rowspan) cannot be a pipe table: tableMarkdown gives null and the caller keeps its HTML.
// Also the small helpers export-markdown.js shares. Nothing imported, so it loads first.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] !== '#' ? ENT[e.toLowerCase()] ?? m
  : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))));
// Plain words: the marks Markdown reads as formatting are escaped.
export const esc = (t) => String(t ?? '').replace(/([\\`*_[\]])/g, '\\$1');
export const url = (u) => String(u).replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
export const attr = (tag, name) => { const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return m ? decode(m[2] ?? m[3] ?? m[4]) : null; };
const htmlEsc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// One cell's words on one line: bold, italic, struck, code and links kept, a line break as <br>, pipes escaped.
function cellMarkdown(html) {
  const links = [];
  let s = '';
  for (const [, tag, text] of String(html).matchAll(/(<[^>]*>)|([^<]+)/g)) {
    if (text != null) { s += esc(decode(text).replace(/\s+/g, ' ')); continue; }
    const m = /^<(\/?)([a-z0-9]+)/i.exec(tag);
    if (!m) continue;
    const close = !!m[1], name = m[2].toLowerCase();
    if (name === 'br' || ((name === 'p' || name === 'div' || name === 'li') && !close && s.trim())) s += '<br>';
    else if (name === 'strong' || name === 'b') s += '**';
    else if (name === 'em' || name === 'i') s += '*';
    else if (name === 's' || name === 'del' || name === 'strike') s += '~~';
    else if (name === 'code') s += '`';
    else if (name === 'a') {
      if (!close) { const href = attr(tag, 'href'); links.push(href); if (href) s += '['; }
      else { const href = links.pop(); if (href) s += `](${url(href)})`; }
    }
  }
  return s.trim().replace(/^(<br>)+|(<br>)+$/g, '').replace(/\|/g, '\\|');
}

const ALIGN = { left: ':---', center: ':---:', right: '---:' };
const alignOf = (tag) => (attr(tag, 'align') || /text-align\s*:\s*(left|center|right)/i.exec(attr(tag, 'style') || '')?.[1] || '').toLowerCase();

// A table's HTML as a pipe table: the first row is the header (its th cells, or its first row's cells), each column
// aligned as its header cell is. null for a merged cell or no rows.
export function tableMarkdown(html) {
  const rows = [...String(html || '').matchAll(/<tr\b[^>]*>([\s\S]*?)(?=<tr\b|<\/table>|$)/gi)]
    .map(([, r]) => [...r.matchAll(/<t[dh]\b([^>]*)>([\s\S]*?)(?=<t[dh]\b|<\/tr>|$)/gi)].map(([, a, inner]) => ({ tag: ` ${a}`, inner: inner.replace(/<\/t[dh]>\s*$/i, '') })))
    .filter((r) => r.length);
  if (!rows.length || rows.some((r) => r.some((c) => Number(attr(c.tag, 'colspan') || 1) > 1 || Number(attr(c.tag, 'rowspan') || 1) > 1))) return null;
  const width = Math.max(...rows.map((r) => r.length));
  const line = (cells) => `| ${Array.from({ length: width }, (_, k) => (cells[k] != null ? cellMarkdown(cells[k].inner) : '')).join(' | ')} |`;
  const rule = `| ${Array.from({ length: width }, (_, k) => ALIGN[rows[0][k] ? alignOf(rows[0][k].tag) : ''] || '---').join(' | ')} |`;
  return [line(rows[0]), rule, ...rows.slice(1).map(line)].join('\n');
}

// A callout's kind as GitHub's alert word; Quote is a plain quote.
const ALERT = { note: 'NOTE', tip: 'TIP', success: 'TIP', warning: 'WARNING', important: 'IMPORTANT', question: 'NOTE', example: 'NOTE' };
// A callout Text block as an alert: the kind's line, its title in bold (left off when it only repeats the alert's word),
// then its words (Markdown) as the quote's lines.
export function alertMarkdown(kind, title, body) {
  const word = kind === 'quote' ? '' : ALERT[kind] || 'NOTE', t = String(title ?? '').trim();
  const lines = [...(word ? [`[!${word}]`] : []), ...(t && t.toUpperCase() !== word ? [`**${esc(t)}**`] : []), ...String(body ?? '').split('\n')];
  return lines.map((l) => (l ? `> ${l}` : '>')).join('\n').replace(/\n>$/, '');
}

// An Accordion item as a section a reader opens: its title in <summary>, its words (Markdown) after a blank line.
export const detailsMarkdown = (title, body) => `<details>\n<summary>${htmlEsc(title)}</summary>\n${body ? `\n${body}\n` : ''}\n</details>`;
