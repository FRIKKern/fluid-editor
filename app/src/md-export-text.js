// Export Markdown's Text and Accordion forms (ours, so the words travel to other tools whole): a Text table as a pipe table,
// a callout as a GitHub-style alert, an Accordion item as a <details> section that GitHub's Markdown opens. Nothing imported.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] !== '#' ? ENT[e.toLowerCase()] ?? m
  : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))));
const esc = (t) => String(t ?? '').replace(/([\\`*_[\]|])/g, '\\$1');
const htmlEsc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (tag, name) => { const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return m ? decode(m[2] ?? m[3] ?? m[4]) : null; };

// One cell's words: bold, italics, strikes, code, links and line breaks kept (<br>, as a pipe table allows), pipes escaped.
function cellMarkdown(html) {
  let s = '';
  const links = [];
  for (const [, tag, text] of String(html).matchAll(/(<[^>]*>)|([^<]+)/g)) {
    if (text != null) { s += esc(decode(text).replace(/\s+/g, ' ')); continue; }
    const m = /^<(\/?)([a-z0-9]+)/i.exec(tag);
    if (!m) continue;
    const close = !!m[1], name = m[2].toLowerCase();
    if (name === 'strong' || name === 'b') s += '**';
    else if (name === 'em' || name === 'i') s += '*';
    else if (name === 's' || name === 'del' || name === 'strike') s += '~~';
    else if (name === 'code') s += '`';
    else if (name === 'br' || (close && /^(p|div|li|h[1-6])$/.test(name))) s += '<br>';
    else if (name === 'a') {
      if (!close) { const href = attr(tag, 'href'); links.push(href); if (href) s += '['; }
      else { const href = links.pop(); if (href) s += `](${String(href).replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29')})`; }
    }
  }
  return s.replace(/\s+/g, ' ').replace(/^(\s|<br>)+|(\s|<br>)+$/g, '').replace(/\s*<br>\s*/g, '<br>');
}

const alignOf = (tag) => {
  const a = (attr(tag, 'align') || /text-align\s*:\s*(left|center|right)/i.exec(attr(tag, 'style') || '')?.[1] || '').toLowerCase();
  return a === 'center' ? ':---:' : a === 'right' ? '---:' : a === 'left' ? ':---' : '---';
};

// A <table> as a Markdown pipe table: the header its first row (th cells, or the first row's cells), columns aligned as that
// row's cells are. null for a table a pipe table cannot hold (merged cells, a table inside), kept as HTML by the caller.
export function tableMarkdown(tableHtml) {
  const html = String(tableHtml || '');
  if ((html.match(/<table\b/gi) || []).length !== 1) return null;
  if ([...html.matchAll(/<t[hd]\b[^>]*>/gi)].some(([t]) => Number(attr(t, 'colspan') || 1) > 1 || Number(attr(t, 'rowspan') || 1) > 1)) return null;
  const rows = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)(?=<tr\b|<\/table>|$)/gi)].map(([, row]) =>
    [...row.matchAll(/(<t[hd]\b[^>]*>)([\s\S]*?)(?=<t[hd]\b|<\/tr>|$)/gi)].map(([, tag, inner]) => ({ tag, md: cellMarkdown(inner.replace(/<\/t[hd]>[\s\S]*$/i, '')) })));
  const full = rows.filter((r) => r.length);
  if (!full.length) return null;
  const cols = Math.max(...full.map((r) => r.length));
  const line = (r) => `| ${Array.from({ length: cols }, (_, i) => r[i]?.md ?? '').join(' | ')} |`;
  const [head, ...body] = full;
  return [line(head), `| ${Array.from({ length: cols }, (_, i) => (head[i] ? alignOf(head[i].tag) : '---')).join(' | ')} |`, ...body.map(line)].join('\n');
}

// A Text callout's kind as GitHub's alert word; Quote, and a kind with no word, is a plain quote.
const ALERT = { note: 'NOTE', tip: 'TIP', warning: 'WARNING', important: 'IMPORTANT', success: 'TIP', question: 'NOTE', example: 'NOTE' };

// A callout as a GitHub-style alert: the marker, the title in bold (left out when it only repeats the marker), then the body.
export function alertMarkdown(kind, title, body) {
  const word = ALERT[kind], t = String(title ?? '').trim();
  const lines = [...(word ? [`[!${word}]`] : []), ...(t && t.toLowerCase() !== word?.toLowerCase() ? [`**${esc(t)}**`] : []), ...String(body ?? '').split('\n')];
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.map((l) => (l ? `> ${l}` : '>')).join('\n');
}

// An Accordion item as a section GitHub's Markdown opens: the title as its summary, the body in Markdown under it.
export const detailsMarkdown = (title, body) => `<details>\n<summary>${htmlEsc(title)}</summary>\n${body ? `\n${body}\n` : ''}\n</details>`;
