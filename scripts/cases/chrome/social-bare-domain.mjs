// scripts/cases/chrome/social-bare-domain.mjs: Add Social Link and the Profile Link box take an address typed without
// https://, as the oracle's own Profile Link reads it (instagram.com/squarespace, T11.json social.detail). It is kept
// with https:// and gets its network's icon; an email address gets mailto:. A lone word is still URL not found, and a
// refused scheme stays refused.
import { splitSocialLinks, socialUrl, socialHtml, socialKind } from '../../../app/src/render.js';

export default function socialBareDomain({ errors }) {
  const say = (what, got) => errors.push(`social bare domain: ${what}, got ${JSON.stringify(got)}`);
  const one = splitSocialLinks('instagram.com/squarespace');
  if (JSON.stringify(one) !== JSON.stringify({ urls: ['https://instagram.com/squarespace'], left: [] })) say('instagram.com/squarespace is not added as https://instagram.com/squarespace', one);
  const www = splitSocialLinks('www.youtube.com/@abc');
  if (JSON.stringify(www.urls) !== JSON.stringify(['https://www.youtube.com/@abc'])) say('www.youtube.com/@abc is not added', www);
  const many = splitSocialLinks('x.com/ada, https://github.com/ada\nhello@bakery.no hello');
  if (JSON.stringify(many) !== JSON.stringify({ urls: ['https://x.com/ada', 'https://github.com/ada', 'mailto:hello@bakery.no'], left: ['hello'] })) say('a pasted list with bare domains and an email is not split in order', many);
  const lone = splitSocialLinks('hello');
  if (lone.urls.length || JSON.stringify(lone.left) !== '["hello"]') say('a lone word is no longer URL not found', lone);
  const words = splitSocialLinks('not a link');
  if (words.urls.length || JSON.stringify(words.left) !== '["not a link"]') say('words with no address are no longer left whole', words);
  for (const [typed, want] of [
    ['  instagram.com/ada  ', 'https://instagram.com/ada'], ['open.spotify.com/artist/1', 'https://open.spotify.com/artist/1'],
    ['https://instagram.com/ada', 'https://instagram.com/ada'], ['http://instagram.com/squarespace', 'http://instagram.com/squarespace'],
    ['mailto:a@b.co', 'mailto:a@b.co'], ['tel:+4712345678', 'tel:+4712345678'], ['hello@bakery.no', 'mailto:hello@bakery.no'],
    ['hello', null], ['', null], ['/about', null], ['javascript:alert(1)', null], ['data:text/html,x', null], ['java\tscript:alert(1)', null],
  ]) {
    const got = socialUrl(typed);
    if (got !== want) say(`socialUrl(${JSON.stringify(typed)}) is not ${JSON.stringify(want)}`, got);
  }
  if (socialKind(socialUrl('instagram.com/ada'))?.net !== 'instagram') say('instagram.com/ada does not read as Instagram once kept', socialKind(socialUrl('instagram.com/ada')));
  const html = socialHtml({ id: 'sb' }, { socialLinks: splitSocialLinks('instagram.com/ada').urls.map((url) => ({ url })) });
  if (!/class="sqs-svg-icon--wrapper instagram-unauth" href="https:\/\/instagram\.com\/ada" target="_blank"/.test(html) || !/aria-label="Instagram"/.test(html)) say('the published icon for instagram.com/ada is not an Instagram link in a new tab', html.slice(0, 400));
}
