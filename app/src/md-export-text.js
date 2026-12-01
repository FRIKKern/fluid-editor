// Export Markdown's Text and Accordion parts (ours): a Text block's table as a pipe table, a callout as a GitHub alert and an
// Accordion item as a <details> section, so tools that read GitHub's Markdown keep them whole. Nothing imported.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] !== '#' ? ENT[e.toLowerCase()] ?? m
  : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))));
const esc = (t) => String(t ?? '').replace(/([\\`*_[\]|])/g, '\\$1');
const htmlEsc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const url = (u) => String(u).replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\|/g, '%7C');
const attr = (tag, name) => { const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return m ? decode(m[2] ?? m[3] ?? m[4]) : null; };
const alignOf = (tag) => (attr(tag, 'align') || /text-align\s*:\s*(left|center|right)/i.exec(attr(tag, 'style') || '')?.[1] || '').toLowerCase();
const RULE = { left: ':---', center: ':---:', right: '---:' };

// A <table> as a pipe table: the first row is the header (its th cells, or the first row as it is), bold, italics, struck
// words, code, links and line breaks kept in the cells, pipes escaped, each column aligned as its cells are. null for a
// table with merged cells (colspan or rowspan above 1) or a table inside a cell, which only HTML can hold.
export function tableMarkdown(tableHtml) {
  const rows = [], links = [];
  let row = null, cell = null, depth = 0;
  for (const [, tag, text] of String(tableHtml || '').matchAll(/(<[^>]*>)|([^<]+)/g)) {
    if (text != null) { if (cell) cell.md += esc(decode(text).replace(/\s+/g, ' ')); continue; }
    const m = /^<(\/?)([a-z0-9]+)/i.exec(tag);
    if (!m) continue;
    const close = !!m[1], name = m[2].toLowerCase();
    if (name === 'table') { depth += close ? -1 : 1; if (depth > 1) return null; continue; }
    if (name === 'tr') { if (!close) rows.push(row = []); cell = null; }
    else if (name === 'td' || name === 'th') {
      if (close) { cell = null; continue; }
      if (Number(attr(tag, 'colspan') || 1) > 1 || Number(attr(tag, 'rowspan') || 1) > 1) return null;
      if (!row) rows.push(row = []);
      row.push(cell = { md: '', align: alignOf(tag) });
    } else if (!cell) continue;
    else if (name === 'br') cell.md += '<br>';
    else if (name === 'p' || name === 'div' || name === 'li') { if (close && cell.md.trim()) cell.md += '<br>'; }
    else if (name === 'strong' || name === 'b') cell.md += '**';
    else if (name === 'em' || name === 'i') cell.md += '*';
    else if (name === 's' || name === 'del' || name === 'strike') cell.md += '~~';
    else if (name === 'code') cell.md += '`';
    else if (name === 'a') {
      if (!close) { const href = attr(tag, 'href'); links.push(href); if (href) cell.md += '['; }
      else { const href = links.pop(); if (href) cell.md += `](${url(href)})`; }
    }
  }
  const full = rows.filter((r) => r.length);
  if (!full.length) return '';
  const cols = Math.max(...full.map((r) => r.length));
  const text = (c) => (c ? c.md.replace(/\s+/g, ' ').replace(/(\s*<br>\s*)+$/, '').trim() : '');
  const line = (r) => `| ${Array.from({ length: cols }, (_, i) => text(r[i])).join(' | ')} |`;
  const rule = Array.from({ length: cols }, (_, i) => RULE[full.map((r) => r[i]?.align).find(Boolean)] || '---');
  return [line(full[0]), `| ${rule.join(' | ')} |`, ...full.slice(1).map(line)].join('\n');
}

// A Text callout's kind as GitHub's alert word: Success reads as a tip; Question and Example as a note; Quote has none.
const ALERT = { note: 'NOTE', tip: 'TIP', success: 'TIP', warning: 'WARNING', important: 'IMPORTANT', question: 'NOTE', example: 'NOTE' };

// A callout as a GitHub alert ('> [!TIP]'), its title bold on the first line (left out when it only repeats the alert's
// word), then its words. A Quote callout is a plain quote.
export function alertMarkdown(kind, title, body) {
  const word = kind === 'quote' ? '' : ALERT[kind] || 'NOTE', t = String(title ?? '').trim(), b = String(body ?? '').trim();
  const head = [word && `[!${word}]`, t && t.toUpperCase() !== word && `**${esc(t)}**`].filter(Boolean);
  return [...head, ...(b ? b.split('\n') : [])].map((l) => (l ? `> ${l}` : '>')).join('\n');
}

// An Accordion item as a <details> section: its title as the summary, its description, in Markdown, inside.
export const detailsMarkdown = (title, body) => {
  const b = String(body ?? '').trim();
  return `<details>\n<summary>${htmlEsc(title)}</summary>\n${b ? `\n${b}\n` : ''}\n</details>`;
};
