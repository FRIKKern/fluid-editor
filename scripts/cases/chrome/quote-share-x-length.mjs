// scripts/cases/chrome/quote-share-x-length.mjs: Share Quote's Share on X opens a post X lets the visitor send. X counts the
// page link as 23 and the space before it as 1, and most letters outside Latin, Greek, Cyrillic and the like (Chinese,
// Japanese, Korean, emoji, the ellipsis) as 2, against 280 (twitter-text v3). A long quote is cut to fit that count, link
// included; a link inside the quote counts 23 however short, as X counts it; a blank page address is no address; a quote
// that fits is kept whole, and the cut never splits a character.
import { xIntent } from '../../../app/src/quote-share.js';

const one = (c) => c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247);
const weight = (s) => Array.from(s).reduce((n, ch) => n + (one(ch.codePointAt(0)) ? 1 : 2), 0);
const textOf = (href) => decodeURIComponent(/[?&]text=([^&]*)/.exec(href)[1]);
const urlOf = (href) => { const m = /&url=([^&]*)/.exec(href); return m ? decodeURIComponent(m[1]) : ''; };
// The post as X counts it: the text with each link in it as 23 (a few real domains are enough here), and the page link
// as 23 after a space.
const links = (t) => t.replace(/https?:\/\/[\w./-]*[\w/]|\b[\w-]+\.(?:com|org|no)\b/g, "l".repeat(23));
const counted = (href) => weight(links(textOf(href))) + (urlOf(href) ? 24 : 0);

export default function quoteShareXLength({ errors }) {
  const say = (what, got) => errors.push(`quote share x length: ${what}, got ${JSON.stringify(got)}`);
  const page = 'https://example.com/blog/a-long-post-about-things';

  const latin = xIntent('word '.repeat(80), 'Ada Lovelace', page);
  if (counted(latin) > 280) say('a long quote with the page link is over 280 as X counts it', counted(latin));
  if (!textOf(latin).endsWith('…')) say('a cut quote does not end with an ellipsis', textOf(latin));
  if (urlOf(latin) !== page) say('the page link is not kept', urlOf(latin));

  const cjk = xIntent('日本語の引用文'.repeat(60), '', '');
  if (counted(cjk) > 280) say('a long Japanese quote is over 280 as X counts it', counted(cjk));
  if (weight(textOf(cjk)) < 270) say('a long Japanese quote is cut shorter than it need be', weight(textOf(cjk)));

  const emoji = xIntent('🎉'.repeat(200), '', page);
  const et = textOf(emoji);
  if (counted(emoji) > 280) say('a long emoji quote is over 280 as X counts it', counted(emoji));
  if (et !== et.toWellFormed()) say('the cut splits an emoji', et);

  // The edge: “ + 254 letters + ” + link is 280 and stays whole; one more letter is cut.
  const fits = xIntent('a'.repeat(254), '', page), over = xIntent('a'.repeat(255), '', page);
  if (textOf(fits) !== `“${'a'.repeat(254)}”`) say('a quote that fits with its link is cut', textOf(fits));
  if (counted(over) > 280 || !textOf(over).endsWith('…')) say('a quote one letter over with its link is not cut', [counted(over), textOf(over)]);
  // Without a link the whole 280 is the text's.
  const bare = xIntent('a'.repeat(278), '', '');
  if (textOf(bare) !== `“${'a'.repeat(278)}”` || urlOf(bare)) say('a 280 quote without a link is cut', textOf(bare));
  if (counted(xIntent('a'.repeat(279), '', '')) > 280) say('a 281 quote without a link is not cut', counted(xIntent('a'.repeat(279), '', '')));

  // A short link inside the quote counts 23, with https:// or without.
  for (const [what, inner] of [["https://x.com", " https://x.com a"], ["example.com", " see example.com."]]) {
    const h = xIntent(`${"a".repeat(260)}${inner}`, "", "");
    if (counted(h) > 280) say(`260 letters and ${what} is over 280 as X counts it`, counted(h));
    if (!textOf(h).endsWith("…")) say(`260 letters and ${what} is not cut`, textOf(h));
  }
  const fitsLink = xIntent("Read https://x.com today", "", page);
  if (textOf(fitsLink) !== "“Read https://x.com today”") say("a short quote with a link is cut", textOf(fitsLink));
  // A blank page address is no address: nothing kept for it and no url=.
  for (const blank of ["   ", "\n\t"]) {
    const h = xIntent("a".repeat(278), "", blank);
    if (/[?&]url=/.test(h)) say(`a blank page address ${JSON.stringify(blank)} is sent as url=`, h);
    if (textOf(h) !== `“${"a".repeat(278)}”`) say(`a blank page address ${JSON.stringify(blank)} keeps room for a link`, textOf(h));
  }
  if (urlOf(xIntent("q", "", ` ${page} `)) !== page) say("a page address with spaces round it is not trimmed", urlOf(xIntent("q", "", ` ${page} `)));

  // Short quotes, blank and odd input are as before.
  const short = xIntent('  Make it\n simple. ', 'Ada', page);
  if (textOf(short) !== '“Make it simple.” — Ada') say('a short quote changed', textOf(short));
  if (textOf(xIntent('', '', '')) !== '“”') say('an empty quote changed', textOf(xIntent('', '', '')));
  const lone = textOf(xIntent(`a\uD800b`, '', page));
  if (lone !== '“a�b”') say('a lone surrogate is not made well-formed', lone);
}
