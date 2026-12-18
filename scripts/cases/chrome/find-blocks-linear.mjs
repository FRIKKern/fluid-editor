// scripts/cases/chrome/find-blocks-linear.mjs: Replace and Replace All in the canvas Find bar (find-blocks.js) swap many
// matches in linear time. A Button label or Accordion title was cut again round each match, last match first, so 80,000
// matches took about 3 s; a Text went through every text node for every match; and Replace All looked for each match's
// block from the page's top. Each now walks its text, nodes and blocks once. What is written, the count and what throws
// are as before: the rows below hold them to the code as it was, and a seeded fuzz compares the two.
import { readFileSync } from 'node:fs';
import { replaceIn } from '../../../app/src/find-blocks.js';
import { quoteOf } from '../../../app/src/render.js';
import { spansAt, putFor } from '../../../app/src/find-case.js';

// find-blocks.js as it was, for the parity rows.
function oldSwap(text, needle, put, how) {
  const at = spansAt(text, needle, how);
  let out = text;
  for (const s of [...at].reverse()) out = out.slice(0, s.at) + putFor(put, s, how) + out.slice(s.at + s.len);
  return [out, at.length];
}
function oldSwapHtml(html, needle, put, how) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const nodes = [], w = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) nodes.push(w.currentNode);
  const starts = [];
  let p = 0;
  for (const n of nodes) { starts.push(p); p += n.data.length; }
  const at = spansAt(nodes.map((n) => n.data).join(''), needle, how);
  if (!at.length) return [html, 0];
  for (const m of [...at].reverse()) {
    const s = m.at, e = s + m.len, p = putFor(put, m, how);
    let first = true;
    nodes.forEach((n, k) => {
      const a = starts[k];
      if (a >= e || a + n.data.length <= s) return;
      n.data = n.data.slice(0, Math.max(s, a) - a) + (first ? p : '') + n.data.slice(Math.min(e, a + n.data.length) - a);
      first = false;
    });
  }
  return [t.innerHTML, at.length];
}
function oldReplaceIn(b, needle, put, how = {}) {
  if (!needle) return 0;
  if (b.type === 'text') { const [html, n] = oldSwapHtml(b.html || '', needle, put, how); if (n) b.html = html; return n; }
  if (b.type === 'button') { const [label, n] = oldSwap(b.label || '', needle, put, how); if (n) b.label = label; return n; }
  if (b.type === 'accordion') return (b.items || []).reduce((sum, it) => { const [title, n] = oldSwap(it.title || '', needle, put, how); if (n) it.title = title; return sum + n; }, 0);
  if (b.standin === 'quote') {
    const q = quoteOf(b), [quote, n] = oldSwap(q.quote, needle, put, how), [source, m] = oldSwap(q.source || '', needle, put, how);
    if (n) b.quote = quote;
    if (m) b.source = source;
    return n + m;
  }
  return b.type === 'code' || b.type === 'markdown' || b.textHtml != null ? -1 : 0;
}

// blockOf and blockFinder are the module's own (Replace All runs them inside the Find bar), read from its source.
const source = readFileSync(new URL('../../../app/src/find-blocks.js', import.meta.url), 'utf8');
const from = source.indexOf('const blockOf = '), to = source.indexOf('export const isFindKey');
const { blockOf, blockFinder } = from >= 0 && to > from ? new Function(`${source.slice(from, to)}\nreturn { blockOf, blockFinder };`)() : {};

// A small stand-in for the page's template and text walker: tags stay as written, '<z/>' adds an empty text node.
const fakeDom = () => {
  const text = (data) => ({ data });
  const parse = (html) => {
    const out = [];
    for (let i = 0; i < html.length;) {
      const lt = html.indexOf('<', i);
      if (lt < 0) { out.push(text(html.slice(i))); break; }
      if (lt > i) out.push(text(html.slice(i, lt)));
      const gt = html.indexOf('>', lt);
      if (gt < 0) { out.push(html.slice(lt)); break; }
      out.push(html.slice(lt, gt + 1));
      if (html.slice(lt, gt + 1) === '<z/>') out.push(text(''));
      i = gt + 1;
    }
    return out;
  };
  return {
    document: {
      createElement: () => {
        const t = { content: { kids: [] } };
        Object.defineProperty(t, 'innerHTML', {
          set(h) { t.content.kids = parse(String(h)); },
          get() { return t.content.kids.map((k) => (typeof k === 'string' ? k : k.data)).join(''); },
        });
        return t;
      },
      createTreeWalker: (root) => {
        const texts = root.kids.filter((k) => typeof k !== 'string');
        let i = -1;
        return { get currentNode() { return texts[i]; }, nextNode() { i++; return i < texts.length ? texts[i] : null; } };
      },
    },
    NodeFilter: { SHOW_TEXT: 4 },
  };
};

const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`find blocks linear: ${what}`);
  if (typeof blockOf !== 'function' || typeof blockFinder !== 'function') { say('blockOf and blockFinder were not found in find-blocks.js'); return; }
  const had = { document: Object.getOwnPropertyDescriptor(globalThis, 'document'), NodeFilter: Object.getOwnPropertyDescriptor(globalThis, 'NodeFilter') };
  const dom = fakeDom();
  Object.defineProperty(globalThis, 'document', { value: dom.document, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'NodeFilter', { value: dom.NodeFilter, configurable: true, writable: true });
  try { run(say); } finally {
    for (const [k, d] of Object.entries(had)) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
  }
};

function run(say) {
  const clip = (v) => JSON.stringify(String(v).slice(0, 80));
  const read = (f) => { try { return { v: f() }; } catch (e) { return { e: `${e?.constructor?.name}: ${e?.message}` }; } };
  const fast = (what, make, key, needle, put, how, want, count) => {
    const b = make();
    const t = performance.now();
    const n = replaceIn(b, needle, put, how);
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (n !== count) say(`${what}: swapped ${n}, want ${count}`);
    const got = key(b);
    if (got !== want) say(`${what}: got ${clip(got)}…, want ${clip(want)}…`);
  };
  const n = 80000;

  // Long texts: one walk each.
  fast('80,000 a in a Button label', () => ({ type: 'button', label: 'ab'.repeat(n) }), (b) => b.label, 'a', 'xy', {}, 'xyb'.repeat(n), n);
  fast('160,000 A in an Accordion title, any case', () => ({ type: 'accordion', items: [{ title: 'A '.repeat(n * 2) }] }), (b) => b.items[0].title, 'a', '', {}, ' '.repeat(n * 2), n * 2);
  fast('80,000 words in a Quote, Whole Word', () => ({ standin: 'quote', quote: 'ab '.repeat(n), source: 'ab' }), (b) => `${b.quote}|${b.source}`, 'ab', 'Z', { wordOn: true }, `${'Z '.repeat(n)}|Z`, n + 1);
  fast('80,000 pattern matches with $1 in a Button label', () => ({ type: 'button', label: 'k1;'.repeat(n) }), (b) => b.label, '(\\d);', '[$1$&$$]', { regexOn: true }, 'k[11;$]'.repeat(n), n);
  fast('80,000 a in one text node of a Text', () => ({ type: 'text', html: `<p>${'ab'.repeat(n)}</p>` }), (b) => b.html, 'a', 'c', {}, `<p>${'cb'.repeat(n)}</p>`, n);
  fast('40,000 text nodes of a Text, a match in each', () => ({ type: 'text', html: '<b>xa</b>'.repeat(n / 2) }), (b) => b.html, 'a', 'y', {}, '<b>xy</b>'.repeat(n / 2), n / 2);
  fast('40,000 matches over two nodes each', () => ({ type: 'text', html: '<i>a</i>b'.repeat(n / 2) }), (b) => b.html, 'ab', 'Q', {}, '<i>Q</i>'.repeat(n / 2), n / 2);
  fast('a long Button label with no match', () => ({ type: 'button', label: 'b'.repeat(n * 5) }), (b) => b.label, 'a', 'c', {}, 'b'.repeat(n * 5), 0);

  // Replace All over a section of 40,000 blocks: each match's block found in one walk of the page.
  {
    const blocks = Array.from({ length: n / 2 }, (_, i) => ({ id: `b${i}`, children: i % 3 ? undefined : [{ id: `c${i}` }] }));
    const model = { sections: [{ id: 's0', blocks: [] }, { id: 's1', blocks }] };
    const hits = blocks.flatMap((b, i) => [{ sid: 's1', bid: b.id }, ...(i % 3 ? [] : [{ sid: 's1', bid: `c${i}` }])]);
    const t = performance.now();
    const find = blockFinder(model);
    const got = hits.map((h) => find(h));
    const ms = performance.now() - t;
    if (ms > 800) say(`Replace All finding 40,000 blocks took ${Math.round(ms)} ms`);
    for (let i = 0; i < hits.length; i += 997) if (got[i] !== blockOf(model, hits[i])) say(`Replace All found a different block for ${JSON.stringify(hits[i])}`);
  }

  // Short and odd texts: written, counted and thrown as before.
  const cases = [
    [{ type: 'button', label: 'Go go' }, 'go', 'run', {}],
    [{ type: 'button', label: 'Go go' }, 'go', 'run', { caseOn: true }],
    [{ type: 'button', label: 'cab ab abc' }, 'ab', 'x', { wordOn: true }],
    [{ type: 'button', label: 'Straße' }, 'SS', 'x', {}],
    [{ type: 'button', label: 'İiİ' }, 'i', '-', {}],
    [{ type: 'button', label: '😀a😀a' }, 'a', '🙂', {}],
    [{ type: 'button', label: 'a1 b2' }, '([a-z])(\\d)', '$2$1$3$$', { regexOn: true }],
    [{ type: 'button', label: 'aaa' }, 'x*', 'y', { regexOn: true }],
    [{ type: 'button', label: 'ab' }, '(', 'y', { regexOn: true }],
    [{ type: 'button', label: 'abc' }, '', 'y', {}],
    [{ type: 'button' }, 'a', 'y', {}],
    [{ type: 'button', label: null }, 'a', 'y', {}],
    [{ type: 'button', label: 5 }, '6', 'y', {}],
    [{ type: 'button', label: 5 }, '5', 'y', {}],
    [{ type: 'button', label: 515 }, '5', 'y', {}],
    [{ type: 'button', label: new String('xax') }, 'a', 'b', {}],
    [{ type: 'button', label: new String('aXa') }, 'a', 'b', {}],
    [{ type: 'button', label: { toString: () => 'a-a' } }, 'a', 'b', {}],
    [{ type: 'button', label: { toString: () => 'a-a', slice: (i, j) => `[${i},${j}]` } }, 'a', 'b', {}],
    [{ type: 'button', label: Symbol('a') }, 'q', 'b', {}],
    [{ type: 'button', label: Symbol('a') }, 'S', 'b', {}],
    [{ type: 'button', label: 'a a' }, 'a', Symbol('p'), {}],
    [{ type: 'button', label: 'b b' }, 'a', Symbol('p'), {}],
    [{ type: 'button', label: 'a a' }, 'a', null, {}],
    [{ type: 'button', label: 'a a' }, 'a', undefined, {}],
    [{ type: 'button', label: 'a a' }, 'a', 7, {}],
    [{ type: 'button', label: 'a a' }, 'a', new String('S'), {}],
    [{ type: 'button', label: 'a a' }, 'a', { toString: () => 'T', valueOf: () => 'V' }, {}],
    [{ type: 'button', label: 'a a' }, 'a', Symbol('p'), { regexOn: true }],
    [{ type: 'accordion', items: [{ title: 'a' }, { title: 7 }, {}, { title: 'aa' }] }, 'a', 'b', {}],
    [{ type: 'accordion', items: [{ title: 'a' }, { title: 7 }] }, '7', 'b', {}],
    [{ type: 'accordion' }, 'a', 'b', {}],
    [{ standin: 'quote' }, 'e', '3', {}],
    [{ standin: 'quote', quote: 'aa', source: null }, 'a', 'b', {}],
    [{ standin: 'quote', quote: 5, source: 'a' }, '5', 'b', {}],
    [{ type: 'text', html: '<p>a<b>b</b>a</p>' }, 'ab', 'X', {}],
    [{ type: 'text', html: '<p>a<z/><b>b</b>a<z/></p>' }, 'ab', 'X', {}],
    [{ type: 'text', html: '<z/>ab<z/>' }, 'ab', '', {}],
    [{ type: 'text', html: 'a<i>bc</i>d<z/>a<i>bcd</i>' }, 'abcd', 'W', {}],
    [{ type: 'text', html: 'x<i>a</i><z/><i>b</i>' }, 'ab', 'W', {}],
    [{ type: 'text', html: 'aaaa' }, 'aa', 'b', {}],
    [{ type: 'text', html: 'a<i>a</i>a<i>a</i>' }, 'a', Symbol('p'), {}],
    [{ type: 'text', html: '' }, 'a', 'b', {}],
    [{ type: 'text' }, 'a', 'b', {}],
    [{ type: 'code', code: 'a' }, 'a', 'b', {}],
    [{ type: 'markdown' }, 'a', 'b', {}],
    [{ type: 'image', textHtml: '' }, 'a', 'b', {}],
    [{ type: 'image' }, 'a', 'b', {}],
  ];
  const show = (b) => { try { return JSON.stringify(b, (k, v) => (typeof v === 'symbol' ? String(v) : v instanceof String ? `String(${v})` : v)); } catch (e) { return `${e?.constructor?.name}`; } };
  const same = (what, make, needle, put, how) => {
    const a = make(), b = make();
    const got = read(() => replaceIn(a, needle, put, how)), want = read(() => oldReplaceIn(b, needle, put, how));
    const g = `${got.e ?? got.v} ${show(a)}`, w = `${want.e ?? want.v} ${show(b)}`;
    if (g !== w) say(`${what}: got ${g.slice(0, 160)}, want ${w.slice(0, 160)}`);
  };
  for (const [b, needle, put, how] of cases) same(`${show(b)} ${JSON.stringify(needle)}`, () => ({ ...b, ...(b.items ? { items: b.items.map((it) => ({ ...it })) } : {}) }), needle, put, how);

  // Review counterexamples, each made fresh for the old code and the new, so state held in a needle, a put or a page
  // starts the same for both.
  const sameMade = (what, make) => {
    const [a, na, pa, ha] = make(), [b, nb, pb, hb] = make();
    const got = read(() => replaceIn(a, na, pa, ha)), want = read(() => oldReplaceIn(b, nb, pb, hb));
    const g = `${got.e ?? got.v} ${show(a)}`, w = `${want.e ?? want.v} ${show(b)}`;
    if (g !== w) say(`${what}: got ${g.slice(0, 160)}, want ${w.slice(0, 160)}`);
    return a;
  };
  // A label that is an object with its own slice: main gives 1 + 2 + 1, the number 4.
  const sliced = sameMade('a label object with its own slice', () => [{ type: 'button', label: { toString: () => 'a', slice: () => 1 } }, 'a', 2, {}]);
  if (sliced.label !== 4) say(`a label object with its own slice: got ${show(sliced.label)}, want 4`);
  // A needle read as 'aa' first and 'a' after: its matches overlap, and main writes 'aaa' as 'x'.
  const shifting = () => { let k = 0; return { toString: () => (k++ ? 'a' : 'aa') }; };
  const over = sameMade('a needle whose words change, in a label', () => [{ type: 'button', label: 'aaa' }, shifting(), 'x', {}]);
  if (over.label !== 'x') say(`a needle whose words change, in a label: got ${show(over.label)}, want "x"`);
  sameMade('a needle whose words change, in a Text', () => [{ type: 'text', html: 'a<i>aa</i>a' }, shifting(), 'x', {}]);
  sameMade('a needle whose words change, in a Quote', () => [{ standin: 'quote', quote: 'aaaa', source: 'aa' }, shifting(), 'x', {}]);
  sameMade('a needle whose words change, Pattern', () => [{ type: 'button', label: 'aaa' }, shifting(), 'x', { regexOn: true }]);
  // A put whose words change each time it is read: made last match first, as before.
  const counting = () => { let k = 0; return { toString: () => `<${k++}>` }; };
  sameMade('a put that counts, in a label', () => [{ type: 'button', label: 'a-a-a' }, 'a', counting(), {}]);
  sameMade('a put that counts, in a Text', () => [{ type: 'text', html: 'a<b>a</b>a' }, 'a', counting(), {}]);
  // A how whose Pattern switch reads off first and on after: 'aa?' is 3 long, its matches at 0 and 2 overlap, and main
  // writes 'aaa' as 'x'.
  const flipping = () => { let k = 0; return { get regexOn() { return k++ > 0; } }; };
  const flipped = sameMade('a Pattern switch that flips, in a label', () => [{ type: 'button', label: 'aaa' }, 'aa?', 'x', flipping()]);
  if (flipped.label !== 'x') say(`a Pattern switch that flips, in a label: got ${show(flipped.label)}, want "x"`);
  const flippedText = sameMade('a Pattern switch that flips, in a Text', () => [{ type: 'text', html: '<p>aaa</p>' }, 'aa?', 'x', flipping()]);
  if (flippedText.html !== '<p>x</p>') say(`a Pattern switch that flips, in a Text: got ${show(flippedText.html)}, want "<p>x</p>"`);

  // Replace All as blockFind runs it: each match's block looked up, then its words replaced, old code against new.
  const replaceAll = (model, hits, finder, rep) => {
    const out = [];
    try {
      const find = finder(model);
      for (const h of hits) {
        const b = find(h);
        out.push(b?.tag ?? null);
        if (b) rep(b, 'a', 'b', {});
      }
    } catch (e) { out.push(`${e?.constructor?.name}: ${e?.message}`); }
    return out.join(',');
  };
  const sameAll = (what, make, want) => {
    const [ma, ha] = make(), [mb, hb] = make();
    const got = read(() => replaceAll(ma, ha, blockFinder, replaceIn)), old = read(() => replaceAll(mb, hb, (m) => (h) => blockOf(m, h), oldReplaceIn));
    const g = got.e ?? got.v, w = old.e ?? old.v;
    if (g !== w) say(`${what}: got ${g}, want ${w}`);
    if (want !== undefined && w !== want) say(`${what}: the old code gave ${w}, the row expects ${want}`);
  };
  // A section id read twice throws: main reads it once per lookup, so the second lookup throws.
  sameAll('a section id that throws when read again', () => {
    let n = 0;
    return [{ sections: [{ get id() { if (n++) throw new Error('read again'); return 's'; }, blocks: [{ id: 'b', tag: 1 }] }] }, [{ sid: 's', bid: 'b' }, { sid: 's', bid: 'b' }]];
  }, '1,Error: read again');
  // A label whose words, when read, move a section's id: main's next lookup finds the other section's block.
  sameAll('a label that changes a section id between lookups', () => {
    const model = { sections: [{ id: 's', blocks: [{ id: 'b1', tag: 1, type: 'button' }, { id: 'b2', tag: 2, type: 'button', label: 'a' }] }, { id: 's', blocks: [{ id: 'b2', tag: 3, type: 'button', label: 'a' }] }] };
    model.sections[0].blocks[0].label = { toString: () => { model.sections[0].id = 'gone'; return 'a'; }, slice: (i, j) => 'a'.slice(i, j) };
    return [model, [{ sid: 's', bid: 'b1' }, { sid: 's', bid: 'b2' }]];
  }, '1,3');
  // A block id behind a getter that moves: each lookup reads it again, as before.
  sameAll('a block id behind a getter', () => {
    let n = 0;
    return [{ sections: [{ id: 's', blocks: [{ get id() { return n++ ? 'b2' : 'b1'; }, tag: 1 }, { id: 'b2', tag: 2 }] }] }, [{ sid: 's', bid: 'b1' }, { sid: 's', bid: 'b2' }, { sid: 's', bid: 'b2' }]];
  });
  // Plain pages: the same blocks and words as before, a stack's child and a repeated section among them.
  sameAll('a plain page', () => [{ sections: [{ id: 's', blocks: [{ id: 'b', tag: 1, type: 'button', label: 'aa', children: [{ id: 'c', tag: 2, type: 'button', label: 'a' }] }] }, { id: 's', blocks: [{ id: 'c', tag: 3 }] }] },
    [{ sid: 's', bid: 'c' }, { sid: 's', bid: 'b' }, { sid: 't', bid: 'b' }, { sid: 's', bid: 'z' }]], '2,1,,');

  // Seeded fuzz against the code as it was: the same words, counts and errors.
  const rand = mulberry32(0x5eed2d0c);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const words = (bits, k) => Array.from({ length: Math.floor(rand() * k) }, () => pick(bits)).join('');
  const textBits = ['a', 'b', 'A', 'B', ' ', 'ab', 'aa', 'é', '1', '😀', '-', '$'];
  const htmlBits = [...textBits, '<i>', '</i>', '<b>', '</b>', '<z/>', '<br>'];
  const needles = ['a', 'b', 'ab', 'aa', 'A', 'b a', 'a a', '1', 'é', '😀', '$'];
  const patterns = ['a', '(a)b?', 'a+', '[ab]{2}', '(a)|(b)', 'x*', '(', '\\d', '.'];
  const puts = ['', 'x', 'XY', '$1', '$&$&', '$$', '$2-$1', 'aa'];
  let rows = 0;
  for (let i = 0; i < 4000; i++) {
    const how = { caseOn: rand() < 0.4, wordOn: rand() < 0.3, regexOn: rand() < 0.3 };
    const needle = how.regexOn ? pick(patterns) : pick(needles), put = pick(puts);
    const kind = pick(['button', 'accordion', 'quote', 'text', 'text']);
    const make = kind === 'button' ? (() => { const label = words(textBits, 40); return () => ({ type: 'button', label }); })()
      : kind === 'accordion' ? (() => { const items = Array.from({ length: Math.floor(rand() * 4) }, () => ({ title: words(textBits, 20) })); return () => ({ type: 'accordion', items: items.map((it) => ({ ...it })) }); })()
        : kind === 'quote' ? (() => { const quote = words(textBits, 30), src = rand() < 0.3 ? undefined : words(textBits, 10); return () => ({ standin: 'quote', quote, source: src }); })()
          : (() => { const html = words(htmlBits, 60); return () => ({ type: 'text', html }); })();
    same(`fuzz ${i} (${kind})`, make, needle, put, how);
    rows++;
  }

  // Replace All's block lookups against blockOf: first section and first block of an id, stacks' children, missing ids,
  // repeated and NaN ids, and pages that throw.
  for (let i = 0; i < 1500; i++) {
    const ids = ['a', 'b', 'c', 1, NaN, undefined];
    const blocks = () => Array.from({ length: Math.floor(rand() * 5) }, () => ({ id: pick(ids), ...(rand() < 0.4 ? { children: Array.from({ length: Math.floor(rand() * 3) }, () => (rand() < 0.03 ? undefined : { id: pick(ids) })) } : {}) }));
    const sections = Array.from({ length: Math.floor(rand() * 4) }, () => (rand() < 0.03 ? undefined : { id: pick(['s', 't', 'u', NaN]), ...(rand() < 0.9 ? { blocks: blocks() } : {}) }));
    const model = rand() < 0.03 ? { sections: rand() < 0.5 ? undefined : { find: () => undefined } } : { sections };
    const hits = Array.from({ length: Math.floor(rand() * 8) }, () => ({ sid: pick(['s', 't', 'u', 'v', NaN]), bid: pick([...ids, 'z']) }));
    const find = blockFinder(model);
    for (const h of hits) {
      const got = read(() => find(h)), want = read(() => blockOf(model, h));
      if (got.e !== want.e || got.v !== want.v) { say(`block lookup ${i} for ${JSON.stringify(h)}: got ${got.e ?? JSON.stringify(got.v)}, want ${want.e ?? JSON.stringify(want.v)}`); break; }
      if (got.e) break;
    }
    rows++;
  }
  if (rows !== 5500) say(`the fuzz ran ${rows} rows, want 5500`);
}
