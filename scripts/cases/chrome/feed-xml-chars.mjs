// scripts/cases/chrome/feed-xml-chars.mjs: Export Site's feed.xml stays well-formed XML when a page title, the site
// name or a page's words hold a character XML 1.0 forbids (a control such as U+0008 pasted from another app, U+FFFE, a
// lone surrogate): each becomes U+FFFD, as sitemap.xml writes them (sitemap-xml.js), so a feed reader still reads the
// feed. Tabs, emoji and escaped markup stay as before.
import { feedXml, withFeed } from '../../../app/src/site-feed.js';

const BAD = /[^\t\n\r\x20-퟿-�\u{10000}-\u{10FFFF}]/u;

export default ({ errors }) => {
  const say = (what) => errors.push(`feed xml chars: ${what}`);
  const models = [{ title: 'Menu\x08card', sections: [{ blocks: [{ type: 'text', html: '<p>Fresh\x02bread \uD800 daily ￾</p>' }] }] }];
  const files = [{ name: 'index.html', text: '<html><head></head><body></body></html>' }];
  const feed = withFeed(files, models, 'https://a.test', 'Bakery\x1F', ['x'], { getItem: () => null }).find((f) => f.name === 'feed.xml')?.text || '';
  if (BAD.test(feed)) say(`feed.xml holds a character XML 1.0 forbids: ${JSON.stringify(feed.match(BAD)?.[0])}`);
  if (!feed.includes('<title>Bakery�</title>') || !feed.includes('<name>Bakery�</name>')) say('the site name does not read Bakery�');
  if (!feed.includes('<title>Menu�card</title>')) say('the page title does not read Menu�card');
  if (!feed.includes('<summary>Fresh�bread � daily �</summary>')) say('the summary does not replace its forbidden characters');

  const ok = feedXml('A & B <C> "D" \'E\'', 'https://a.test', [{ title: 'Tab\there 😀', summary: 'Line\nbreak ]]>', href: 'https://a.test/x?a=1&b=2', updated: '2026-12-01T10:00:00Z' }]);
  if (!ok.includes('<title>A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;</title>')) say('markup in the site name is not escaped as before');
  if (!ok.includes('<title>Tab\there 😀</title>') || !ok.includes('<summary>Line\nbreak ]]&gt;</summary>')) say('a tab, a line break or an emoji changed');
  if (!ok.includes('<link href="https://a.test/x?a=1&amp;b=2"/>')) say('the entry link is not escaped as before');
  if (feedXml('', 'https://a.test', []).includes('�') || BAD.test(feedXml('\x00', 'https://a.test', []))) say('an empty or NUL site name is not handled');

  // 200k characters of controls and surrogates: one linear pass.
  const long = '\x01\uD800a&'.repeat(50000), t = performance.now();
  const big = feedXml(long, 'https://a.test', [{ title: long, summary: long, href: 'https://a.test/', updated: '' }]);
  if (BAD.test(big)) say('a 200k-character name keeps a forbidden character');
  if (performance.now() - t > 1000) say('a 200k-character name took over a second');
};
