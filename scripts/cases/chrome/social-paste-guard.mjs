// scripts/cases/chrome/social-paste-guard.mjs: what Add Social Link keeps from pasted text that is not a clean address.
// A refused scheme (javascript:, data:, vbscript:) keeps the rest of its word: data:text/html,evil.com split on its
// comma once added https://evil.com, a link nobody typed. And the marks a sentence or a list puts around an address
// (instagram.com/ada. or (instagram.com/ada)) are not part of it, in the list and in the Profile Link box (socialUrl).
import { splitSocialLinks, socialUrl, trimAddress } from '../../../app/src/render.js';

export default function socialPasteGuard({ errors }) {
  const split = (typed, want) => {
    const got = splitSocialLinks(typed);
    if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`social paste guard: splitSocialLinks(${JSON.stringify(typed)}) is not ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  };
  // A refused scheme's commas are its own: nothing in it becomes a link.
  for (const typed of ['data:text/html,x.y', 'data:text/html,evil.com/path', 'javascript:alert(1),evil.com', 'vbscript:msgbox(1),evil.com',
    'JaVaScRiPt:x,evil.com', 'data:text/html;base64,PHNjcmlwdD4=,x.com', 'java​script:x,evil.com']) split(typed, { urls: [], left: [typed] });
  // It ends where its word ends: what follows a space or a line break, or comes before it, is still read.
  split('x.com/ada,data:text/html,evil.com', { urls: ['https://x.com/ada'], left: ['data:text/html,evil.com'] });
  split('javascript:alert(1), github.com/ada', { urls: ['https://github.com/ada'], left: ['javascript:alert(1)'] });
  split('data:text/html,a,b\nx.com/ada', { urls: ['https://x.com/ada'], left: ['data:text/html,a,b'] });
  // A host with a port reads as a scheme to safeUrl but is a host: its commas still split.
  split('example.com:8080,x.com/ada', { urls: ['https://example.com:8080', 'https://x.com/ada'], left: [] });
  split('tel:+4712345678,x.com/ada', { urls: ['tel:+4712345678', 'https://x.com/ada'], left: [] });
  // The marks around an address in a sentence or a list are dropped; a bracket the address opened stays.
  split('Find me at instagram.com/ada. Or (github.com/ada), <https://x.com/ada>!', {
    urls: ['https://instagram.com/ada', 'https://github.com/ada', 'https://x.com/ada'], left: ['Find', 'me', 'at', 'Or'] });
  for (const [typed, want] of [
    ['instagram.com/name,', 'https://instagram.com/name'], ['instagram.com/name.', 'https://instagram.com/name'],
    ['instagram.com/name)', 'https://instagram.com/name'], ['(instagram.com/name)', 'https://instagram.com/name'],
    ['https://instagram.com/name.', 'https://instagram.com/name'], ['"x.com/ada";', 'https://x.com/ada'], ['x.com/ada?!', 'https://x.com/ada'],
    ['“x.com/ada”', 'https://x.com/ada'], ['hello@bakery.no.', 'mailto:hello@bakery.no'], ['mailto:a@b.co.', 'mailto:a@b.co'],
    ['example.com/a_(b)', 'https://example.com/a_(b)'], ['https://x.com/', 'https://x.com/'], ['javascript:alert(1).', null], ['(hello)', null], ['.', null],
  ]) {
    const got = socialUrl(typed);
    if (got !== want) errors.push(`social paste guard: socialUrl(${JSON.stringify(typed)}) is not ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  for (const [typed, want] of [['((a.b))', 'a.b'], ['[a.b]]', 'a.b'], ['a.b/c)).', 'a.b/c'], ['a.b/(c))', 'a.b/(c)'], ['<a.b>', 'a.b'], [' ', '']]) {
    const got = trimAddress(typed);
    if (got !== want) errors.push(`social paste guard: trimAddress(${JSON.stringify(typed)}) is not ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
}
