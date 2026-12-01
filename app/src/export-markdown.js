// Export Markdown (the developer menu, ours): the open page's words, headings, links, lists and pictures as one .md file,
// for moving them to another tool. Sections as the published page has them (hidden ones out), each read in desktop rows,
// then columns. A data: picture cannot travel in a text file: it is named in the file and in the editor's note. The file opens
// with front matter; Charts, Menus, Social Links and Maps are written as their content (md-export-blocks.js). A Text block's
// tables, callouts and Read more words and the Accordion's items keep their shape (md-export-text.js).
import { visibleSections } from './section-hide.js';
import { shownAt } from './block-schedule.js';
import { quoteOf } from './render.js';
import { fillTokens, tokenCtx } from './text-tokens.js';
import { tileOf } from './standin-tiles.js';
import { transcriptMarkdown } from './audio-transcript.js';
import { chartMarkdown, menuMarkdown, socialMarkdown, mapMarkdown, frontMatter } from './md-export-blocks.js';
import { hotListMarkdown } from './hotspots-list.js';
import { tableMarkdown, alertMarkdown, detailsMarkdown } from './md-export-text.js';
import { calloutOf } from './text-callout.js';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] !== '#' ? ENT[e.toLowerCase()] ?? m
  : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))));
// Plain words: the marks Markdown reads as formatting are escaped.
const esc = (t) => String(t ?? '').replace(/([\\`*_[\]])/g, '\\$1');
const url = (u) => String(u).replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
const attr = (tag, name) => { const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return m ? decode(m[2] ?? m[3] ?? m[4]) : null; };
const fence = (text, mode) => { const f = '`'.repeat(Math.max(3, ...[...String(text).matchAll(/`+/g)].map((m) => m[0].length + 1))); return `${f}${mode || ''}\n${String(text).replace(/\n$/, '')}\n${f}`; };

// The end of the table that opens at i (after its </table>, nested ones counted), or the text's end.
const tableEnd = (src, i) => {
  const re = /<(\/?)table\b[^>]*>/gi; let depth = 0, m;
  re.lastIndex = i;
  while ((m = re.exec(src))) if ((depth += m[1] ? -1 : 1) === 0) return re.lastIndex;
  return src.length;
};

// A Text block's HTML as Markdown: h1-h6 as #, strong/b, em/i, s/del, code, links, nested ul/ol, blockquote, pre, br and
// tables (a pipe table; one with merged cells stays HTML and is named in left).
export function htmlMarkdown(html, left = []) {
  const out = [], lists = [], links = [];
  let line = '', lead = '', quote = 0, pre = null;
  const end = (gap) => {
    const t = line.trim();
    if (t) out.push('> '.repeat(quote) + lead + t.replace(/\n/g, `\n${'> '.repeat(quote)}${' '.repeat(lead.length)}`));
    line = ''; if (t) lead = '';
    if (gap && !lists.length && out.length && out[out.length - 1] !== '') out.push('');
  };
  const src = String(html || ''), re = /(<[^>]*>)|([^<]+)/g;
  for (let mm; (mm = re.exec(src));) {
    const [, tag, text] = mm;
    if (text != null) {
      if (pre != null) pre += decode(text);
      else line += esc(decode(text).replace(/\s+/g, ' ')).replace(/^ /, line && !line.endsWith(' ') ? ' ' : '');
      continue;
    }
    const m = /^<(\/?)([a-z0-9]+)/i.exec(tag);
    if (!m) continue;
    const close = !!m[1], name = m[2].toLowerCase();
    if (pre != null && name !== 'pre') continue;
    if (name === 'table' && !close) {
      const stop = tableEnd(src, mm.index), whole = src.slice(mm.index, stop).trim(), md = tableMarkdown(whole);
      end(true);
      if (md == null) left.push('a table with merged cells (kept as HTML)');
      if (md ?? whole) out.push((md ?? whole).split('\n').map((l) => '> '.repeat(quote) + l).join('\n'), '');
      re.lastIndex = stop;
      continue;
    }
    if (/^h[1-6]$/.test(name)) { end(true); if (!close) line = `${'#'.repeat(Number(name[1]))} `; }
    else if (name === 'p' || name === 'div') end(true);
    else if (name === 'br') line += '\\\n';
    else if (name === 'strong' || name === 'b') line += '**';
    else if (name === 'em' || name === 'i') line += '*';
    else if (name === 's' || name === 'del' || name === 'strike') line += '~~';
    else if (name === 'code') line += '`';
    else if (name === 'a') {
      if (!close) { const href = attr(tag, 'href'); links.push(href); if (href) line += '['; }
      else { const href = links.pop(); if (href) line += `](${url(href)})`; }
    } else if (name === 'ul' || name === 'ol') {
      end(false);
      if (!close) lists.push({ ol: name === 'ol', n: 0 });
      else { lists.pop(); end(true); }
    } else if (name === 'li') {
      end(false);
      const l = lists[lists.length - 1];
      if (!close && l) lead = `${'  '.repeat(lists.length - 1)}${l.ol ? `${++l.n}. ` : '- '}`;
    } else if (name === 'blockquote') { end(true); quote = Math.max(0, quote + (close ? -1 : 1)); }
    else if (name === 'pre') {
      if (!close) { end(true); pre = ''; } else { out.push(fence(pre), ''); pre = null; }
    }
  }
  end(true);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const NAMES = { quote: 'Quote', newsletter: 'Newsletter', soundcloud: 'SoundCloud', flickr: 'Flickr', instagram: 'Instagram', gallery: 'Gallery' };
const noted = (what) => `*${what} is on the web page only.*`;
const playable = (u) => (u && !/^(data|blob):/i.test(u) ? u : '');

// One block as Markdown ('' for nothing to say); left gathers what the file could not hold.
function blockMarkdown(b, left, ctx, model) {
  switch (b.type) {
    case 'text': { // {year}, {site}, {page} (text-tokens.js); a Read more block's words whole, a callout as an alert
      const md = htmlMarkdown(fillTokens(b.html, ctx), left), c = calloutOf(b.design);
      return c ? alertMarkdown(c.kind, c.title, md) : md;
    }
    case 'button': return b.label ? (b.href ? `[${esc(b.label)}](${url(b.href)})` : esc(b.label)) : '';
    case 'image': {
      if (!b.src || b.empty) return '';
      const alt = esc(b.alt || '');
      if (/^data:/i.test(b.src)) { left.push(`picture ${b.alt ? `"${b.alt}"` : b.id}`); return `*Picture left out${b.alt ? `: ${alt}` : ''}.*`; }
      const pic = `![${alt}](${url(b.src)})`;
      const notes = hotListMarkdown(b, esc, url); // its hotspots' notes, numbered as the points
      return (b.href && !b.lightbox ? `[${pic}](${url(b.href)})` : pic) + (notes ? `\n\n${notes}` : '');
    }
    case 'markdown': return String(b.text || '').trim();
    case 'code': return b.html != null ? fence(b.html, b.codeMode || 'html') : b.code ? fence(b.code, 'css') : '';
    case 'accordion': return (b.items || []).map((it) => detailsMarkdown(it.title, esc(it.description || ''))).join('\n\n');
    case 'video': case 'embed': {
      const to = b.type === 'embed' ? b.embedAs !== 'code' && b.embedUrl : b.videoUrl || playable(b.video?.src);
      if (!to) { left.push(b.type === 'video' ? 'a video' : 'an embed'); return noted(b.type === 'video' ? 'A video' : 'An embed'); }
      return `[${esc(b.description?.trim() || to)}](${url(to)})`;
    }
    case 'scrolling': return esc((b.items || [b.text || '']).join(' ').trim());
    case 'line': return '---';
    case 'form': left.push('a form'); return noted('A form');
    case 'stack': return (b.children || []).map((c) => blockMarkdown(c, left, ctx, model)).filter(Boolean).join('\n\n');
    case 'social': return socialMarkdown(model);
    case 'map': return mapMarkdown(b);
    case 'shape': {
      if (b.standin === 'quote') {
        const q = quoteOf(b);
        return `${String(q.quote).split('\n').map((l) => `> ${esc(l)}`).join('\n')}${q.source ? `\n>\n> — ${esc(q.source)}` : ''}`;
      }
      if (b.standin === 'chart') return chartMarkdown(b);
      if (!b.standin) return tileOf(b) === 'Menu' ? menuMarkdown(b) : tileOf(b) === 'Audio' ? transcriptMarkdown(b.sp, esc) : '';
      left.push(`a ${NAMES[b.standin] || b.standin}`);
      return noted(`A ${NAMES[b.standin] || b.standin}`);
    }
    default: return '';
  }
}

// Reading order on the page: desktop row first, then column.
const at = (b) => b.layout?.desktop?.area || [0, 0];
const order = (x, y) => at(x)[0] - at(y)[0] || at(x)[1] - at(y)[1];

// The page as one Markdown text, after its front matter. left, when given, collects what was left out (named in the editor's note).
export function pageMarkdown(model, left = []) {
  const ctx = tokenCtx(model);
  const parts = visibleSections(model).sections.flatMap((s) => (s.blocks || []).filter((b) => shownAt(b)).sort(order).map((b) => blockMarkdown(b, left, ctx, model)));
  const text = parts.filter(Boolean).join('\n\n');
  return `${frontMatter(model)}\n${text ? `\n${text}\n` : ''}`;
}

// The editor's note after Export Markdown: the file's name, then anything left out.
export const markdownNote = (name, left) => `Exported ${name}${left.length ? ` (left out: ${left.join(', ')})` : ''}`;
