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
  check('Email www.example.org@other.org.', [['www.example.org@other.org', 'mailto:www.example.org@other.org']]);
  check('caféhttps://example.org and éname@example.org and a@example.orgé', []);
  check('Use help+news@sub.example.org.', [['help+news@sub.example.org', 'mailto:help+news@sub.example.org']]);
  check('See ‘https://example.org/O’Connor?q=don’t’.', [
    ['https://example.org/O’Connor?q=don’t', 'https://example.org/O’Connor?q=don’t'],
  ]);
  check('See ‘https://shop.example’store.com/O’Connor’.', [
    ['https://shop.example’store.com/O’Connor', 'https://shop.example’store.com/O’Connor'],
  ]);
  check('Read:https://example.org and visit:www.example.org/path.', [
    ['https://example.org', 'https://example.org'], ['www.example.org/path', 'https://www.example.org/path'],
  ]);
};
