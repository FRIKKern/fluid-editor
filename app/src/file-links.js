// A published link whose address is a file says its kind (ours, as accessible sites mark file links): 'Menu PDF' with
// the kind in small capitals, and a screen reader hears 'Menu, PDF file'. A file on the same site downloads under its
// own name. Image links and icon links (Social Links) are left alone; new-tab-links.js runs after this pass.
export const FILE_KINDS = ['pdf', 'zip', 'rar', '7z', 'gz', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'rtf', 'csv', 'txt', 'mp3', 'wav', 'm4a', 'epub', 'mobi', 'key', 'pages', 'numbers'];
const HREF = /\shref\s*=\s*(["'])([^"']*)\1/i;

// The kind of the file an address names ('PDF'), from the end of its path before any ? or #; null for a page.
export function fileKindOf(href) {
  const s = String(href ?? '').trim();
  if (!s || (/^[a-z][\w+.-]*:/i.test(s) && !/^https?:/i.test(s))) return null;
  const path = s.replace(/^(https?:)?\/\/[^/?#]*/i, '').split(/[?#]/)[0];
  const ext = /\.([a-z0-9]+)$/i.exec(path.split('/').pop());
  return ext && FILE_KINDS.includes(ext[1].toLowerCase()) ? ext[1].toUpperCase() : null;
}

// What a screen reader hears for a file link: 'Menu, PDF file'.
export function fileWords(label, kind) {
  const said = String(label ?? '').trim();
  return kind ? `${said}${said ? ', ' : ''}${kind} file` : said;
}

const sameSite = (href) => !/^([a-z][\w+.-]*:)?\/\//i.test(href);
const fileName = (href) => {
  const last = href.split(/[?#]/)[0].split('/').pop() || '';
  try { return decodeURIComponent(last); } catch { return last; }
};
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function fileLinks(html) {
  return String(html ?? '').replace(/(<a\b[^>]*>)([\s\S]*?)(<\/a>)/gi, (all, open, body, close) => {
    const href = HREF.exec(open)?.[2].replace(/&amp;/g, '&');
    const kind = href && fileKindOf(href);
    if (!kind || body.includes('fe-file-kind') || /<(img|svg|picture|video)\b/i.test(body) || !body.replace(/<[^>]*>/g, '').trim()) return all;
    let tag = open;
    if (sameSite(href) && !/\sdownload\b/i.test(tag)) tag = tag.replace(/>$/, ` download="${attr(fileName(href))}">`);
    const label = /(\saria-label\s*=\s*)(["'])([\s\S]*?)\2/i;
    const named = label.test(tag);
    if (named) tag = tag.replace(label, (m, at, q, said) => `${at}${q}${fileWords(said, kind)}${q}`);
    return `${tag}${body}<span class="fe-file-kind" aria-hidden="true">${kind}</span>${named ? '' : `<span class="fe-sr">, ${kind} file</span>`}${close}`;
  });
}
