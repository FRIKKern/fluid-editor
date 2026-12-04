// SEO Title (Page Settings, ours): the name search results and shared links show, apart from the page's Title. Left
// empty it reads as the Title with the site's name after it ('About — Bakery'), which the box shows as its placeholder.
// The published page's <title> and og:title, and the Export HTML / Export Site copies, take it (render.js, page.html);
// the header menu and the Pages menu keep the plain Title. The search preview cuts it past 60 characters, as engines do.
export const SEO_TITLE_MAX = 60;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
export const seoTitleOf = ({ seoTitle, title, site }) => {
  const own = tidy(seoTitle), t = tidy(title) || 'Page', s = tidy(site);
  return own || (s && s !== t ? `${t} — ${s}` : t);
};
// A page model's SEO Title: its own, else the Title — the site's name (the header's title).
export const pageSeoTitle = (model) => seoTitleOf({ seoTitle: model?.seoTitle, title: model?.title, site: model?.header?.title });
export const seoTitleCounter = (text) => `${String(text).length} / ${SEO_TITLE_MAX}`;
// The search preview's title line: past 60 characters, cut with an ellipsis, never between an emoji's two halves.
export const searchTitleLine = (text) => (text.length > SEO_TITLE_MAX ? `${text.slice(0, SEO_TITLE_MAX - 1).replace(/[\uD800-\uDBFF]$/, '').trimEnd()}…` : text);
// The row under Title: the box (placeholder: the automatic SEO Title) and its 'n / 60' counter.
export const seoTitleRowHtml = ({ seoTitle = '', auto = '' }) => `<label class="ps-label">SEO Title<input type="text" class="ps-seo-title" aria-label="SEO Title" value="${esc(seoTitle)}" placeholder="${esc(auto)}" spellcheck="false" autocomplete="off"></label>
<div class="ps-seo-count" aria-live="polite">${seoTitleCounter(seoTitle)}</div>`;
