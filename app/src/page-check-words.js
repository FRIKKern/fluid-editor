// Check Page's Words rows (ours, not read on the oracle): words left from a template or a placeholder, and a word typed
// twice in a row. A Text, Button, Quote, Accordion or Menu holding Lorem ipsum (any of its usual Latin words), 'Your title
// here', 'Add text here', 'Write something', 'Button' as a button's only words, or a section template's starter phrase
// never changed (read from section-templates.js when first asked, so a new template is covered) gets 'Placeholder
// words: …'; 'the the' gets 'Repeated word: the the'. Numbers ('10 10') and a name capitalised twice ('Bora Bora') do not
// count. A Text's row carries select, the words to select when the press opens it for writing (page-check.js). Pure.
import { sectionName } from './section-outline.js';
import { SECTION_TEMPLATES } from './section-templates.js';

const LOREM = /\b(lorem|ipsum|dolor|consectetur|adipiscing|eiusmod|tempor|incididunt|labore|dolore|aliqua)\b/i;
const FIXED = ['Your title here', 'Add text here', 'Write something'];
const unent = (s) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
// HTML as plain lines: a paragraph, heading, list item or <br> ends a line, so a word never runs into the next line's.
const plain = (h) => unent(String(h || '').replace(/<br\s*\/?>|<\/(p|h[1-6]|li|div|pre|blockquote)>/gi, '\n').replace(/<[^>]+>/g, ''));
const norm = (s) => ` ${String(s).toLowerCase().replace(/[^\p{L}\p{N}$@]+/gu, ' ').trim()} `;

// The templates' starter phrases: each line or sentence of their words with four words or more, or naming 'your' or
// 'name' ('Your heading here', 'Name, role'). Short headings and labels ('About us', 'Learn more') are real words too.
let starters = null;
function starterPhrases() {
  if (starters) return starters;
  const said = [];
  const add = (t) => String(t || '').split(/\n|(?<=[.!?])\s+/).forEach((p) => {
    const s = p.trim().replace(/[.!?]+$/, '');
    if (s && (s.split(/\s+/).length >= 4 || /\b(your|name)\b/i.test(s))) said.push(s);
  });
  for (const t of SECTION_TEMPLATES) for (const [b] of t[3]) {
    if (b.type === 'text') add(plain(b.html));
    if (b.type === 'accordion') (b.items || []).forEach((it) => { add(it.title); add(plain(it.description)); });
    if (b.standin === 'quote') { add(b.quote); add(b.source); }
  }
  starters = [...new Set(said)].map((s) => [s, norm(s)]);
  return starters;
}

// The placeholder in text as a person names it ('Lorem ipsum', 'Your title here', a template's phrase), or null.
export function placeholderIn(text) {
  const t = String(text || '');
  if (LOREM.test(t)) return 'Lorem ipsum';
  const n = norm(t);
  if (n.trim() === '') return null;
  for (const f of FIXED) if (n.includes(norm(f))) return f;
  return starterPhrases().find(([, p]) => n.includes(p))?.[0] ?? null;
}

// Each word typed twice in a row with only spaces between, as written ('the the'). Numbers are not words here, and two
// capitalised the same ('Bora Bora') are a name.
export function repeatedWords(text) {
  const t = String(text || ''), out = [], all = [...t.matchAll(/[\p{L}\p{M}']+/gu)];
  for (let k = 1; k < all.length; k++) {
    const a = all[k - 1], b = all[k];
    if (!/^[^\S\n]+$/.test(t.slice(a.index + a[0].length, b.index))) continue;
    if (a[0].toLowerCase() !== b[0].toLowerCase() || (/^\p{Lu}/u.test(a[0]) && /^\p{Lu}/u.test(b[0]))) continue;
    out.push(`${a[0]} ${b[0]}`);
  }
  return out;
}

// The words a block holds, for the five kinds read here; null for any other block.
function textOf(b) {
  if (b.type === 'text') return plain(b.textHtml ?? b.html);
  if (b.type === 'button') return String(b.label || '');
  if (b.type === 'accordion') return (b.items || []).map((it) => `${it.title || ''}\n${plain(it.description)}`).join('\n');
  if (b.standin === 'quote') return `${b.quote ?? ''}\n${b.source ?? ''}`;
  if (b.type === 'shape' && b.label === 'Menu') return String(b.sp?.mnText || '');
  return null;
}
const kindOf = (b) => (b.type === 'shape' && b.label ? b.label : b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const ordered = (s) => [...(s.blocks || [])].sort((a, b) => {
  const p = a.layout?.desktop?.area || [0, 0], q = b.layout?.desktop?.area || [0, 0];
  return p[0] - q[0] || p[1] - q[1];
}).flatMap((b) => [b, ...(b.children || [])]);

// The rows: { sid, bid, what, where, block, tab, field, group: 'words', select }, in page order.
export function wordIssues(model, words) {
  const out = [];
  for (const s of model.sections || []) {
    let where = null;
    for (const b of ordered(s)) {
      const t = textOf(b);
      if (t == null) continue;
      const button = b.type === 'button';
      const row = (what, select) => out.push({ sid: s.id, bid: b.id, what, where: where ??= sectionName(s, words), block: kindOf(b), tab: button ? 'Content' : null, field: button ? 'input[data-content="label"]' : null, group: 'words', select: b.type === 'text' ? select : null });
      const p = button && t.trim() === 'Button' ? 'Button' : placeholderIn(t);
      if (p) row(`Placeholder words: ${p}`, p === 'Lorem ipsum' ? (LOREM.exec(t)?.[0] ?? p) : p);
      for (const r of repeatedWords(t)) row(`Repeated word: ${r}`, r);
    }
  }
  return out;
}

// Selects the first place in root whose words read phrase, whatever the case; false when none does.
export function selectWords(root, phrase) {
  const want = String(phrase || '').toLowerCase(), d = root?.ownerDocument;
  if (!want || !d) return false;
  const walk = d.createTreeWalker(root, 4);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const at = n.data.replace(/ /g, ' ').toLowerCase().indexOf(want);
    if (at < 0) continue;
    const r = d.createRange();
    r.setStart(n, at); r.setEnd(n, at + want.length);
    const sel = d.defaultView.getSelection();
    sel.removeAllRanges(); sel.addRange(r);
    return true;
  }
  return false;
}
