// scripts/cases/chrome/social-paste-guard.mjs: what Add Social Link keeps from pasted text that is not a clean address.
// A refused scheme (javascript:, data:, vbscript:) keeps the rest of its word: data:text/html,evil.com split on its
// comma once added https://evil.com, a link nobody typed. And the marks a sentence or a list puts around an address
// (instagram.com/ada. or (instagram.com/ada)) are not part of it in a pasted list; the Profile Link box keeps one address
// as typed (socialUrl), and refuses a refused scheme whatever follows it.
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
  // A pasted word reads through trimAddress: its marks go, a bracket the address opened stays.
  for (const [typed, want] of [
    ['instagram.com/name,', 'https://instagram.com/name'], ['instagram.com/name.', 'https://instagram.com/name'],
    ['instagram.com/name)', 'https://instagram.com/name'], ['(instagram.com/name)', 'https://instagram.com/name'], ['(instagram.com/name).', 'https://instagram.com/name'],
    ['https://instagram.com/name.', 'https://instagram.com/name'], ['"x.com/ada";', 'https://x.com/ada'], ['x.com/ada?!', 'https://x.com/ada'],
    ['\u201cx.com/ada\u201d', 'https://x.com/ada'], ['hello@bakery.no.', 'mailto:hello@bakery.no'], ['mailto:a@b.co.', 'mailto:a@b.co'],
    ['example.com/a_(b)', 'https://example.com/a_(b)'], ['https://x.com/', 'https://x.com/'],
  ]) split(typed, { urls: [want], left: [] });
  for (const typed of ['javascript:alert(1).', '(hello)', '.']) split(typed, { urls: [], left: [typed] });
  // A refused scheme whose payload starts with a digit is no host with a port: javascript:1 once read as https://javascript:1
  // and let its commas split. In the list and in the Profile Link box alike.
  for (const scheme of ['javascript', 'data', 'vbscript', 'file', 'blob', 'about']) {
    const typed = `${scheme}:1${scheme === 'javascript' ? '/alert(1)' : ''},evil.com`;
    split(typed, { urls: [], left: [typed] });
    split(`${typed} x.com/ada`, { urls: ['https://x.com/ada'], left: [typed] });
    for (const one of [typed, typed.split(',')[0], `${scheme}:1`]) if (socialUrl(one) !== null) errors.push(`social paste guard: socialUrl(${JSON.stringify(one)}) is not null, got ${JSON.stringify(socialUrl(one))}`);
  }
  // One address in the Profile Link box is kept as typed (a ! ends Wham!); a dotted host keeps its port, a lone word does not.
  for (const [typed, want] of [['https://en.wikipedia.org/wiki/Wham!', 'https://en.wikipedia.org/wiki/Wham!'], ['  https://x.com/ada  ', 'https://x.com/ada'],
    ['instagram.com/ada', 'https://instagram.com/ada'], ['example.com:8080/x', 'https://example.com:8080/x'], ['localhost:3000', null], ['javascript:1', null]]) {
    const got = socialUrl(typed);
    if (got !== want) errors.push(`social paste guard: socialUrl(${JSON.stringify(typed)}) is not ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  for (const [typed, want] of [['((a.b))', 'a.b'], ['[a.b]]', 'a.b'], ['a.b/c)).', 'a.b/c'], ['a.b/(c))', 'a.b/(c)'], ['<a.b>', 'a.b'], [' ', '']]) {
    const got = trimAddress(typed);
    if (got !== want) errors.push(`social paste guard: trimAddress(${JSON.stringify(typed)}) is not ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  // The brackets are counted once: a word ending in 50,000 closing brackets once took seconds (each mark counted them again).
  const long = `a.b/${')'.repeat(50000)}`, t0 = performance.now(), got = trimAddress(long), ms = performance.now() - t0;
  if (got !== 'a.b/') errors.push(`social paste guard: trimAddress of a.b/ and 50,000 ) is not a.b/, got ${got.length} characters`);
  if (ms > 100) errors.push(`social paste guard: trimAddress of a.b/ and 50,000 ) took ${Math.round(ms)} ms, want under 100`);
  const t1 = performance.now(), many = splitSocialLinks(long), ms2 = performance.now() - t1;
  if (JSON.stringify(many) !== JSON.stringify({ urls: ['https://a.b/'], left: [] })) errors.push(`social paste guard: splitSocialLinks of a.b/ and 50,000 ) is not https://a.b/, got ${JSON.stringify(many).slice(0, 120)}`);
  if (ms2 > 100) errors.push(`social paste guard: splitSocialLinks of a.b/ and 50,000 ) took ${Math.round(ms2)} ms, want under 100`);
}
