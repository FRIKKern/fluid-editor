// The link-preview tags beyond the title and picture (ours, not read on the oracle): og:site_name (the header's site
// title), og:type (website for Home, article for any other page), og:locale from Page Settings' Language row, the
// title and description again as twitter:title and twitter:description, og:image:alt from the shared picture's alt
// text, and a small summary card when the page shares no picture (page-icon.js writes the large one when it does).
// Social Links: an X link names the site's account as twitter:site, and each Mastodon, Bluesky or GitHub profile gets a
// <link rel="me">, so the profile can show the site as verified. An empty value writes no tag; an address the link
// guard (safeUrl) refuses writes nothing. Called once from pageIconHtml, so page.html, Export HTML and Export Site match.
import { pageLang } from './page-seo.js';
import { pageSeoTitle } from './page-seo-title.js';
import { pageDescription } from './render.js';
import { pagePicture } from './page-icon.js';
import { socialKind } from './social-networks.js';
import { safeUrl } from './markdown.js';

// Language code -> the locale link previews read (language_TERRITORY); Arabic is ar_AR, as previews name it.
export const LOCALES = {
  en: 'en_US', es: 'es_ES', fr: 'fr_FR', de: 'de_DE', pt: 'pt_PT', it: 'it_IT', nl: 'nl_NL', sv: 'sv_SE', no: 'nb_NO',
  da: 'da_DK', fi: 'fi_FI', pl: 'pl_PL', ja: 'ja_JP', zh: 'zh_CN', ko: 'ko_KR', ar: 'ar_AR', he: 'he_IL', hi: 'hi_IN',
};
// Networks whose profile pages look for a rel="me" link back to the site.
export const REL_ME = new Set(['mastodon', 'bluesky', 'github']);

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tidy = (s) => String(s ?? '').replace(/\x00/g, '').replace(/\s+/g, ' ').trim();
const meta = (key, name, value) => {
  const content = tidy(value);
  return content ? `\n<meta ${key}="${name}" content="${attr(content)}">` : '';
};

// A shown social link's web address, when the link guard lets it through.
function webLinks(links, base) {
  if (!Array.isArray(links)) return [];
  const out = [];
  for (const link of links) {
    const href = typeof link?.url === 'string' ? link.url.trim() : '';
    if (!href || link.hidden || !safeUrl(href)) continue;
    try {
      const url = /^https?:\/\//i.test(href) ? new URL(href) : new URL(href, base);
      if (url.protocol === 'http:' || url.protocol === 'https:') out.push(url.href);
    } catch { /* An incomplete URL has no tag. */ }
  }
  return out;
}

const sectionsOf = (list) => Array.isArray(list)
  ? list.filter((s) => s && typeof s === 'object').map((s) => ({ ...s, blocks: Array.isArray(s.blocks) ? s.blocks.filter(Boolean) : [] }))
  : [];
// The X account an x.com (or twitter.com) link names: its first path piece, as X allows handles.
export function xHandle(url) {
  const k = socialKind(url);
  if (!k || (k.net !== 'x' && k.net !== 'twitter')) return '';
  const h = k.name.split('/').filter(Boolean)[0] || '';
  return /^[A-Za-z0-9_]{1,15}$/.test(h) ? `@${h}` : '';
}
export const relMe = (url) => REL_ME.has(socialKind(url)?.net);
// Home is shared as the site itself, every other page as an article.
export const pageType = (model) => (tidy(model?.title).toLowerCase() === 'home' ? 'website' : 'article');

export function shareTagsHtml(model, base) {
  const page = { ...model, sections: sectionsOf(model?.sections), footer: sectionsOf(model?.footer) };
  const links = webLinks(model?.socialLinks, base), pic = pagePicture(page, base);
  const handle = links.map(xHandle).find(Boolean) || '';
  return meta('property', 'og:site_name', model?.header?.title)
    + meta('property', 'og:type', pageType(model))
    + meta('property', 'og:locale', LOCALES[pageLang(model)])
    + meta('name', 'twitter:title', pageSeoTitle(model))
    + meta('name', 'twitter:description', pageDescription(page))
    + (pic.url ? meta('property', 'og:image:alt', pic.block?.alt) : '\n<meta name="twitter:card" content="summary">')
    + meta('name', 'twitter:site', handle)
    + links.filter(relMe).map((url) => `\n<link rel="me" href="${attr(url)}">`).join('');
}
