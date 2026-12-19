// A published link to a file says its kind (ours, as accessible sites mark file links): 'Menu PDF' on the page, with
// the kind in small capitals, and 'Menu, PDF file' to a screen reader. A file on this site downloads under its own
// name. Only text links (no class of their own, as the text editor writes them) and Buttons; Image links, Social
// Links and the rest keep their markup. newTabLinks runs after this, so '(opens in a new tab)' still comes last.
export const FILE_KINDS = ['pdf', 'zip', 'rar', '7z', 'gz', 'tar', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp',
  'rtf', 'csv', 'txt', 'json', 'xml', 'key', 'pages', 'numbers', 'mp3', 'wav', 'm4a', 'flac', 'ogg', 'epub', 'mobi'];
const HREF = /\shref\s*=\s*(["'])([\s\S]*?)\1/i;
const LABEL = /(\saria-label\s*=\s*)(["'])([\s\S]*?)\2/i;
const CLASS = /\sclass\s*=\s*(["'])([\s\S]*?)\1/i;
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// The path of an address: no scheme and host, nothing from the first ? or #. Other schemes (mailto:, tel:) have none.
function pathOf(href) {
  const h = String(href ?? '').trim().split(/[?#]/)[0];
  if (/^[a-z][\w+.-]*:/i.test(h) && !/^https?:/i.test(h)) return '';
  return h.replace(/^(?:https?:)?\/\/[^/]*/i, '');
}

// 'PDF' for '/files/menu.pdf?v=2', 'XLSX' for 'https://a.test/report.XLSX#x'; null for a page or a site's bare host.
export function fileKindOf(href) {
  const name = pathOf(href).split('/').pop();
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase();
  return ext && FILE_KINDS.includes(ext) ? ext.toUpperCase() : null;
}

// What a screen reader hears: 'Menu, PDF file'.
export const fileWords = (label, kind) => `${String(label ?? '').trim()}${String(label ?? '').trim() ? ', ' : ''}${kind} file`;

// This site's own address: a path, not another host or scheme.
const ownSite = (href) => !/^(?:[a-z][\w+.-]*:|\/\/)/i.test(href.trim());

// Each link as /(<a\b[^>]*>)([\s\S]*?)(<\/a>)/gi finds it, in one pass: a tag runs to the first > after its '<a', the
// link to the first '</a>' after that. Both are kept until a later '<a' passes them, so a long run of '<a' with no > or
// no '</a>' is read once, where the regex read on to the end from each.
function eachLink(html, swap) {
  let out = '', from = 0, gt = -2, end = -2;
  for (let i = html.indexOf('<'); i !== -1;) {
    const a = html[i + 1];
    if ((a === 'a' || a === 'A') && !/\w/.test(html[i + 2] ?? '')) {
      if (gt !== -1 && gt < i + 2) gt = html.indexOf('>', i + 2);
      if (gt === -1) break;
      if (end !== -1 && end <= gt) end = closeAfter(html, gt + 1);
      if (end === -1) break;
      out += html.slice(from, i) + swap(html.slice(i, end + 4), html.slice(i, gt + 1), html.slice(gt + 1, end), html.slice(end, end + 4));
      from = end + 4;
      i = html.indexOf('<', from);
    } else i = html.indexOf('<', i + 1);
  }
  return out + html.slice(from);
}

// Where the first '</a>' (any case) at or after `from` starts; -1 for none.
function closeAfter(html, from) {
  for (let k = html.indexOf('</', from); k !== -1; k = html.indexOf('</', k + 1)) {
    if ((html[k + 2] === 'a' || html[k + 2] === 'A') && html[k + 3] === '>') return k;
  }
  return -1;
}

export function fileLinks(html) {
  return eachLink(String(html ?? ''), (all, open, body, close) => {
    const cls = CLASS.exec(open)?.[2];
    if (cls != null && !/\bsqs-block-button-element\b/.test(cls)) return all;
    const href = HREF.exec(open);
    const kind = href && fileKindOf(unescape(href[2]));
    if (!kind || body.includes('fe-file-kind')) return all;
    let tag = open;
    const label = LABEL.exec(open);
    if (label) tag = tag.replace(LABEL, (m, at, q) => `${at}${q}${attr(fileWords(unescape(label[3]), kind))}${q}`);
    if (ownSite(unescape(href[2])) && !/\sdownload\b/i.test(tag)) {
      let name = pathOf(unescape(href[2])).split('/').pop();
      try { name = decodeURIComponent(name); } catch { /* keep it as written */ }
      // A function, so a $` or $& in the file's name stays as written (a string would read them as patterns).
      tag = tag.replace(/>$/, () => ` download="${attr(name)}">`);
    }
    const said = label ? '' : `<span class="fe-sr">, ${kind} file</span>`;
    return `${tag}${body}<span class="fe-file-kind" aria-hidden="true"> ${kind}</span>${said}${close}`;
  });
}
