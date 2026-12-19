// Share Quote (ours, not read on the oracle): a Quote block with the switch on shows a small row under its source: Share on
// X, LinkedIn and Copy link. Copy link puts the page's address ending #:~:text=<the quote's words> on the clipboard, as Copy
// link to highlight writes it (quote-link.js), so the link opens the page with the quote marked. The row takes the quote's
// alignment and the Quote Text colour (block-colors.js). On the canvas it is greyed and does nothing; published and in Export
// HTML, QUOTE_SHARE_SCRIPT points each at the page's own address and makes Copy work.
import { GLYPHS } from './social-networks.js';
import { textFragment } from './quote-link.js';

// X's post box with '“quote” — source' and the page address. X counts the post as twitter-text v3 does: 280, the
// address 23 and the space before it 1, a link in the quote (with or without https://) at least 23, a letter in Latin,
// Greek, Cyrillic and the like or general punctuation 1, any other (Chinese, Japanese, emoji, the ellipsis itself) 2.
// The text is cut by that count with an ellipsis, so the post X opens can be sent; an emoji made of several characters
// or a word that only looks like a domain (Node.js) may count a little over, never under. A blank address is no address.
// Runs as page source too (QUOTE_SHARE_SCRIPT): it uses nothing outside itself.
export function xIntent(quote, source, url) {
  const q = String(quote || '').replace(/\s+/g, ' ').trim(), s = String(source || '').replace(/\s+/g, ' ').trim();
  const link = String(url ?? '').trim().toWellFormed();
  let text = `“${q}”${s ? ` — ${s}` : ''}`.toWellFormed();
  const letters = Array.from(text), room = 280 - (link ? 24 : 0);
  const weight = (ch) => { const c = ch.codePointAt(0); return c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2; };
  // A link's ASCII part, its trailing punctuation left to count on its own, is at least 23. The domain is taken whole
  // ((?=(…))\1, which never gives back): a shorter one reads the same run up to an @, so it could only fail again, once
  // per letter of a long 'aa.aa.…@'.
  const LINK = /https?:\/\/[\w\-.~:/?#[\]@!$&'()*+,;=%]+|(?<![\w@.-])(?=((?:[a-z\d-]+\.)+[a-z]{2,}))\1(?![\w.-]*@)(?:[/?#][\w\-.~:/?#[\]@!$&'()*+,;=%]*)?/gi;
  // A link's core ends at its last ASCII letter, digit or /: read back to it, not a trailing run from each start.
  const coreOf = (m) => { let i = m.length; while (i > 0 && !/[a-z\d/]/i.test(m[i - 1])) i--; return i; };
  const count = (t) => {
    let n = Array.from(t).reduce((m, ch) => m + weight(ch), 0);
    for (const [m] of t.matchAll(LINK)) { const core = coreOf(m); if (core) n += Math.max(0, 23 - core); }
    return n;
  };
  if (count(text) > room) {
    let n = 2, k = 0; // the ellipsis counts 2
    while (k < letters.length && n + weight(letters[k]) <= room) n += weight(letters[k++]);
    const cut = (j) => `${letters.slice(0, j).join('').trimEnd()}…`;
    while (k > 0 && count(cut(k)) > room) k--;
    text = cut(k);
  }
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}${link ? `&url=${encodeURIComponent(link)}` : ''}`;
}
export const linkedinShare = (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(String(url || '').toWellFormed())}`;
export const quoteLinkOf = (quote, url, fragmentOf = textFragment) => {
  const page = String(url ?? '').split('#')[0], fragment = fragmentOf(quote);
  return fragment ? `${page}#:~:text=${fragment}` : page;
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (d) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${d}"/></svg>`;

// The row for a Quote block b (its quote and source as quoteOf gives them), or '' with the switch off. canvas greys it.
export function quoteShareHtml(b, pageUrl = '', canvas = false) {
  if (!b.quoteShare) return '';
  const quote = b.quote ?? '', source = b.source ?? '';
  const off = canvas ? ' tabindex="-1" aria-disabled="true"' : '';
  const out = (href, label, d) => `<a class="fe-quote-share-btn" href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${label}"${off} data-share="${label === 'Share on X' ? 'x' : 'linkedin'}">${icon(d)}</a>`;
  return `<div class="fe-quote-share${canvas ? ' is-canvas' : ''}" data-quote="${esc(quote)}" data-source="${esc(source)}">`
    + out(xIntent(quote, source, pageUrl), 'Share on X', GLYPHS.x)
    + out(linkedinShare(pageUrl), 'Share on LinkedIn', GLYPHS.linkedin)
    + `<button type="button" class="fe-quote-share-btn fe-quote-share-copy" data-link="${esc(quoteLinkOf(quote, pageUrl))}"${off}>${icon(GLYPHS.url)}<span aria-live="polite">Copy link</span></button></div>`;
}

export function bindQuoteShare(doc, xIntentOf, fragmentOf) {
  const win = doc.defaultView;
  if (win.__quoteShare) return;
  win.__quoteShare = true;
  const page = win.location.href.replace(/#.*$/, '');
  for (const row of doc.querySelectorAll('.fe-quote-share:not(.is-canvas)')) {
    const q = row.dataset.quote || '', s = row.dataset.source || '';
    const x = row.querySelector('[data-share="x"]'), li = row.querySelector('[data-share="linkedin"]'), copy = row.querySelector('.fe-quote-share-copy');
    if (x) x.href = xIntentOf(q, s, page);
    if (li) li.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(page)}`;
    if (copy) copy.dataset.link = quoteLinkOf(q, page, fragmentOf);
  }
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    const ok = doc.execCommand('copy');
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('.fe-quote-share:not(.is-canvas) .fe-quote-share-copy');
    if (!b) return;
    const label = b.querySelector('span');
    put(b.dataset.link).then(() => {
      label.textContent = 'Copied';
      win.clearTimeout(b.__t);
      b.__t = win.setTimeout(() => { label.textContent = 'Copy link'; }, 2000);
    }, () => {});
  });
}

export const QUOTE_SHARE_SCRIPT = `{
  const textFragment = ${textFragment};
  const quoteLinkOf = ${quoteLinkOf};
  (${bindQuoteShare})(document, ${xIntent}, textFragment);
}`;
