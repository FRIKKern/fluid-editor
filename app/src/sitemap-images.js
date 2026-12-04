// Export Site's image sitemap (ours, not read on the oracle): each page's <url> in sitemap.xml also lists the pictures the
// page shows, as <image:image><image:loc>, so search engines find them. A picture written as a file in the .zip
// (export-pictures.js) gets its full address under the site; a web address stays as it is. Left out: data: pictures kept
// inside the page, decorative section backgrounds (no alt text), and pictures in a section hidden at every width.
// One picture used twice is listed once; at most 1,000 per page, as search engines read.

export const IMAGE_NS = 'http://www.google.com/schemas/sitemap-image/1.1';
const MAX = 1000;
// The page's own address, as export-sitemap.js's pageAddress (kept here so the two modules do not import each other).
const addressOf = (base, name) => `${base}/${name.replace(/(^|\/)index\.html$/, '$1').split('/').map(encodeURIComponent).join('/')}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);
const attr = (tag, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? unesc(m[1] ?? m[2] ?? m[3]) : null;
};
// A section hidden on mobile and on desktop (section-view-hide.js), or marked hidden, shows nowhere.
const HIDDEN_SECTION = /<section\b(?=[^>]*(?:\shidden(?:[\s=>])|class="(?=[^"]*section-hide--mobile)(?=[^"]*section-hide--desktop)))[^>]*>[\s\S]*?<\/section>/gi;

// The full addresses of the pictures page `name` (its exported text) shows, in page order, each once.
export function pageImages(base, name, text) {
  if (typeof text !== 'string') return [];
  const page = addressOf(base, name), seen = new Set();
  for (const [tag] of text.replace(HIDDEN_SECTION, '').matchAll(/<img\b[^>]*>/gi)) {
    const src = (attr(tag, 'src') || '').trim();
    if (!src || /^data:/i.test(src)) continue;
    if (/(^|\s)section-background-image(\s|$)/.test(attr(tag, 'class') || '') && !(attr(tag, 'alt') || '').trim()) continue;
    let url;
    try { url = new URL(src, page); } catch { continue; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
    seen.add(url.href);
    if (seen.size >= MAX) break;
  }
  return [...seen];
}

// The <image:image> tags for a page's picture addresses, '' for none.
export const imageTags = (urls) => urls.map((u) => `<image:image><image:loc>${esc(u)}</image:loc></image:image>`).join('');
