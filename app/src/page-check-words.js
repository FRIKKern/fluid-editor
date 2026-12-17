// Check Page's Words rows (ours, not read on the oracle): words left over from a template or a placeholder, and a word
// typed twice in a row. A Text, Button, Quote, Accordion or Menu block is read: Lorem ipsum (any of its usual Latin
// words), 'Your title here', 'Add text here', 'Write something', 'Button' as a button's only words, and a section
// template's starter phrase of three words or more left as a whole line or sentence (read from SECTION_TEMPLATES when first asked, so a
// new template is covered). 'the the' gives 'Repeated word: the the'; numbers, a name capitalised twice ('Bora Bora')
// and the grammatical 'had had' and 'that that' do not count. Each row carries group: 'words' and the words to select,
// so a press on a Text's row opens it for writing with them selected (editor.js). Pure but selectWords: no DOM is read.
import { sectionName } from './section-outline.js';
import { SECTION_TEMPLATES } from './section-templates.js';

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'", apos: "'" };
// A tag pattern ending [^>]*> fails only where no '>' follows, so it runs on the text up to the last '>' and the rest is
// kept as it is: one pass, where a long run of '<' or '<br' with no '>' after it would rescan to the end at each one.
const tagsOff = (s, re, by) => { const end = s.lastIndexOf('>') + 1; return s.slice(0, end).replace(re, by) + s.slice(end); };
// <script> or <style> up to its own closing tag (any case) becomes a line break; one with no closing tag after it stays.
// Each name's next closing tag is looked up once and kept while the scan is before it, so a long run of '<script' with
// no '</script>' after it is not read to the end at each one.
const OPEN = /<(script|style)\b/gi;
function codeOff(s) {
  const lower = s.replace(/[A-Z]+/g, (m) => m.toLowerCase()), close = new Map();
  let out = '', at = 0;
  OPEN.lastIndex = 0;
  for (let m = OPEN.exec(s); m; m = OPEN.exec(s)) {
    const shut = `</${m[1].toLowerCase()}>`, from = m.index + m[0].length;
    let next = close.get(shut);
    if (next === undefined || (next >= 0 && next < from)) close.set(shut, next = lower.indexOf(shut, from));
    if (next < 0) continue;
    out += `${s.slice(at, m.index)}\n`;
    at = OPEN.lastIndex = next + shut.length;
  }
  return out + s.slice(at);
}
// A block's HTML as plain words: a paragraph, heading, list item or <br> ends a line, so words never run across them.
const plain = (h) => tagsOff(tagsOff(codeOff(String(h || '')), /<br\b[^>]*>|<\/?(p|h[1-6]|li|ul|ol|div|pre|blockquote)\b[^>]*>/gi, '\n'), /<[^>]*>/g, '')
  .replace(/&(amp|lt|gt|quot|nbsp|#39|apos);/g, (_, e) => ENT[e]);
const norm = (s) => ` ${String(s).toLowerCase().replace(/[^\p{L}\p{N}@]+/gu, ' ').trim()} `;
const LATIN = /\b(lorem|ipsum|dolor sit amet|consectetur|adipiscing|eiusmod|incididunt)\b/i;
const FIXED = ['Your title here', 'Add text here', 'Write something'];

// A piece without its closing stops, read back from its end: /[.?!,:;]+$/ would rescan a long run of them from each one.
const stopsOff = (p) => { let end = p.length; while (end && '.?!,:;'.includes(p[end - 1])) end--; return p.slice(0, end); };
// Each line and sentence of some words, trimmed of its closing stop.
const segments = (t) => plain(t).split(/\n|(?<=[.?!])\s+/).map((p) => stopsOff(p.trim())).filter(Boolean);
let starters = null;
// The templates' starter phrases: each line and sentence of their words with three words or more.
function starterPhrases() {
  if (starters) return starters;
  const out = new Set();
  const add = (t) => segments(t).filter((p) => p.split(/\s+/).length >= 3).forEach((p) => out.add(p));
  for (const t of SECTION_TEMPLATES) for (const [b] of t[3] || []) {
    add(b.html); add(b.label);
    for (const it of b.items || []) { add(it.title); add(it.description); }
  }
  return (starters = new Map([...out].map((p) => [norm(p), p])));
}

// { label, words } of the first placeholder in text, or null; words is what to select.
function placeholderAt(text) {
  const t = String(text || ''), latin = LATIN.exec(t);
  if (latin) return { label: 'Lorem ipsum', words: latin[0] };
  const n = norm(t);
  const fixed = FIXED.find((p) => n.includes(norm(p)));
  if (fixed) return { label: fixed, words: fixed };
  // A starter phrase counts as a whole line or sentence, so 'See what we offer below' is not 'What we offer'.
  const hit = segments(t).map((p) => starterPhrases().get(norm(p))).find(Boolean);
  return hit ? { label: hit, words: hit } : null;
}
export const placeholderIn = (text) => placeholderAt(text)?.label ?? null;

const SAME_ON_PURPOSE = new Set(['had', 'that']);
// Each word typed twice in a row on one line, as typed: 'we bake the the bread' gives ['the the'].
export function repeatedWords(text) {
  const out = [], t = String(text || ''), re = /(?<![\p{L}\p{N}'’])([\p{L}'’]+)[ \t ]+(?=([\p{L}'’]+)(?![\p{L}\p{N}'’]))/gu;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    const [all, a, b] = m;
    if (a.toLowerCase() !== b.toLowerCase() || SAME_ON_PURPOSE.has(a.toLowerCase())) continue;
    if (/^\p{Lu}/u.test(a) && /^\p{Lu}/u.test(b)) continue; // a name, 'Bora Bora'
    out.push(`${all}${b}`);
  }
  return out;
}

// A block's words as [text, isButtonLabel] pieces; blocks with no words of their own give none.
function piecesOf(b) {
  if (b.type === 'text') return [[plain(b.html)]];
  if (b.type === 'button') return [[String(b.label || ''), true]];
  if (b.type === 'accordion') return (b.items || []).flatMap((it) => [[plain(it.title)], [plain(it.description)]]);
  if (b.standin === 'quote') return [[String(b.quote ?? '')], [String(b.source ?? '')]];
  if (b.type === 'shape' && b.label === 'Menu') return [[String(b.sp?.mnText ?? '')]];
  return [];
}

// The rows: { sid, bid, what, where, block, tab: null, field: null, group: 'words', words }, in page order.
export function wordIssues(model, words) {
  const out = [];
  for (const s of model.sections || []) {
    let where = null;
    for (const b of (s.blocks || []).flatMap((b) => [b, ...(b.children || [])])) {
      const row = (what, w) => out.push({ sid: s.id, bid: b.id, what, where: where ??= sectionName(s, words), block: kind(b), tab: null, field: null, group: 'words', words: w });
      const pieces = piecesOf(b);
      const ph = pieces.map(([t, label]) => (label && t.trim().toLowerCase() === 'button' ? { label: 'Button', words: t.trim() } : placeholderAt(t))).find(Boolean);
      if (ph) row(`Placeholder words: ${ph.label}`, ph.words);
      for (const r of new Set(pieces.flatMap(([t]) => repeatedWords(t)))) row(`Repeated word: ${r}`, r);
    }
  }
  return out;
}

// Selects the first place words stand in root's text (case and spacing aside); false when they are not found in one piece.
export function selectWords(root, words) {
  const d = root?.ownerDocument, w = String(words || '').trim();
  if (!d || !w) return false;
  const re = new RegExp(w.split(/\s+/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\u00a0]+'), 'i');
  const walk = d.createTreeWalker(root, 4);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const m = re.exec(n.data);
    if (!m) continue;
    const r = d.createRange();
    r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
    const sel = d.defaultView?.getSelection();
    sel?.removeAllRanges(); sel?.addRange(r);
    return true;
  }
  return false;
}
