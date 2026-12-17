// scripts/cases/chrome/quote-share-x-length.mjs: Share Quote's Share on X opens a post X lets the visitor send. X counts the
// page link as 23 and the space before it as 1, and most letters outside Latin, Greek, Cyrillic and the like (Chinese,
// Japanese, Korean, emoji, the ellipsis) as 2, against 280 (twitter-text v3). A long quote is cut to fit that count, link
// included; a quote that fits is kept whole, and the cut never splits a character.
import { xIntent } from '../../../app/src/quote-share.js';

const one = (c) => c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247);
const weight = (s) => Array.from(s).reduce((n, ch) => n + (one(ch.codePointAt(0)) ? 1 : 2), 0);
const textOf = (href) => decodeURIComponent(/[?&]text=([^&]*)/.exec(href)[1]);
const urlOf = (href) => { const m = /&url=([^&]*)/.exec(href); return m ? decodeURIComponent(m[1]) : ''; };
// The post as X counts it: the text, and the link as 23 after a space.
const counted = (href) => weight(textOf(href)) + (urlOf(href) ? 24 : 0);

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

  // Short quotes, blank and odd input are as before.
  const short = xIntent('  Make it\n simple. ', 'Ada', page);
  if (textOf(short) !== '“Make it simple.” — Ada') say('a short quote changed', textOf(short));
  if (textOf(xIntent('', '', '')) !== '“”') say('an empty quote changed', textOf(xIntent('', '', '')));
  const lone = textOf(xIntent(`a\uD800b`, '', page));
  if (lone !== '“a�b”') say('a lone surrogate is not made well-formed', lone);
}
