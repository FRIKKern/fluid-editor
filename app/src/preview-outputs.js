// Email and Terminal follow the web reader. Use the Markdown writer for blocks
// with a text equivalent, and keep pictures and rich content in the reading views.
import { blockMarkdown } from './export-markdown.js';
import { visibleSections } from './section-hide.js';
import { shownAt } from './block-schedule.js';
import { fillTokens, tokenCtx } from './text-tokens.js';
import { posterHtml } from './image-layout-poster.js';
import { calloutHtml } from './text-callout.js';
import { markdownHtml, richSafe } from './markdown.js';
import { decodeHtmlText, HTML_PARTS, htmlAttribute } from './html-attributes.js';
import { escapeHtml, safeHref } from './render.js';
import { mailPictures } from './mail-pictures.js';
import { terminalBox } from './terminal-box.js';

function* parts(html) {
  for (const [, tag, text] of html.matchAll(HTML_PARTS)) {
    if (text) { yield { text: decodeHtmlText(text) }; continue; }
    const match = /^<(\/?)([\w-]+)/.exec(tag);
    if (!match) continue;
    const name = match[2].toLowerCase();
    if (name === 'img') yield { name, src: htmlAttribute(tag, 'src'), alt: htmlAttribute(tag, 'alt') };
    else if (name === 'a' && !match[1]) yield { name, href: safeHref(htmlAttribute(tag, 'href')) };
    else yield { name, close: !!match[1] };
  }
}

function* blocks(model) {
  const ctx = tokenCtx(model), page = visibleSections(model);
  function* read(b, desktop, mobile) {
    desktop = desktop && !b.layout?.desktop?.hidden;
    mobile = mobile && !b.layout?.mobile?.hidden;
    if ((!desktop && !mobile) || !shownAt(b)) return;
    if (b.type === 'stack') {
      for (const child of b.children || []) yield* read(child, desktop, mobile);
    } else if (b.type === 'image') {
      if (b.empty) return;
      const image = { name: 'img', src: b.src, alt: b.alt };
      const href = !b.lightbox && safeHref(b.href);
      yield href ? [{ name: 'a', href }, image, { name: 'a', close: true }] : [image];
      const poster = posterHtml(b, model.siteStyles, escapeHtml, safeHref);
      if (poster) yield parts(poster);
    } else {
      // Keep rich text intact, including pictures in notes. Strip generated alert styles
      // before turning HTML into words, just as we strip author styles.
      const html = b.type === 'text'
        ? calloutHtml(b, fillTokens(b.html || '', ctx), model.siteStyles)
        : markdownHtml(blockMarkdown(b, [], ctx, model));
      if (html) yield parts(richSafe(html, { inlineImages: true }));
    }
  }
  for (const section of [...page.sections, ...(page.footer || [])]) {
    // render.js writes these blocks in model order. The editor already applied its
    // phone ordering, including held overlaps and edits that keep the DOM in place.
    for (const b of section.blocks || []) yield* read(b, !section.hideDesktop, !section.hideMobile);
  }
}

// Only write our own tags and inline styles into the editor. No author classes, handlers or IDs.
const styles = {
  h1: 'margin:0 0 12px;font:700 32px/1.2 Georgia,serif;color:#17242a',
  h2: 'margin:0 0 10px;font:700 25px/1.3 Georgia,serif;color:#17242a',
  h3: 'margin:0 0 8px;font-size:20px;line-height:1.35',
  p: 'margin:0 0 12px',
  blockquote: 'margin:0;padding:4px 0 4px 18px;border-left:3px solid #91b3ac;color:#394c50;font:italic 20px/1.5 Georgia,serif',
  hr: 'margin:0;border:0;border-top:1px solid #d7e0df',
  pre: 'margin:0;white-space:pre-wrap;background:#f4f6f6;padding:14px;font-size:14px',
  ul: 'margin:0 0 12px;padding-left:24px', ol: 'margin:0 0 12px;padding-left:24px',
  summary: 'font-weight:bold', tr: 'margin:0 0 6px',
};
const plain = new Set('h4 h5 h6 b strong i em s del u br li code sup sub div'.split(' '));
function emailPart({ text, name, close, src, alt, href }, picture) {
  if (text != null) return escapeHtml(text);
  if (name === 'img') {
    src = picture(src);
    if (!src) return escapeHtml(alt || '');
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt || '')}" width="500" style="display:block;width:100%;max-width:500px;height:auto;border:0">`;
  }
  if (name === 'a') {
    if (close) return '</a>';
    return href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" style="color:#0c564e;text-decoration:underline">` : '<a>';
  }
  if (name === 'td' || name === 'th') return close ? ' ' : '';
  const tag = name === 'tr' || name === 'summary' ? 'div' : name;
  if (Object.hasOwn(styles, name)) return close ? `</${tag}>` : `<${tag} style="${styles[name]}">`;
  return plain.has(name) ? `<${close ? '/' : ''}${name}>` : '';
}

function emailTable(model, picture) {
  const rows = [];
  for (const block of blocks(model)) {
    const body = Array.from(block, (part) => emailPart(part, picture)).join('').trim();
    if (body) rows.push(`<tr><td style="padding:0 5.333% 16px;font:18px/1.6 Georgia,serif;color:#28383d;overflow-wrap:anywhere">${body}</td></tr>`);
  }
  return '<table role="presentation" width="100%" align="center" bgcolor="#ffffff" cellpadding="0" cellspacing="0" border="0"'
    + ' style="width:100%;max-width:560px;margin:0 auto;table-layout:fixed;background:#fff;color-scheme:light;padding:32px 0 12px">'
    + `<tbody>${rows.join('')}</tbody></table>`;
}

export function emailHtml(model, local) {
  return emailTable(model, mailPictures(model, local).source);
}

export function emailPackage(model, local) {
  const { source, parts, missing } = mailPictures(model, local, true);
  const html = emailTable(model, source);
  return { html, attachments: [...parts.values()], missing: [...missing] };
}

function terminalBlock(block) {
  const lines = [], lists = [];
  let line = '', href = '', marker = '', quote = false, pre = false;
  // A list item or quote may open a paragraph before its first word.
  const flush = () => {
    if (pre && line) lines.push(line.replace(/\n$/, '').replace(/\t/g, '    '));
    else if (line.trim()) {
      lines.push((quote ? '› ' : '') + marker + line.trim());
      marker = '';
    }
    line = '';
  };
  for (const part of block) {
    const { name, text, close } = part;
    if (text != null) line += pre ? text : text.replace(/\s+/g, ' ');
    else if (name === 'img') line += part.alt ? `[Image: ${part.alt}]` : '[Image]';
    else if (name === 'a') {
      if (close && href) line += ` (${href})`;
      href = part.href || '';
    } else if (name === 'ul' || name === 'ol') {
      flush();
      if (close) lists.pop(); else lists.push(name === 'ol' ? 1 : 0);
    } else if (name === 'li') {
      flush();
      marker = close ? '' : lists.at(-1) ? `${lists[lists.length - 1]++}. ` : '• ';
    } else if (name === 'blockquote') { flush(); quote = !close; }
    else if (name === 'pre') { flush(); pre = !close; }
    else if (name === 'hr') { flush(); lines.push('─'.repeat(76)); }
    else if (/^h[1-6]$/.test(name)) { flush(); marker = close ? '' : '#'.repeat(Number(name[1])) + ' '; }
    else if (/^(?:br|tr|summary|div|p)$/.test(name)) flush();
    else if ((name === 'td' || name === 'th') && close) line += '  ';
  }
  flush();
  return lines.join('\n');
}

export const terminalText = (model) => terminalBox(Array.from(blocks(model), terminalBlock).filter(Boolean).join('\n\n'));
