// scripts/cases/chrome/export-folders-linear.mjs: Export Site's tag reader (export-folders.js, which Folders, Print Site,
// the sitemap, llms.txt, the search index and one-file export read pages with) reads a long page in linear time. Three
// paths took time with the square of their length: a raw-text element's end (/<\/style(?=[\t\n\f\r />])[^>]*>/gi ran on to
// the end from every '</style ' with no '>' after it), ATTR's leading \s+ (tried again at every space of a run no name
// follows, so a tag of many spaces before its '/>' took seconds) and a closing tag in <svg> or <math>, which searched back
// through every open element. Five of the timed cases below took 4 to 7 s each before (40,000 '</style ', 120,000
// spaces in a tag three ways, 30,000 '</x' in an <svg>) and read in a few ms now. Every text reads as before: the old
// regexes and search are kept below and a seeded fuzz compares them, thrown errors included.
import { changeExportAttributes, exportAttributes, exportHead, exportRawEnd, exportTags } from '../../../app/src/export-folders.js';

// The reader as it was, for parity.
const TAG = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[|<(\/?)([a-z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTR = /(\s+)([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g;
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'iframe', 'xmp', 'noembed', 'noframes', 'noscript']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const SVG_HTML = new Set(['desc', 'foreignobject', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const decode = (text) => text.replace(/&(?:#(?:(\d+)|x([\da-f]+));?|([a-z]+);)/gi, (all, dec, hex, name) => {
  if (name) { const key = name.toLowerCase(); return Object.hasOwn(ENTITIES, key) ? ENTITIES[key] : all; }
  const cp = dec ? Number(dec) : parseInt(hex, 16);
  return cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff) ? '�' : String.fromCodePoint(cp);
});
function oldRawEnd(html, name, at) {
  if (name !== 'script') {
    const end = new RegExp(`</${name}(?=[\\t\\n\\f\\r />])[^>]*>`, 'gi');
    end.lastIndex = at;
    return end.test(html) ? end.lastIndex : html.length;
  }
  return exportRawEnd(html, name, at); // the script path is unchanged
}
function oldAttributes(tag) {
  const attrs = new Map();
  for (const [, , key, double, single, bare] of tag.attrs.matchAll(ATTR)) {
    const name = key.toLowerCase();
    if (!attrs.has(name)) attrs.set(name, decode(double ?? single ?? bare ?? ''));
  }
  return attrs;
}
function oldChange(tag, change) {
  const start = tag.name.length + 1;
  const attrs = tag.attrs.replace(ATTR, (attr, space, key, double, single, bare) => {
    const value = change(key.toLowerCase(), decode(double ?? single ?? bare ?? ''));
    if (value === undefined) return attr;
    return value === null ? '' : `${space}${key}="${escapeHtml(value)}"`;
  });
  return tag.text.slice(0, start) + attrs + tag.text.slice(start + tag.attrs.length);
}
function oldSelfClosing(attrs) {
  if (!attrs.endsWith('/')) return false;
  const last = [...attrs.matchAll(ATTR)].at(-1);
  return !last?.[5] || last.index + last[0].length !== attrs.length;
}
function* oldTags(html, { includeTemplates = false } = {}) {
  const tags = new RegExp(TAG), context = [];
  let templates = 0;
  for (let match; (match = tags.exec(html));) {
    const [, close, name, attrs] = match;
    const parent = context.at(-1);
    if (!name) {
      if (match[0].startsWith('<![')) {
        const end = parent?.ns && match[0] === '<![CDATA[' ? ']]>' : '>';
        const at = html.indexOf(end, tags.lastIndex);
        tags.lastIndex = at < 0 ? html.length : at + end.length;
      }
      continue;
    }
    const key = name.toLowerCase();
    let ns;
    if (close) {
      const at = context.findLastIndex((el) => el.name === key);
      if (at >= 0) { ns = context[at].ns; context.length = at; }
    } else {
      const mathChild = parent?.ns === 'math' && (key === 'mglyph' || key === 'malignmark');
      ns = parent?.htmlChildren && !mathChild ? undefined : parent?.ns;
      if (!ns && (key === 'svg' || key === 'math')) ns = key;
      if (ns === 'math' && parent?.name === 'annotation-xml' && key === 'svg') ns = 'svg';
      if (!ns && RAW_TEXT.has(key)) tags.lastIndex = oldRawEnd(html, key, tags.lastIndex);
      else if ((ns || parent) && !(ns ? oldSelfClosing(attrs) : VOID.has(key))) {
        const encoding = ns === 'math' && key === 'annotation-xml' ? oldAttributes({ attrs }).get('encoding') : '';
        const htmlChildren = ns === 'svg' ? SVG_HTML.has(key)
          : ns === 'math' && (MATH_TEXT.has(key) || /^(?:text\/html|application\/xhtml\+xml)$/i.test(encoding || ''));
        context.push({ name: key, ns, htmlChildren });
      }
    }
    if (!includeTemplates && !ns && key === 'template') { templates = Math.max(0, templates + (close ? -1 : 1)); continue; }
    if (templates) continue;
    yield { name: key, close: !!close, attrs, text: html.slice(match.index, tags.lastIndex), at: match.index };
  }
}

const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const res = (f) => { try { return `= ${JSON.stringify(f(), (k, v) => (v === undefined ? '(undefined)' : v instanceof Map ? [...v] : v))}`; } catch (e) { return `! ${e?.constructor?.name}: ${e?.message}`; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`export folders linear: ${what}`);
  const short = (s) => JSON.stringify(typeof s === 'string' && s.length > 60 ? `${s.slice(0, 40)}… (${s.length})` : s);

  // Long inputs: each read once.
  const fast = (what, f, want) => {
    const t = performance.now();
    const got = res(f);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${got.slice(0, 200)}, want ${want.slice(0, 200)}`);
  };
  const N = 120000, spaces = ' '.repeat(N);
  const closes = '</style '.repeat(N / 3);
  fast('<style> then 40,000 "</style " with no ">"', () => exportRawEnd(`<style>${closes}`, 'style', 7), `= ${7 + closes.length}`);
  fast('<title> then 40,000 "</TITLE\\t" and a ">" at the end', () => [...exportTags(`<title>${'</TITLE\t'.repeat(N / 3)}>x<p>`)].map((t) => [t.name, t.at, t.text.length]),
    `= ${JSON.stringify([['title', 0, 7 + 8 * (N / 3) + 1], ['p', 7 + 8 * (N / 3) + 2, 3]])}`);
  fast('<svg><g then 120,000 spaces and "/>"', () => [...exportTags(`<svg><g${spaces}/><x></svg>`)].map((t) => t.name), `= ${JSON.stringify(['svg', 'g', 'x', 'svg'])}`);
  fast('a tag\'s attributes: 120,000 spaces then "/"', () => exportAttributes({ attrs: `${spaces}/` }), '= []');
  fast('a tag\'s attributes: 120,000 spaces then a=1', () => exportAttributes({ attrs: `${spaces}a=1` }), `= ${JSON.stringify([['a', '1']])}`);
  fast('changing a tag of 120,000 spaces', () => changeExportAttributes({ name: 'p', attrs: `${spaces}=`, text: `<p${spaces}=>` }, () => 'x').length, `= ${N + 4}`);
  fast('<svg> with 30,000 <g> and 30,000 </x>', () => [...exportTags(`<svg>${'<g>'.repeat(30000)}${'</x>'.repeat(30000)}<style>a</style>`)].length, `= ${1 + 60000 + 2}`);
  fast('<math> with 30,000 <mrow> then a </math>', () => [...exportTags(`<math>${'<mrow>'.repeat(30000)}</math><title>a</title>`)].at(-1).text, `= "<title>a</title>"`);

  // Short texts the old reader read, read the same.
  for (const [html, name, at, want] of [
    ['<style>a</style>b', 'style', 7, 16], ['<style>a</STYLE\n x>b', 'style', 7, 19], ['<style>a</style', 'style', 7, 15],
    ['<style>a</stylex>b</style>', 'style', 7, 26], ['<style></style ', 'style', 7, 15], ['</style>', 'style', 9, 8],
    ['</Key>', 'key', 0, 6], ['</style>', 'st.le', 0, 8], ['</style>', '', 0, 8], ['</h1 >', 'H1', 0, 6],
    ['<style>a</style>', 'style', '3', 16], ['<style>a</style>', 'style', NaN, 16], ['<style>a</style>', 'style', -4, 16],
  ]) {
    const got = res(() => exportRawEnd(html, name, at)), old = res(() => oldRawEnd(html, name, at));
    if (got !== `= ${want}` || got !== old) say(`exportRawEnd(${short(html)}, ${short(name)}, ${short(at)}) ${got}, was ${old}, want ${want}`);
  }

  // Not a string, a String object, an object with its own toString, matchAll or replace: as before, thrown errors included.
  const odd = () => [undefined, null, 5, true, Symbol('s'), 10n, new String('</style a> b=1'), { toString: () => ' a="x" </style>' }, ['</style>'], {}];
  for (let i = 0; i < odd().length; i++) {
    for (let k = 0; k < odd().length; k++) {
      const got = res(() => exportRawEnd(odd()[i], 'style', odd()[k])), old = res(() => oldRawEnd(odd()[i], 'style', odd()[k]));
      if (got !== old) say(`exportRawEnd(odd ${i}, style, odd ${k}) ${got}, was ${old}`);
      const named = res(() => exportRawEnd('</style></x >', odd()[i], odd()[k])), oldNamed = res(() => oldRawEnd('</style></x >', odd()[i], odd()[k]));
      if (named !== oldNamed) say(`exportRawEnd(text, odd ${i}, odd ${k}) ${named}, was ${oldNamed}`);
    }
    for (const [what, f, g] of [
      ['exportAttributes', (a) => exportAttributes({ attrs: a }), (a) => oldAttributes({ attrs: a })],
      ['changeExportAttributes', (a) => changeExportAttributes({ name: 'p', attrs: a, text: '<p a=b>' }, (k) => k), (a) => oldChange({ name: 'p', attrs: a, text: '<p a=b>' }, (k) => k)],
      ['exportTags', (a) => [...exportTags(a)], (a) => [...oldTags(a)]],
    ]) {
      const got = res(() => f(odd()[i])), old = res(() => g(odd()[i]));
      if (got !== old) say(`${what} of odd ${i}: ${got}, was ${old}`);
    }
  }
  const ownMatch = () => ({ matchAll: (re) => [[' a=1', ' ', `${re.source.length}${re.flags}`, '1']] });
  if (res(() => exportAttributes({ attrs: ownMatch() })) !== res(() => oldAttributes({ attrs: ownMatch() }))) say('own matchAll is not asked as before');
  const ownReplace = () => ({ replace: (re, f) => f(' a', ' ', `${re.source.length}${re.flags}`), length: 2 });
  if (res(() => changeExportAttributes({ name: 'p', attrs: ownReplace(), text: '<p a>' }, () => 'v')) !== res(() => oldChange({ name: 'p', attrs: ownReplace(), text: '<p a>' }, () => 'v'))) say('own replace is not asked as before');

  // Seeded fuzz: random pages of tags, quotes, spaces and raw-text ends read as the old reader read them.
  const parts = ['<', '>', '/', ' ', '\t', '\n', '\f', '\v', ' ', '"', "'", '=', 'a', 'S', '-', '!', '</style', '</STYLE', '</stYle\t',
    '</title', '</textarea ', '<script', '</script', '<!--', '-->', '<svg', '<math', '<g', '</g', '</svg>', '</math>',
    '<annotation-xml encoding="text/html">', '<foreignObject>', '<mi>', '<template>', '</template>', '<style>', '<title>',
    '<head>', '</head>', '<meta charset=x>', ' href="a.html"', " src='b'", ' x=y/', '<![CDATA[', ']]>', '&amp;', '&#65;', 'K', 'ſ', '\ud83d'];
  const rnd = mulberry32(0xf01d);
  const changes = [() => undefined, () => null, (k, v) => k + v, (k) => (k === 'x' ? null : k === 'href' ? 'n"<&>' : undefined)];
  const names = ['style', 'STYLE', 'title', 'textarea', 'k', 'st*le', '', 'x|y'];
  let diffs = 0;
  for (let n = 0; n < 6000 && diffs < 5; n++) {
    let s = '';
    for (let len = 1 + Math.floor(rnd() * 30); len > 0; len--) s += parts[Math.floor(rnd() * parts.length)];
    const name = names[Math.floor(rnd() * names.length)], at = Math.floor(rnd() * (s.length + 2)), change = changes[Math.floor(rnd() * changes.length)];
    for (const [what, got, old] of [
      ['exportRawEnd', () => exportRawEnd(s, name, at), () => oldRawEnd(s, name, at)],
      ['exportTags', () => [...exportTags(s)], () => [...oldTags(s)]],
      ['exportTags with templates', () => [...exportTags(s, { includeTemplates: true })], () => [...oldTags(s, { includeTemplates: true })]],
      ['exportAttributes', () => exportAttributes({ attrs: s }), () => oldAttributes({ attrs: s })],
      ['changeExportAttributes', () => [...exportTags(s, { includeTemplates: true })].map((t) => changeExportAttributes(t, change)),
        () => [...oldTags(s, { includeTemplates: true })].map((t) => oldChange(t, change))],
      ['exportHead', () => { const h = exportHead(s); return [h.end, h.tags.map((t) => t.at)]; },
        () => { let end = null; const at = [], seen = { explicit: false };
          for (const t of oldTags(s)) {
            if (t.name === 'html') continue;
            if (t.name === 'body') break;
            if (t.name === 'head') { if (t.close) { end = t.at; break; } seen.explicit = true; continue; }
            if (!seen.explicit && !['base', 'link', 'meta', 'noscript', 'script', 'style', 'title'].includes(t.name)) break;
            if (!t.close) at.push(t.at);
          }
          return [end, at]; }],
    ]) {
      const a = res(got), b = res(old);
      if (a !== b) { diffs++; say(`${what}(${short(s)}): ${a.slice(0, 160)}, was ${b.slice(0, 160)}`); }
    }
  }
};
