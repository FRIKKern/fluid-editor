import { autoLinks } from '../../../app/src/text-autolink.js';

export default ({ query }) => {
  const check = (input, expected) => {
    const hits = autoLinks(input);
    query(JSON.stringify(hits.map(({ text, href }) => [text, href])) === JSON.stringify(expected)
      && hits.every(({ start, end, text }) => input.slice(start, end) === text), `Autolinks in ${JSON.stringify(input)}: ${JSON.stringify(hits)}`);
  };
  check('See [https://example.org/a_(b)].', [['https://example.org/a_(b)', 'https://example.org/a_(b)']]);
  check('«www.example.org/path»; then https://example.org/#a。', [
    ['www.example.org/path', 'https://www.example.org/path'], ['https://example.org/#a', 'https://example.org/#a'],
  ]);
  check('javascript:https://example.org or https://example.org:invalid', []);
  check('https://example.org@other.org', []);
  check('https://example.org,b@c.co', [['https://example.org', 'https://example.org'], ['b@c.co', 'mailto:b@c.co']]);
  check('https://a.co;help@example.org', [['https://a.co', 'https://a.co'], ['help@example.org', 'mailto:help@example.org']]);
  check('www.example.org,b@c.co', [['www.example.org', 'https://www.example.org'], ['b@c.co', 'mailto:b@c.co']]);
  check('(https://a.co:123,a@b.co).', [['https://a.co:123', 'https://a.co:123'], ['a@b.co', 'mailto:a@b.co']]);
  check('https://a.co,a@b.co/path', []);
  check('https://a.co,a@b.co。next', [['https://a.co', 'https://a.co'], ['a@b.co', 'mailto:a@b.co']]);
  check('https://example.org/path,b@c.co', [['https://example.org/path,b@c.co', 'https://example.org/path,b@c.co']]);
  check('https://a.co/path;help@example.org', [['https://a.co/path;help@example.org', 'https://a.co/path;help@example.org']]);
  check('Email www.example.org@other.org.', [['www.example.org@other.org', 'mailto:www.example.org@other.org']]);
  check('www.example.org@other.org,b@c.co', [
    ['www.example.org@other.org', 'mailto:www.example.org@other.org'], ['b@c.co', 'mailto:b@c.co'],
  ]);
  check('caféhttps://example.org and éname@example.org and a@example.orgé', []);
  check('Use help+news@sub.example.org.', [['help+news@sub.example.org', 'mailto:help+news@sub.example.org']]);
  check('Email:help@example.org', [['help@example.org', 'mailto:help@example.org']]);
  check('Contact:a@b.com', [['a@b.com', 'mailto:a@b.com']]);
  check('https://user:pass@example.org', []);
  check('https://u:p@a.co', []);
  check('(https://u:p@a.co),b@c.co', [['b@c.co', 'mailto:b@c.co']]);
  check('www.u:p@a.co/path', []);
  check('www.u@a.co/path', []);
  check('(www.u:p@a.co),b@c.co', [['b@c.co', 'mailto:b@c.co']]);
  check('mailto:help@example.org', []);
  check('(mailto:a@b.co),c@d.co', [['c@d.co', 'mailto:c@d.co']]);
  check('(//u:p@a.co),b@c.co', [['b@c.co', 'mailto:b@c.co']]);
  check('//user:pass@example.org or mailto:help@example.org?subject=Contact:a@b.com', []);
  check('See ‘https://example.org/O’Connor?q=don’t’.', [
    ['https://example.org/O’Connor?q=don’t', 'https://example.org/O’Connor?q=don’t'],
  ]);
  check('See ‘https://shop.example’store.com/O’Connor’.', [
    ['https://shop.example’store.com/O’Connor', 'https://shop.example’store.com/O’Connor'],
  ]);
  check('Read:https://example.org and visit:www.example.org/path.', [
    ['https://example.org', 'https://example.org'], ['www.example.org/path', 'https://www.example.org/path'],
  ]);
  check('www.team@example.org https://a.co/?mail=a@b.co (https://u:p@a.co/?tel=212-555-0100) or +47 555 0100', [
    ['www.team@example.org', 'mailto:www.team@example.org'],
    ['https://a.co/?mail=a@b.co', 'https://a.co/?mail=a@b.co'],
    ['+47 555 0100', 'tel:+475550100'],
  ]);

  const repeats = [2000, 4000, 8000];
  const blocked = 'www.u:p@a.co/path ', email = 'b@c.co ';
  autoLinks(blocked.repeat(repeats[0]) + email.repeat(repeats[0]));
  const times = repeats.map((n) => {
    const input = blocked.repeat(n) + email.repeat(n);
    let fastest = Infinity, hits;
    // Compare the fastest of several runs to reduce the effect of scheduling and garbage collection.
    for (let sample = 0; sample < 5; sample++) {
      const start = performance.now();
      hits = autoLinks(input);
      fastest = Math.min(fastest, performance.now() - start);
    }
    query(hits.length === n && hits.every(({ start, href }, i) =>
      start === n * blocked.length + i * email.length && href === 'mailto:b@c.co'), `Autolink finds all ${n} standalone emails`);
    return fastest;
  });
  query(times[1] <= 3 * times[0] + 1 && times[2] <= 3 * times[1] + 1,
    `Autolink scaling at 2k / 4k / 8k: ${times.map((ms) => ms.toFixed(2)).join(' / ')} ms`);

  for (const [kind, pair, emailAt] of [
    ['compact', 'https://one.example,x@two.example;', 20],
    ['spaced', 'https://one.example, x@two.example; ', 21],
  ]) {
    autoLinks(pair.repeat(100));
    const times = [];
    for (const n of [1000, 2000, 4000, 8000]) {
      const input = pair.repeat(n);
      const start = performance.now(), hits = autoLinks(input);
      let fastest = performance.now() - start;
      query(hits.length === n * 2 && hits.every(({ start, href }, i) => i % 2
        ? start === ((i - 1) / 2) * pair.length + emailAt && href === 'mailto:x@two.example'
        : start === (i / 2) * pair.length && href === 'https://one.example'), `${kind} autolinks keep all ${n} URL/email pairs in order`);
      for (let sample = 0; sample < 4 && fastest < 250; sample++) {
        const start = performance.now();
        autoLinks(input);
        fastest = Math.min(fastest, performance.now() - start);
      }
      times.push(fastest);
      if (fastest > 250 || (times.length > 1 && fastest > 3 * times.at(-2) + 1)) break;
    }
    query(times.length === 4 && times[3] <= 250 && times[3] <= 3 * times[2] + 1,
      `${kind} autolink scaling at 1k / 2k / 4k / 8k: ${times.map((ms) => ms.toFixed(2)).join(' / ')} ms`);
  }
};
