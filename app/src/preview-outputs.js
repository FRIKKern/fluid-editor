// Email and Terminal follow the web reader. Use the Markdown writer for blocks
// with a text equivalent, and keep pictures and rich content in the reading views.
import { blockMarkdown, mediaDestination } from './export-markdown.js';
import { visibleSections } from './section-hide.js';
import { shownAt } from './block-schedule.js';
import { fillTokens, tokenCtx } from './text-tokens.js';
import { compareLabels, compareOn } from './image-compare.js';
import { hotListItems } from './hotspots-list.js';
import { posterHtml } from './image-layout-poster.js';
import { calloutHtml } from './text-callout.js';
import { markdownHtml, richSafe } from './markdown.js';
import { decodeHtmlReferences } from './html-character-references.js';
import { HTML_PARTS, htmlAttribute } from './html-attributes.js';
import { escapeHtml, safeHref } from './render.js';
import { mailPictures } from './mail-pictures.js';
import { terminalBox } from './terminal-box.js';

function imagePart(src, alt, href, filename) {
  const unnamed = href && !String(alt || '').trim();
  return { name: 'img', src, alt: unnamed ? String(filename || '').trim() || 'Image' : alt, unnamed };
}

function* parts(html) {
  let href = '', nested = 0;
  for (const [, tag, text] of html.matchAll(HTML_PARTS)) {
    if (text) { yield { text: decodeHtmlReferences(text) }; continue; }
    const match = /^<(\/?)([\w-]+)/.exec(tag);
    if (!match) continue;
    const name = match[2].toLowerCase();
    if (name === 'img') yield imagePart(htmlAttribute(tag, 'src'), htmlAttribute(tag, 'alt'), href);
    else if (name === 'a') {
      // Markdown can autolink a URL inside an explicit label. Keep the outer destination.
      if (!match[1] && href) { nested++; continue; }
      if (match[1] && nested) { nested--; continue; }
      href = match[1] ? '' : safeHref(htmlAttribute(tag, 'href'));
      yield { name, href, close: !!match[1] };
    } else yield { name, close: !!match[1] };
  }
}

// A slider becomes two labelled pictures. A point becomes its numbered card, once.
function* imageBlocks(b, styles) {
  const href = !b.lightbox && safeHref(b.href);
  const image = imagePart(b.src, b.alt, href, b.filename);
  if (href) yield [{ name: 'a', href }, image, { name: 'a', close: true }];
  else if (b.src && compareOn(b, false)) {
    const [before, after] = compareLabels(b);
    const labelled = (label, pic) => label ? [{ text: label }, { name: 'br' }, pic] : [pic];
    yield labelled(before, image);
    yield labelled(after, imagePart(b.compareSrc, b.compareAlt));
  } else yield [image];
  if (b.src && !b.lightbox && !href) {
    for (const item of hotListItems(b.hotspots, true)) {
      const line = [{ text: item.n + '. ' }];
      if (item.title) line.push({ name: 'b' }, { text: item.title }, { name: 'b', close: true }, { text: ' ' });
      if (item.text) line.push({ text: item.text + ' ' });
      if (item.href) line.push({ name: 'a', href: item.href }, { text: 'Learn more' }, { name: 'a', close: true });
      yield line;
    }
  }
  const poster = posterHtml(b, styles, escapeHtml, safeHref);
  if (poster) yield parts(poster);
}

// Labels are literal words, even when they contain a different address. Calendar
// and Copy actions still need the Markdown writer's readable event and coupon text.
function actionParts(b) {
  const button = b.type === 'button';
  if (!button && b.type !== 'video' && b.type !== 'embed') return;
  const to = String((button ? b.href : mediaDestination(b)) || '').trim();
  if ((!button && !to) || /^(copy|event):/i.test(to)) return;
  const href = safeHref(to);
  const text = String((button ? b.label : b.description) || '').trim() || href;
  return href ? [{ name: 'a', href }, { text }, { name: 'a', close: true }] : [{ text }];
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
      if (!b.empty) yield* imageBlocks(b, model.siteStyles);
    } else {
      const action = actionParts(b);
      if (action) { yield action; return; }
      // Keep rich text intact, including pictures in notes. Strip generated alert styles
      // before turning HTML into words, just as we strip author styles.
      const html = b.type === 'text'
        ? calloutHtml(b, fillTokens(b.html || '', ctx), model.siteStyles)
        : markdownHtml(blockMarkdown(b, [], ctx, model), {
          // Only an authored Markdown block turns bare addresses into links.
          inlineImages: true, autolink: b.type === 'markdown',
        });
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
  h5: 'margin:0 0 8px;font-size:16px', h6: 'margin:0 0 8px;font-size:16px',
  code: 'font-size:16px',
  p: 'margin:0 0 12px',
  blockquote: 'margin:0;padding:4px 0 4px 18px;border-left:3px solid #91b3ac;color:#394c50;font:italic 20px/1.5 Georgia,serif',
  hr: 'margin:0;border:0;border-top:1px solid #d7e0df',
  pre: 'margin:0;white-space:pre-wrap;background:#f4f6f6;padding:14px;font-size:16px',
  ul: 'margin:0 0 12px;padding-left:24px', ol: 'margin:0 0 12px;padding-left:24px',
  summary: 'font-weight:bold', tr: 'margin:0 0 6px',
};
const plain = new Set('h4 b strong i em s del u br li sup sub div'.split(' '));
function emailPart({ text, name, close, src, alt }, picture) {
  if (text != null) return escapeHtml(text);
  if (name === 'img') {
    src = picture(src);
    if (!src) return escapeHtml(alt || '');
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt || '')}" width="500" style="display:block;width:100%;max-width:500px;height:auto;border:0">`;
  }
  if (name === 'td' || name === 'th') return close ? ' ' : '';
  const tag = name === 'tr' || name === 'summary' ? 'div' : name;
  if (Object.hasOwn(styles, name)) return close ? `</${tag}>` : `<${tag} style="${styles[name]}">`;
  return plain.has(name) ? `<${close ? '/' : ''}${name}>` : '';
}

const clean = (s) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g, '');

function mailHref(href, base) {
  if (!href) return '';
  try {
    const url = new URL(clean(href), base);
    return /^(https?|mailto|tel|sms):$/.test(url.protocol) ? url.href : '';
  } catch { return ''; } // A relative address without a document URL stays plain text.
}

function emailBlock(block, picture, base) {
  let body = '', link = '';
  for (const part of block) {
    if (part.name === 'a') {
      if (link) body += '</a>';
      link = part.close ? '' : mailHref(part.href, base);
      if (link) body += '<a href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer" style="color:#0c564e;text-decoration:underline">';
    } else {
      body += emailPart(part, picture);
      if (part.unnamed && link) body += ' ' + escapeHtml(link);
    }
  }
  return clean(body.trim()) + (link ? '</a>' : '');
}

function emailTable(model, picture) {
  const origin = model.baseUrl || model.source;
  const base = /^https?:\/\//i.test(origin) && URL.canParse(origin) ? origin : undefined;
  const rows = [];
  for (const block of blocks(model)) {
    const body = emailBlock(block, picture, base);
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
  let line = '', href = '', linkStart = 0, marker = '', quote = false, pre = false;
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
      if (close && href && line.slice(linkStart).trim() !== href) line += ` (${href})`;
      href = part.href || '';
      linkStart = line.length;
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
