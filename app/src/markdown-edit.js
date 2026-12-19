import { markdownLineKinds, refKey, safeUrl } from './markdown.js';
import { mdRenumber } from './md-renumber.js';

// The Markdown block's toolbar and keys as edits of its text (parity/findings/CAP-T10MD2.json, CAP-T10MD3.json,
// CAP-T10MD5.json, CAP-T10MD6.json, CAP-T10MD7.json). Each takes the text and selection and returns { value, start, end }.
const lineStart = (v, at) => (at ? v.lastIndexOf('\n', at - 1) + 1 : 0);
const lineEnd = (v, at) => { const n = v.indexOf('\n', at); return n < 0 ? v.length : n; };
// A numbered list around the edit counts again from its first number, in the same edit (md-renumber.js).
const renumbered = (r) => r && mdRenumber(r.value, r.start, r.end);
const stars = (v, at, step) => { let n = 0; for (let i = step < 0 ? at - 1 : at; v[i] === '*'; i += step) n++; return n; };

// Bold and Italic take the marks off when the selection sits right inside them, and otherwise wrap it, marks
// and all (CAP-T10EDITS.json): an odd run of stars around it is Italic, two or more is Bold.
const fits = (n, l, r) => (n === 2 ? l >= 2 && r >= 2 : l % 2 === 1 && r % 2 === 1);
// The marks of a line (> * # and the like) stay out of a selection, and so does a last line it only just reaches
// (CAP-T10WRAP.json, CAP-T10EDITS3.json). Over several lines only the ends are moved.
const LINE_LEAD = /^(?:\s*(?:[*+-] +|\d+[.)] +|> ?|#{1,6} +))+/;
// A selection starting at a line's end begins at its next text (PRED-T10FIX.json, CAP-T10FIX.json).
const pastLineEnd = (v, s, e) => { const m = /^[ \t]*\n\s*/.exec(v.slice(s, e)); return m && m[0].length < e - s ? s + m[0].length : s; };
function pastMarks(v, s, e) {
  if (e > s && v[e - 1] === '\n') e--;
  s = pastLineEnd(v, s, e);
  const past = (at) => { const from = lineStart(v, at), m = LINE_LEAD.exec(v.slice(from, lineEnd(v, at))); return m && at < from + m[0].length ? from + m[0].length : at; };
  const a = past(s), b = past(e);
  return [a, Math.max(a, b)];
}
export function mdWrap(v, s0, e0, mark) {
  const n = mark.length, [s, e] = pastMarks(v, s0, e0);
  if (fits(n, stars(v, s, -1), stars(v, e, 1))) return { value: v.slice(0, s - n) + v.slice(s, e) + v.slice(e + n), start: s - n, end: e - n };
  return { value: `${v.slice(0, s)}${mark}${v.slice(s, e)}${mark}${v.slice(e)}`, start: s + n, end: e + n };
}

// Cmd+E (ours): the selection in backticks, or out of them when it sits right inside a code span, as Bold does with
// stars. A selection holding ticks takes a longer run, and a space inside when it starts or ends on one, so it stays one span.
const ticks = (v, at, step) => { let n = 0; for (let i = step < 0 ? at - 1 : at; v[i] === '`'; i += step) n++; return n; };
export function mdCode(v, s0, e0) {
  const [s, e] = s0 === e0 ? [s0, e0] : pastMarks(v, s0, e0);
  const l = ticks(v, s, -1);
  if (s < e && l && l === ticks(v, e, 1)) return { value: v.slice(0, s - l) + v.slice(s, e) + v.slice(e + l), start: s - l, end: e - l };
  const ls = v[s - 1] === ' ' && v[e] === ' ' ? ticks(v, s - 1, -1) : 0; // the space a span starting or ending on a tick has
  if (s < e && ls && ls === ticks(v, e + 1, 1)) return { value: v.slice(0, s - ls - 1) + v.slice(s, e) + v.slice(e + ls + 1), start: s - ls - 1, end: e - ls - 1 };
  const t = v.slice(s, e), n = Math.max(0, ...(t.match(/`+/g) || []).map((r) => r.length)) + 1;
  const mark = '`'.repeat(n), pad = /^`|`$/.test(t) ? ' ' : '', at = n + pad.length;
  return { value: `${v.slice(0, s)}${mark}${pad}${t}${pad}${mark}${v.slice(e)}`, start: s + at, end: e + at };
}
// Cmd+Alt+C (ours): the lines the selection touches, or the caret's line, between fence lines; or the fence taken away
// when they already sit between one, or the selection holds the fence lines too. Ticks inside make the fence longer.
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/;
export function mdFence(v, s, e) {
  const last = e > s && v[e - 1] === '\n' ? e - 1 : e, from = lineStart(v, s), to = lineEnd(v, last);
  const lines = v.split('\n'), first = v.slice(0, from).split('\n').length - 1, end = first + v.slice(from, to).split('\n').length - 1;
  const closes = new Map();
  for (let i = 0, open = -1, mark = ''; i < lines.length; i++) {
    const m = FENCE_OPEN.exec(lines[i]);
    if (open < 0) { if (m) { open = i; mark = m[1]; } } else if (m && m[1][0] === mark[0] && m[1].length >= mark.length && /^ {0,3}[`~]+[ \t]*$/.test(lines[i])) { closes.set(open, i); open = -1; }
  }
  const off = closes.get(first - 1) === end + 1 ? [first - 1, end + 1] : end > first && closes.get(first) === end ? [first, end] : null;
  if (off) {
    const keep = [...lines.slice(0, off[0]), ...lines.slice(off[0] + 1, off[1]), ...lines.slice(off[1] + 1)].join('\n');
    const a = lines.slice(0, off[0]).join('\n').length + (off[0] ? 1 : 0), b = a + lines.slice(off[0] + 1, off[1]).join('\n').length;
    const at = (x) => Math.min(b, Math.max(a, x - lines[off[0]].length - 1));
    return { value: keep, start: at(s), end: at(e) };
  }
  const inner = v.slice(from, to), n = Math.max(2, ...(inner.match(/^ {0,3}`{3,}/gm) || []).map((r) => r.trim().length)) + 1;
  const mark = '`'.repeat(n), add = n + 1;
  return { value: `${v.slice(0, from)}${mark}\n${inner}\n${mark}${v.slice(to)}`, start: s + add, end: e + add };
}

// Rewrites each line the selection touches, and carries the selection along.
function eachLine(v, s, e, change) {
  const from = lineStart(v, s), to = lineEnd(v, e);
  let at = from, added = 0, start = s, end = e;
  const lines = v.slice(from, to).split('\n').map((line, i) => {
    const next = change(line), shift = next.length - line.length;
    if (i === 0) start = Math.max(from, s + shift);
    if (e >= at && e <= at + line.length) end = e + added + shift;
    added += shift;
    at += line.length + 1;
    return next;
  });
  return { value: v.slice(0, from) + lines.join('\n') + v.slice(to), start, end: Math.max(start, end) };
}

const LINE_MARKS = { bullet: [/^[*+-] /, '* '], number: [/^\d+\. /, '1. '], quote: [/^> ?/, '> '] };
// A bulleted or numbered list and a quote start each line, and every line starting so takes it off.
export const mdLines = (v, s, e, kind) => renumbered(listLines(v, s, e, kind));
function listLines(v, s, e, kind) {
  const [re, mark] = LINE_MARKS[kind];
  const lines = v.slice(lineStart(v, s), lineEnd(v, e)).split('\n');
  const off = lines.every((l) => re.test(l));
  return eachLine(v, s, e, (l) => (off ? l.replace(re, '') : re.test(l) ? l : mark + l));
}
export const mdHeading = (v, s, e, level) => eachLine(v, s, e, (l) => `${level ? `${'#'.repeat(level)} ` : ''}${l.replace(/^#{1,6} +/, '')}`);

// Bold and Italic dim, and take no press, on a selection over several lines when one it touches is a heading,
// list or quote line (CAP-T10STATE.json, CAP-T10EDITS2.json).
const BLOCK_MARK = /^(?:#{1,6} |\s*[*+-] |\s*\d+\. |\s*> ?)/;
function holdsBlockMark(v, s, e) {
  if (e > s && v[e - 1] === '\n') e--;
  s = pastLineEnd(v, s, e);
  if (lineStart(v, s) === lineStart(v, e)) return false;
  for (let from = lineStart(v, s); from < e || from === s; from = lineEnd(v, from) + 1) {
    if (s < lineEnd(v, from) && BLOCK_MARK.test(v.slice(from, lineEnd(v, from)))) return true;
    if (lineEnd(v, from) >= v.length) break;
  }
  return false;
}
// What the toolbar shows. The list kinds go by the line of the selection's moving end, Bold and Italic by the
// stars around the selection, Link by any link it touches (CAP-T10EDITS.json, CAP-T10STATE.json).
export function mdState(v, s0, e0, head = e0) {
  const line = v.slice(lineStart(v, head), lineEnd(v, head));
  const [s, e] = pastMarks(v, s0, e0), h = /^(#{1,4}) +/.exec(line), l = stars(v, s, -1), r = stars(v, e, 1);
  return { heading: h ? `Heading ${h[1].length}` : 'Paragraph', bullet: LINE_MARKS.bullet[0].test(line), number: LINE_MARKS.number[0].test(line), quote: /^> /.test(line), bold: fits(2, l, r), italic: fits(1, l, r), dim: holdsBlockMark(v, s0, e0), link: !!mdLinkIn(v, s0, e0) };
}

// A quote's new lines take the mark its first line has: > or > and a space (CAP-T10EDITS.json, CAP-T10EDITS2.json).
function quoteMark(v, from) {
  while (from && v[lineStart(v, from - 1)] === '>') from = lineStart(v, from - 1);
  return v[from + 1] === ' ' ? '> ' : '>';
}
// Enter carries a list or quote on, the number going up. On an empty item it leaves a blank line, or a bare >,
// and the same mark below it. On the next, the marks go (CAP-T10MD8.json).
export const mdEnter = (v, s, e) => renumbered(enter(v, s, e));
function enter(v, s, e) {
  if (s !== e) return null;
  const from = lineStart(v, s), head = v.slice(from, s);
  const m = /^(?:([*+-]) |(\d+)\. |(>) ?)/.exec(head);
  if (!m) return null;
  // An empty item, or a number other than 1, can't start a list straight under a paragraph: it is the paragraph's text.
  const above = from ? v.slice(lineStart(v, from - 1), from - 1) : '';
  const twoUp = from > 1 && lineStart(v, from - 1) ? v.slice(lineStart(v, lineStart(v, from - 1) - 1), lineStart(v, from - 1) - 1) : '';
  const isText = (t) => /\S/.test(t) && !/^\s*(?:#{1,6} |[*+-] |\d+\. |>|-{3,}$|\*{3,}$|_{3,}$|```|~~~)/.test(t);
  const setext = /^ {0,3}(?:=+|-+)\s*$/.test(above) && isText(twoUp); // a heading, not a paragraph (CAP-T10FIX.json)
  const inText = isText(above) && !setext;
  const rest = head.slice(m[0].length) + v.slice(s, lineEnd(v, s));
  const cantStart = !m[3] && (!rest || (m[2] && m[2] !== '1'));
  if (cantStart && inText) return null;
  // Under a quote's paragraph line it is that paragraph's text: the spaces before the caret go, and the quote goes on (CAP-T10SCORE.json, CAP-T10FIX.json).
  const inQuote = /^ {0,3}> ?(.*)$/.exec(above);
  if (cantStart && inQuote && isText(inQuote[1])) {
    const cut = from + head.trimEnd().length, mark = quoteMark(v, lineStart(v, from - 1));
    return { value: `${v.slice(0, cut)}\n${mark}${v.slice(s)}`, start: cut + 1 + mark.length, end: cut + 1 + mark.length };
  }
  const done = (value, at) => ({ value, start: at, end: at });
  if (!rest) {
    const to = lineEnd(v, s), before = from ? v.slice(lineStart(v, from - 1), from - 1) : null;
    // An empty item with no list line above just goes (CAP-T10EDITS3.json).
    if ((!m[3] && !/^\s*(?:[*+-] |\d+\. )/.test(above)) || (m[3] && before === '>')) {
      const keep = m[3] && from ? lineStart(v, from - 1) : from;
      const blank = keep === from ? '' : '\n';
      return done(`${v.slice(0, keep)}${blank}${v.slice(to)}`, keep + blank.length);
    }
    const mark = m[3] ? quoteMark(v, from) : m[0], left = m[3] ? '>' : '';
    return done(`${v.slice(0, from)}${left}\n${mark}${v.slice(to)}`, from + left.length + 1 + mark.length);
  }
  const mark = m[1] ? m[0] : m[2] ? `${Number(m[2]) + 1}. ` : quoteMark(v, from);
  return done(`${v.slice(0, s)}\n${mark}${v.slice(s)}`, s + 1 + mark.length);
}
// Cmd+B, Cmd+I and Cmd+K (Ctrl off a Mac) press the bar's Bold, Italic and Link, Cmd+Shift+8, 7 and 9 its Bulleted List,
// Numbered List and Quote (ours). e.code, as the letters and the shifted digits move with the layout.
const MD_KEYS = { KeyB: 'bold', KeyI: 'italic', KeyK: 'link' }, MD_SHIFT_KEYS = { Digit8: 'bullet', Digit7: 'number', Digit9: 'quote' };
export const mdKey = (e) => ((e.metaKey !== e.ctrlKey) && !e.altKey && (e.shiftKey ? MD_SHIFT_KEYS : MD_KEYS)[e.code]) || null;
// Cmd+E marks inline code and Cmd+Alt+C fences the lines (ours, with no bar button): 'code', 'fence' or null.
export const mdCodeKey = (e) => (e.metaKey !== e.ctrlKey && !e.shiftKey && (e.altKey ? e.code === 'KeyC' && 'fence' : e.code === 'KeyE' && 'code')) || null;
// Cmd+Alt+6 5 4 3 pick Heading 1 to 4 and Cmd+Alt+2 1 0 Paragraph, as in a Text block and on the Keyboard Shortcuts
// sheet; the bar's Heading list stops at Heading 4 too.
const MD_HEADING_KEYS = { Digit6: 1, Digit5: 2, Digit4: 3, Digit3: 4, Digit2: 0, Digit1: 0, Digit0: 0 };
export function mdHeadingKey(e) {
  const ok = e.metaKey !== e.ctrlKey && e.altKey && !e.shiftKey;
  return ok && e.code in MD_HEADING_KEYS ? MD_HEADING_KEYS[e.code] : null;
}
// Backspace right after an empty item's mark takes the whole mark.
export const mdBackspace = (v, s, e) => renumbered(backspace(v, s, e));
function backspace(v, s, e) {
  if (s !== e) return null;
  const from = lineStart(v, s), m = /^(?:[*+-] |\d+\. |> )$/.exec(v.slice(from, s));
  if (!m || s !== lineEnd(v, s)) return null;
  return { value: v.slice(0, from) + v.slice(s), start: from, end: from };
}

// Code spans close only on a run of the same number of ticks, and hold no links (CAP-T10SCORE2.json, CAP-T10FIX2.json).
// Each run of ticks knows the next run of its own length, so the line is read once.
function maskCode(line) {
  const runs = [...line.matchAll(/`+/g)], next = [], seen = new Map();
  for (let i = runs.length - 1; i >= 0; i--) { next[i] = seen.get(runs[i][0].length) ?? -1; seen.set(runs[i][0].length, i); }
  let out = '', from = 0;
  for (let i = 0; i < runs.length; i++) {
    const j = next[i];
    if (j < 0) continue;
    const a = runs[i].index, b = runs[j].index + runs[j][0].length;
    out += line.slice(from, a) + ' '.repeat(b - a);
    from = b; i = j;
  }
  return out + line.slice(from);
}
// A definition's line, as the page reader reads it (markdown.js): url..urlEnd is its address, inside any <>.
const LINK_DEF = /^[ \t]*\[[^\]\n]+\]:[ \t]*(?:<([^<>\n]*)>|(\S+))/;
// The reader's kind of each line: 'code', a definition, or null for text.
const kindsOf = (lines) => markdownLineKinds(lines.map((l) => l.replace(/\t/g, '    ')));
// A label as the page reader matches it: case and runs of white space don't count, and the first definition wins.
const labelKey = refKey;
// The first link a selection or caret touches, its edges too: [text](url), [text][label], [text][] or [text]. A fence holds
// none, an image or an escaped bracket isn't one, and a definition's own line holds none. href is the url, inline or from a
// definition, or null when there is none (PRED-T10FIX.json).
// [text](dest "title") as the page reader (markdown.js link()) takes it: dest in <>, or with backslash escapes and parentheses
// balanced one deep; a title in "", '' or (). Else [text][label] or a bare [text].
// It is read in one pass (as one pattern, a line of 8,000 [ took two minutes): the text runs from [ to the first ] after
// it, then the tail after that ] is (dest "title"), with spaces or tabs between, or [label].
const DEST_ANGLE = /<[^<>\n]*>/y, DEST_BARE = /(?:[^\s()\\]|\\.|\((?:[^\s()\\]|\\.)*\))*/y, LABEL = /\[([^\]\n]*)\]/y;
const stickyEnd = (re, s, at) => { re.lastIndex = at; return re.exec(s) ? re.lastIndex : -1; };
// Past the spaces and tabs from i. Where each run of them ends is found for the whole line once, from its end back, so
// many titles that share one close read the spaces after it once.
function spacesFrom(line, memo, i) {
  let at = memo.spaces;
  if (!at) {
    at = memo.spaces = new Int32Array(line.length + 1).fill(line.length);
    for (let k = line.length - 1; k >= 0; k--) at[k] = line[k] === ' ' || line[k] === '\t' ? at[k + 1] : k;
  }
  return i < line.length ? at[i] : i;
}
// Where a title opened at y ends (just past its close), or -1. A \ takes the next character (not a line break) with it.
// Each kind of close is found for the whole line once, from its end back, so many titles left open read it once.
const TITLE_CLOSE = { '"': '"', "'": "'", '(': ')' };
function titleEnd(line, memo, y) {
  const close = TITLE_CLOSE[line[y]];
  if (!close) return -1;
  let at = memo[close];
  if (!at) {
    at = memo[close] = new Int32Array(line.length + 2).fill(-1);
    for (let i = line.length - 1; i >= 0; i--) at[i] = line[i] === close ? i : line[i] !== '\\' ? at[i + 1] : i + 1 < line.length && !/[\n\r\u2028\u2029]/.test(line[i + 1]) ? at[i + 2] : -1;
  }
  return at[y + 1] < 0 ? -1 : at[y + 1] + 1;
}
// The tail at x, in the order the one pattern tried it: a dest in <> first, then a bare one, then none with the title
// straight after the spaces.
function tailAt(line, x, memo) {
  if (line[x] === '[') { const end = stickyEnd(LABEL, line, x); return end < 0 ? null : { end, label: line.slice(x + 1, end - 1) }; }
  if (line[x] !== '(') return null;
  const rest = (dest, d) => {
    const y = spacesFrom(line, memo, d), z = y > d ? titleEnd(line, memo, y) : -1, w = z < 0 ? -1 : spacesFrom(line, memo, z);
    if (w >= 0 && line[w] === ')') return { end: w + 1, dest, title: line.slice(y, z) };
    return line[y] === ')' ? { end: y + 1, dest } : null;
  };
  const y0 = spacesFrom(line, memo, x + 1), a = line[y0] === '<' ? stickyEnd(DEST_ANGLE, line, y0) : -1;
  const b = stickyEnd(DEST_BARE, line, y0);
  return (a >= 0 && rest(line.slice(y0, a), a)) || rest(line.slice(y0, b), b) || (y0 > x + 1 ? rest('', x + 1) : null);
}
// Each [ not after ! or \ that has a ] after it on the line: a link with its tail, or a bare [text] with words in it.
// Every [ before one ] shares that ], and each ] has its tail read once.
function* bracketsOf(line) {
  const memo = {};
  let close = -1;
  for (let p = line.indexOf('['); p >= 0; p = line.indexOf('[', p + 1)) {
    if (close <= p && (close = line.indexOf(']', p + 1)) < 0) return;
    if (line[p - 1] === '!' || line[p - 1] === '\\') continue;
    const t = tailAt(line, close + 1, memo);
    if (t) { yield { index: p, end: t.end, text: line.slice(p + 1, close), dest: t.dest, title: t.title, label: t.label }; p = t.end - 1; continue; }
    let q = p + 1;
    while (q < close && /\s/.test(line[q])) q++;
    if (q < close) { yield { index: p, end: close + 1, text: line.slice(p + 1, close) }; p = close; }
  }
}
// Every link in the text, in order. label: the definition a reference or bare bracket goes by.
function* linksOf(v) {
  const lines = v.split('\n'), kinds = kindsOf(lines);
  const defs = new Map();
  for (const k of kinds) if (k && k !== 'code' && !defs.has(labelKey(k.label))) defs.set(labelKey(k.label), k.href);
  let from = 0;
  for (const [i, line] of lines.entries()) {
    if (kinds[i] === null) {
      for (const m of bracketsOf(maskCode(line))) {
        const start = from + m.index, text = m.text, label = m.dest == null ? m.label || text : null;
        const href = m.dest == null ? (label == null ? undefined : defs.get(labelKey(label))) : m.dest.replace(/^<|>$/g, '').replace(/\\(.)/g, '$1');
        yield { start, end: from + m.end, text, label, href: href ?? null, title: m.title ?? null };
      }
    }
    from += line.length + 1;
  }
}
export function mdLinkIn(v, s, e) {
  for (const l of linksOf(v)) if (s <= l.end && e >= l.start) return l;
  return null;
}
// A definition's line in the text, the one a label reads from.
function defLine(v, label) {
  const lines = v.split('\n'), kinds = kindsOf(lines);
  let from = 0;
  for (const [i, line] of lines.entries()) {
    const k = kinds[i], d = k && k !== 'code' && labelKey(k.label) === labelKey(label) && LINK_DEF.exec(line);
    if (d) { const url = from + d[0].length - (d[1] == null ? d[2].length : d[1].length + 1); return { from, to: from + line.length, url, urlEnd: url + (d[1] ?? d[2]).length }; }
    from += line.length + 1;
  }
  return null;
}
// Add Link on a reference or bare bracket with no definition: the definition goes at the text's end, on the next line after
// another definition, or else after a blank one (CAP-T10FIX3.json, CAP-T10FORM2.json).
export function mdAddDefinition(v, link, href, s, e) {
  const last = kindsOf(v.split('\n')).at(-1);
  return { value: `${v}${last && last !== 'code' ? '\n' : '\n\n'}[${link.label}]: ${href}`, start: s, end: e };
}
// An address as the page reader (markdown.js link()) takes it back unchanged: a space only inside <>, and parentheses
// as written only when balanced one deep, else each one escaped. A backslash is escaped, as the reader drops one.
export const linkDest = (href) => {
  const h = href.replace(/\\/g, '\\\\');
  if (/\s/.test(h) && !/[<>\n]/.test(h)) return `<${h}>`;
  const d = h.replace(/\s/g, encodeURIComponent);
  return /^(?:[^()]|\((?:[^()])*\))*$/.test(d) ? d : d.replace(/[()]/g, '\\$&');
};
// A selection becomes the link's words. With only a caret, the address is its own words.
export function mdSetLink(v, s, e, href) {
  const link = `[${s === e ? href : v.slice(s, e)}](${linkDest(href)})`, at = s + link.length;
  return { value: v.slice(0, s) + link + v.slice(e), start: at, end: at };
}
// Pasting one web address over words in a line links them, as Link would (ours). Anything else on the clipboard, a caret,
// a selection across lines or an address safeUrl refuses (javascript:, data:) is null: the paste goes in as text.
export function mdPasteLink(v, s, e, plain) {
  const href = (plain || '').trim();
  if (s >= e || v.slice(s, e).includes('\n') || !/^[a-z][a-z0-9+.-]*:\S+$/i.test(href) || !safeUrl(href)) return null;
  return mdSetLink(v, s, e, href);
}
// Cells copied from a spreadsheet (two or more lines, tabs between cells) paste as a table (ours): the first line is the
// header, every row padded to the widest line, a | in a cell escaped. It goes on its own lines, after a blank one when text
// is above it, over any selection. One line, or a line with no tab (tab-indented code, a nested list), is null: the paste
// goes in as text.
export function mdPasteTable(v, s, e, plain) {
  // The line ends at the end are cut by a walk back from the end: /\n+$/ was retried by V8 from every line end in a run
  // that text follows, so a paste with a long run of blank lines inside it took the square of the run's length.
  const text = (plain || '').replace(/\r\n?/g, '\n');
  let end = text.length;
  while (end > 0 && text.charCodeAt(end - 1) === 10) end--;
  const lines = text.slice(0, end).split('\n');
  if (lines.length < 2 || !lines.every((l) => l.includes('\t'))) return null;
  const rows = lines.map((l) => l.split('\t').map((c) => c.trim().replace(/\|/g, '\\|'))), width = Math.max(...rows.map((r) => r.length));
  const line = (r) => `| ${[...r, ...Array(width - r.length).fill('')].join(' | ')} |`;
  const table = [line(rows[0]), line(Array(width).fill('---')), ...rows.slice(1).map(line)].join('\n') + '\n';
  const before = v.slice(0, s), after = v.slice(e);
  const lead = !before.trim() || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const tail = after && !after.startsWith('\n') ? '\n' : '';
  const at = before.length + lead.length + table.length;
  return { value: before + lead + table + tail + after, start: at, end: at };
}
export function mdChangeLink(v, link, href) {
  // A reference's address is its definition's, so every reference to it changes (CAP-T10FIX7.json, CAP-T10FORM.json).
  if (link.label != null) { const d = defLine(v, link.label); return { value: v.slice(0, d.url) + href + v.slice(d.urlEnd), start: link.end, end: link.end }; }
  const next = `[${link.text}](${linkDest(href)}${link.title ? ` ${link.title}` : ''})`, at = link.start + next.length;
  return { value: v.slice(0, link.start) + next + v.slice(link.end), start: at, end: at };
}
export function mdRemoveLink(v, link) {
  let at = link.start + link.text.length, value = v.slice(0, link.start) + link.text + v.slice(link.end);
  // The definition goes too, with the blank line above it, unless another reference still uses it (CAP-T10FIX3.json, CAP-T10FORM.json).
  if (link.label != null && ![...linksOf(value)].some((l) => l.label != null && labelKey(l.label) === labelKey(link.label))) {
    const d = defLine(value, link.label);
    if (d) {
      let a = d.from, b = d.to;
      if (a >= 2 && value.slice(a - 2, a) === '\n\n') a -= 2; else if (a >= 1) a -= 1; else if (value[b] === '\n') b += 1;
      if (a < at) at -= b - a;
      value = value.slice(0, a) + value.slice(b);
    }
  }
  return { value, start: at, end: at };
}

// A press on task box k in the Preview (ours): the k-th "- [ ] " line outside fences ticks, or a ticked one unticks.
// Item k of the drawing is item k of the source, as the Preview's press-to-source mapping reads it.
const TASK = /^((?:\s*>)*\s*(?:[-+*]|\d{1,9}[.)]) +)\[([ xX])\] /;
export function mdTaskToggle(text, k) {
  const lines = String(text).split('\n'), kinds = markdownLineKinds(lines.map((l) => l.replace(/\r$/, '').replaceAll('\t', '    ')));
  let seen = -1;
  for (let n = 0; n < lines.length; n++) {
    const m = kinds[n] !== 'code' && TASK.exec(lines[n]);
    if (!m || ++seen !== k) continue;
    lines[n] = `${m[1]}[${m[2] === ' ' ? 'x' : ' '}] ${lines[n].slice(m[0].length)}`;
    return lines.join('\n');
  }
  return String(text);
}
