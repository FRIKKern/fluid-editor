import { bindQuoteLink, textFragment } from '../../../app/src/quote-link.js';
import { QUOTE_SHARE_SCRIPT, linkedinShare, quoteLinkOf, xIntent } from '../../../app/src/quote-share.js';

const attempt = (fn) => { try { return fn(); } catch { return null; } };

function fallbackMark(nodeValue, selection) {
  const node = { nodeValue }, marked = [];
  const root = { querySelectorAll: () => [{}] };
  const doc = {
    defaultView: { location: { hash: `#:~:text=${textFragment(selection)}` } },
    head: { append() {} },
    addEventListener() {},
    querySelector: () => root,
    createElement: () => ({ scrollIntoView() {} }),
    createTreeWalker: () => { const nodes = [node]; return { nextNode: () => nodes.shift() }; },
    createRange: () => {
      let from, to;
      return { setStart: (_node, i) => { from = i; }, setEnd: (_node, i) => { to = i; }, surroundContents: () => marked.push(nodeValue.slice(from, to)) };
    },
  };
  bindQuoteLink(doc, textFragment);
  return marked.join('');
}

export default function quoteLinkEdges({ query }) {
  const page = 'https://example.test/post?lang=en&ref=1#old';
  const base = 'https://example.test/post?lang=en&ref=1';
  const quote = 'Tea & toast, before noon — yes-no.';
  const fragment = 'Tea%20%26%20toast%2C%20before%20noon%20%E2%80%94%20yes%2Dno.';
  query(textFragment(quote) === fragment, 'Quote fragments encode reserved characters and literal hyphens');
  query(quoteLinkOf(quote, page) === `${base}#:~:text=${fragment}`, 'Quote links replace an existing hash and retain the query');
  query(quoteLinkOf(' \n ', page) === base, 'An empty quote shares the plain page URL');
  query(attempt(() => textFragment('Cut \uD83D')) === 'Cut%20%EF%BF%BD', 'A split surrogate in a selection does not prevent writing a quote link');
  const intent = attempt(() => new URL(xIntent('Say & go \uD83D', 'A + B', page)));
  query(intent?.searchParams.get('text') === '“Say & go �” — A + B' && intent?.searchParams.get('url') === page, 'X share encodes the source, text and full URL independently');
  const oddUrl = `${base}&label=\uD83D`;
  query(attempt(() => new URL(linkedinShare(oddUrl)).searchParams.get('url')) === `${base}&label=�`, 'A split surrogate in a LinkedIn share URL is replaced');
  query(attempt(() => fallbackMark('İ tea', 'tea')) === 'tea', 'The highlight fallback keeps character offsets after a case-fold expansion');
  query(attempt(() => fallbackMark('Before 𐐀 after', '𐐨')) === '𐐀', 'The highlight fallback matches supplementary letters case-insensitively');
  query(attempt(() => fallbackMark('Before ος after', 'ΟΣ')) === 'ος', 'The highlight fallback matches uppercase Greek to text with a final sigma');
  query(attempt(() => fallbackMark('Before οσ after', 'ος')) === 'οσ', 'The highlight fallback matches a final sigma in the fragment to a regular sigma');
  query(attempt(() => fallbackMark('İ  Straße  ος after', 'STRAẞE ΟΣ')) === 'Straße  ος', 'The highlight fallback preserves sharp S and sigma offsets after expanded casing and collapsed spaces');

  const copy = { dataset: {} }, row = { dataset: { quote: ' ' }, querySelector: (q) => q === '.fe-quote-share-copy' ? copy : null };
  const doc = { defaultView: { location: { href: page } }, querySelectorAll: () => [row], addEventListener() {} };
  new Function('document', QUOTE_SHARE_SCRIPT)(doc);
  query(copy.dataset.link === base, 'A published blank quote copies the plain page URL');
}
