// scripts/cases/chrome/picture-meta-linear.mjs: a picture's saved description (picture-meta.js) is read from its XMP in
// linear time. The dc:<name> and rdf:li lookups were lazy regexes V8 retried from every opening tag to the end of the packet
// when no closing tag followed, and the tag strip /<[^>]*>/g retried every < with no > after it: 30,000 open
// <dc:description> tags took about 2 s, 50,000 open <rdf:li> about 4 s, and time grew with the square of the count. Each
// is now one indexOf walk; the descriptions read as before.
import { pictureDescription, xmpField } from '../../../app/src/picture-meta.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`picture meta linear: ${what}`);
  // A synthetic PNG: its signature, then the packet's text as UTF-8 (no real picture data).
  const png = (text) => {
    const body = new TextEncoder().encode(text), out = new Uint8Array(8 + body.length);
    out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    out.set(body, 8);
    return out;
  };
  const check = (what, text, want, budget) => {
    const t = performance.now();
    const got = pictureDescription(png(text));
    const ms = performance.now() - t;
    if (budget && ms > budget) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  };
  const title = '<dc:title><rdf:Alt><rdf:li xml:lang="x-default">A red barn at dusk</rdf:li></rdf:Alt></dc:title>';

  // Many opening tags with no closing one: one pass each.
  check('30,000 unclosed <dc:description> then a title', `<x:xmpmeta>${'<dc:description>'.repeat(30000)}${title}</x:xmpmeta>`, 'A red barn at dusk', 800);
  check('50,000 unclosed <rdf:li> in a description', `<x:xmpmeta><dc:description>${'<rdf:li>'.repeat(50000)}A red barn</dc:description></x:xmpmeta>`, 'A red barn', 800);
  // Cut at 125 letters at a word, the run of < goes.
  check('70,000 lone < in a description', `<x:xmpmeta><dc:description>A red barn ${'<'.repeat(70000)}</dc:description></x:xmpmeta>`, 'A red barn', 800);
  check('30,000 <dc:titles> before the title', `<x:xmpmeta>${'<dc:titles>'.repeat(30000)}${title}</x:xmpmeta>`, 'A red barn at dusk', 800);

  // Short packets read as the regexes read them.
  for (const [what, xmp, want] of [
    ['the x-default li', '<dc:description><rdf:Alt><rdf:li xml:lang="fr">Une grange</rdf:li><rdf:li xml:lang=\'x-default\'>A barn</rdf:li></rdf:Alt></dc:description>', 'A barn'],
    ['the first li', '<dc:description><rdf:Seq><rdf:li>First words</rdf:li><rdf:li>Second</rdf:li></rdf:Seq></dc:description>', 'First words'],
    ['no li: tags left out', '<dc:description>A <b>bold</b> barn <i</dc:description>', 'A bold barn <i'],
    ['a name that runs on is another tag', '<dc:descriptions>Not this</dc:descriptions><dc:description>This one</dc:description>', 'This one'],
    ['an unclosed description falls back to the title', `<dc:description>Lost${title}`, 'A red barn at dusk'],
    ['an li open with no > is text', '<dc:description><rdf:li x="1"</dc:description>', '<rdf:li x="1"'],
    ['an unclosed li is stripped', '<dc:description>Left <rdf:li>over</dc:description>', 'Left over'],
    ['entities and letters beyond ASCII', '<dc:description><rdf:li>Bl&#xE5; h&amp;tte 😀 &lt;ok&gt;</rdf:li></dc:description>', 'Blå h&tte 😀 <ok>'],
    ['camera filler is not a description', '<dc:description>OLYMPUS DIGITAL CAMERA</dc:description><dc:title>Harbour</dc:title>', 'Harbour'],
  ]) check(what, `<x:xmpmeta>${xmp}</x:xmpmeta>`, want);

  // The packet is read as a string as RegExp#exec read it: a Symbol throws a TypeError, other values become their text.
  let thrown = null;
  try { xmpField(Symbol('x'), 'title'); } catch (e) { thrown = e; }
  if (!(thrown instanceof TypeError)) say(`a Symbol packet: got ${thrown ? thrown.constructor.name : 'no error'}, want TypeError`);
  for (const [what, xml, want] of [
    ['undefined', undefined, ''],
    ['null', null, ''],
    ['a String object', new String('<dc:title>Boxed</dc:title>'), 'Boxed'],
    ['an object with toString', { toString: () => '<dc:title>Own</dc:title>' }, 'Own'],
  ]) {
    const got = xmpField(xml, 'title');
    if (got !== want) say(`${what} packet: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};
