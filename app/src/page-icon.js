// The published page's tab icon and link-preview picture (ours, not read on the oracle).
// Icon: the site title's first letter drawn white on the accent color every section theme reads (--accent-hsl), as an
// inline SVG data icon, so no file is needed. Picture: the first Image block with an address picture, in page order
// (sections, then the site footer; in a section by its desktop row, then column). A data: picture is too large for a
// preview tag, so it is passed over; a site path counts only when a base address is given (page.html passes its own).
import { resolveSiteStyles, VARS, BASE_VARS } from './site-style-packs.js';
import { rowValue, SECTION_BG, THEME_KEYS } from './theme-rows.js';
import { shareTagsHtml } from './share-tags.js';

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = xml;

export function pageIconHref(model) {
  const title = String(model?.header?.title || model?.title || '').trim();
  const letter = title ? [...title][0].toUpperCase() : '';
  const vars = resolveSiteStyles(model?.siteStyles).vars || BASE_VARS;
  const accent = vars[VARS.indexOf('accent')];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="hsl(${accent})"/>`
    + (letter ? `<text x="32" y="45" font-family="Helvetica, Arial, sans-serif" font-size="40" font-weight="700" fill="#fff" text-anchor="middle">${xml(letter)}</text>` : '')
    + '</svg>';
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const at = (b) => { const a = b?.layout?.desktop?.area; return Array.isArray(a) ? [Number(a[0]) || 0, Number(a[1]) || 0] : [0, 0]; };
// The page's shown Image blocks with a picture, in page order: the tiles of Page Settings' Social Image row.
export function pagePictures(model) {
  const out = [];
  for (const sec of [...(model?.sections || []), ...(model?.footer || [])]) {
    const blocks = (sec.blocks || []).filter((b) => b.type === 'image' && b.src && !b.layout?.desktop?.hidden);
    blocks.sort((x, y) => at(x)[0] - at(y)[0] || at(x)[1] - at(y)[1]);
    out.push(...blocks);
  }
  return out;
}
const addressOf = (b, base) => {
  const src = String(b.src).trim();
  if (/^https?:\/\//i.test(src)) return src;
  if (base && !/^[a-z][a-z0-9+.-]*:/i.test(src)) {
    try { const u = new URL(src, base); if (/^https?:$/.test(u.protocol)) return u.href; } catch { /* not an address */ }
  }
  return '';
};
// model.socialImage (Page Settings): 'none' shows no picture; a block id shows that block's, and none when it has no
// address (an uploaded data: picture), never another one; unset, or a block since removed, is Automatic, the first
// picture with an address.
// pagePicture gives the block with its address ({ block, url }, url '' for none), for the picture's alt (share-tags.js).
export function pagePicture(model, base) {
  const pics = pagePictures(model), pick = model?.socialImage;
  if (pick === 'none') return { block: null, url: '' };
  const picked = pick && pics.find((b) => b.id === pick);
  if (picked) return { block: picked, url: addressOf(picked, base) };
  for (const b of pics) { const url = addressOf(b, base); if (url) return { block: b, url }; }
  return { block: null, url: '' };
}
export const pagePictureUrl = (model, base) => pagePicture(model, base).url;

// Add to Home Screen (ours): a web app manifest as a data: address, named after the site title (else the page title),
// opening standalone, with the tab icon at 192 and 512 and the accent as theme colour; the browser bar takes the first
// section's Section Background row (its theme's, as the user set it), and iOS reads the title from its own tag.
const siteName = (model) => String(model?.header?.title || '').trim() || String(model?.title || '').trim() || 'Page';
const hsl = (v, a = 1) => (a < 1 ? `hsla(${v}, ${a})` : `hsl(${v})`);
export function pageThemeColor(model) {
  const { vars, picked } = resolveSiteStyles(model?.siteStyles);
  const v = vars || BASE_VARS, key = (model?.sections?.[0]?.theme || '').replace(/^theme-/, '') || 'light';
  const name = Object.keys(THEME_KEYS).find((k) => THEME_KEYS[k] === key) || 'Light 1';
  const row = rowValue(model?.siteStyles, picked, name, SECTION_BG);
  if (row.rgb) return `rgb(${row.rgb.slice(0, 3).join(', ')})`;
  return hsl(v[VARS.indexOf(row.role)] || v[VARS.indexOf('white')], row.a ?? 1);
}
export function pageManifestHref(model) {
  const name = siteName(model), icon = pageIconHref(model);
  const accent = (resolveSiteStyles(model?.siteStyles).vars || BASE_VARS)[VARS.indexOf('accent')];
  const manifest = { name, short_name: name, display: 'standalone', theme_color: hsl(accent), background_color: pageThemeColor(model),
    icons: ['192x192', '512x512'].map((sizes) => ({ src: icon, sizes, type: 'image/svg+xml', purpose: 'any' })) };
  return `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}`;
}

// The head tags: one icon link, the Home Screen tags, and with a picture og:image and a large-picture card; then the
// site name, type, locale, card text and profile links (share-tags.js).
export function pageIconHtml(model, base) {
  const pic = pagePictureUrl(model, base);
  return `<link rel="icon" href="${attr(pageIconHref(model))}">`
    + `\n<link rel="manifest" href="${attr(pageManifestHref(model))}">`
    + `\n<meta name="theme-color" content="${attr(pageThemeColor(model))}">`
    + `\n<meta name="apple-mobile-web-app-title" content="${attr(siteName(model))}">`
    + (pic ? `\n<meta property="og:image" content="${attr(pic)}">\n<meta name="twitter:card" content="summary_large_image">` : '')
    + shareTagsHtml(model, base);
}
