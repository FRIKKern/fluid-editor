// Text tokens (ours, not read on the oracle): a Text block can hold {year}, {site} and {page}, which the published page,
// Export HTML, the page description and Export Markdown write as the current year, the header's site title and the page's
// title (its SEO Title when set). {{year}} writes a literal {year}; an unknown name such as {foo} stays as typed, and so does
// a token inside <code> or <pre>. The canvas keeps the typed token, since its edit reads the drawn text back as the block's.
// An exported page writes the year it was exported; TOKEN_SCRIPT brings it up to date when the visitor's clock is later.
// {days until DATE} and {countdown DATE} are text-until.js's.
import { fillUntil, UNTIL_SCRIPT } from './text-until.js';

const NAMES = ['year', 'site', 'page'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const TOKEN = new RegExp(`\\{\\{(${NAMES.join('|')})\\}\\}|\\{(${NAMES.join('|')})\\}`, 'g');
// Keep comments, quoted attributes and raw-text elements whole while finding text to fill.
const HTML = /(<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|title)(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>[\s\S]*?(?:<\/\2(?=[\s/>])[^>]*>|$)|<\/?[a-z][\w:-]*(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>|<![^>]*>)|([^<]+)/gi;

// The values a page's tokens take: this year, the header's title and the page's SEO Title or Title.
export const tokenCtx = (model, year = new Date().getFullYear()) => ({ year, site: tidy(model?.header?.title), page: tidy(model?.seoTitle) || tidy(model?.title) });

// The block's html with its tokens filled. The year is a <span data-token="year"> so TOKEN_SCRIPT can find it; a token
// whose value is empty stays as typed.
export function fillTokens(html, ctx) {
  let inCode = 0;
  return String(html ?? '').replace(HTML, (_all, tag, _raw, text) => {
    if (tag) {
      const m = /^<(\/?)(code|pre)(?=[\s/>])/i.exec(tag);
      if (m) inCode = Math.max(0, inCode + (m[1] ? -1 : 1));
      return tag;
    }
    if (inCode || !text.includes('{')) return text;
    return fillUntil(text, ctx?.now).replace(TOKEN, (t, lit, name) => {
      if (lit) return `{${lit}}`;
      const v = tidy(ctx?.[name]);
      if (!v) return t;
      return name === 'year' ? `<span data-token="year">${esc(v)}</span>` : esc(v);
    });
  });
}

// The published page's and the file's: a year older than the visitor's clock is brought up to date.
export const TOKEN_SCRIPT = `for (const s of document.querySelectorAll('[data-token="year"]')) { const y = new Date().getFullYear(); if (y > Number(s.textContent)) s.textContent = String(y); }
${UNTIL_SCRIPT}`;
