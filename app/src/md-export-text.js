// Export Markdown's Text and Accordion forms (export-markdown.js, ours): a Text block's table as a Markdown pipe table, a
// callout as a GitHub alert ('> [!NOTE]', its title as the first line) and an Accordion item as <details><summary>, so
// tools that read GitHub's Markdown show them. A table with merged cells (colspan or rowspan) stays HTML. Nothing imported.

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] !== '#' ? ENT[e.toLowerCase()] ?? m
  : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))));
const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (tag, name) => { const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return m ? decode(m[2] ?? m[3] ?? m[4]) : null; };

// One cell's words: bold, italic, strike, code, links and line breaks (as <br>) kept, pipes and Markdown's marks escaped.
function cellMarkdown(html) {
  const links = [];
  let s = '';
  for (const [, tag, text] of String(html).matchAll(/(<[^>]*>)|([^<]+)/g)) {
    if (text != null) { s += decode(text).replace(/\s+/g, ' ').replace(/([\\`*_[\]|])/g, '\\$1'); continue; }
    const m = /^<(\/?)([a-z0-9]+)/i.exec(tag);
    if (!m) continue;
    const close = !!m[1], name = m[2].toLowerCase();
    if (name === 'br') s += '<br>';
    else if (name === 'p' || name === 'div' || name === 'li') { if (close) s += '<br>'; }
    else if (name === 'strong' || name === 'b') s += '**';
    else if (name === 'em' || name === 'i') s += '*';
    else if (name === 's' || name === 'del' || name === 'strike') s += '~~';
    else if (name === 'code') s += '`';
    else if (name === 'a') {
      if (!close) { const href = attr(tag, 'href'); links.push(href); if (href) s += '['; }
      else { const href = links.pop(); if (href) s += `](${href.replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29')})`; }
    }
  }
  return s.replace(/(<br>\s*)+$/, '').replace(/\s+/g, ' ').trim();
}

const alignOf = (tag) => {
  const a = (attr(tag, 'align') || /text-align\s*:\s*(left|center|right)/i.exec(attr(tag, 'style') || '')?.[1] || '').toLowerCase();
  return a === 'center' ? ':---:' : a === 'right' ? '---:' : a === 'left' ? ':---' : '---';
};

// A <table> as a pipe table: the header from its th row, else its first row; null when a cell spans rows or columns.
export function tableMarkdown(tableHtml) {
  const html = String(tableHtml || '');
  if (/<table[\s>]/i.test(html.replace(/^\s*<table/i, ''))) return null; // a table inside a table stays HTML
  const rows = [...html.matchAll(/<tr[\s>][^]*?<\/tr>/gi)].map(([tr]) => [...tr.matchAll(/(<t([hd])\b[^>]*>)([^]*?)<\/t[hd]>/gi)]);
  if (!rows.length || !rows[0].length) return null;
  if (rows.some((r) => r.some(([, tag]) => Number(attr(tag, 'colspan') || 1) > 1 || Number(attr(tag, 'rowspan') || 1) > 1))) return null;
  const n = Math.max(...rows.map((r) => r.length));
  const line = (cells) => `| ${Array.from({ length: n }, (_, i) => cells[i] ?? '').join(' | ')} |`;
  const [head, ...body] = rows;
  const align = Array.from({ length: n }, (_, i) => (body[0]?.[i] || head[i] ? alignOf((body[0]?.[i] || head[i])[1]) : '---'));
  return [line(head.map((c) => cellMarkdown(c[3]))), `| ${align.join(' | ')} |`, ...body.map((r) => line(r.map((c) => cellMarkdown(c[3]))))].join('\n');
}

// A Text block's HTML with its tables split out: md(html) writes the words, a table is a pipe table or, merged, its HTML.
// left, when given, names the tables kept as HTML.
export function withTables(html, md, left) {
  const s = String(html || ''), parts = [];
  let from = 0;
  for (const m of s.matchAll(/<table[\s>]/gi)) {
    if (m.index < from) continue;
    let depth = 0, to = -1;
    for (const t of s.slice(m.index).matchAll(/<(\/?)table\b[^>]*>/gi)) {
      depth += t[1] ? -1 : 1;
      if (!depth) { to = m.index + t.index + t[0].length; break; }
    }
    if (to < 0) break;
    parts.push(md(s.slice(from, m.index)));
    const table = s.slice(m.index, to);
    const pipe = tableMarkdown(table);
    if (pipe == null) left?.push('a table with merged cells (kept as HTML)');
    parts.push(pipe ?? table.trim());
    from = to;
  }
  if (!from) return md(s);
  parts.push(md(s.slice(from)));
  return parts.filter(Boolean).join('\n\n');
}

// A Text callout's kind as the alert GitHub knows; Quote is a plain quote.
const ALERT = { note: 'NOTE', tip: 'TIP', important: 'IMPORTANT', warning: 'WARNING', success: 'TIP', question: 'NOTE', example: 'NOTE' };
export function alertMarkdown(kind, title, body) {
  const head = ALERT[kind] ? [`[!${ALERT[kind]}]`] : [];
  const t = String(title ?? '').trim().replace(/([\\`*_[\]])/g, '\\$1');
  const lines = [...head, ...(t ? [`**${t}**`] : []), ...String(body ?? '').split('\n')];
  return lines.map((l) => (l ? `> ${l}` : '>')).join('\n');
}

// An Accordion item: its title as the summary, its description below in Markdown.
export const detailsMarkdown = (title, body) => `<details>\n<summary>${escHtml(title)}</summary>${body ? `\n\n${body}\n` : ''}\n</details>`;
