// The Code Editor view's Outline for a Code block (ours, not read on the oracle), read from its Mode: CSS lists each
// rule's selector and each @media block with its rules under it; JavaScript its functions, classes, methods and const
// arrow functions; HTML the elements with an id and the headings, by their words. Each item is { name, line (1-based),
// depth }. md-outline.js draws them and puts the caret on a pressed one's line; Cmd+Shift+O filters them in a box.

// The 1-based line of each offset, from the line starts found once (a binary search each), not by counting from the top.
function lineFinder(text) {
  const starts = [0];
  for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  return (at) => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= at) lo = mid; else hi = mid - 1; }
    return lo + 1;
  };
}
// The text with comments (and, given quotes, strings) blanked, newlines kept, so offsets and lines stay true.
function blank(text, quotes, line) {
  let out = '';
  for (let i = 0; i < text.length;) {
    const c = text[i], two = text.slice(i, i + 2);
    let end = -1;
    if (two === '/*') end = (text.indexOf('*/', i + 2) + 1 || text.length - 1) + 1;
    else if (line && two === '//') end = text.indexOf('\n', i) < 0 ? text.length : text.indexOf('\n', i);
    else if (quotes.includes(c)) {
      end = i + 1;
      while (end < text.length && text[end] !== c && !(c !== '`' && text[end] === '\n')) end += text[end] === '\\' ? 2 : 1;
      end = Math.min(end + 1, text.length);
      out += c + text.slice(i + 1, end - 1).replace(/[^\n]/g, ' ') + (end - 1 > i ? text[end - 1] : '');
      i = end;
      continue;
    }
    if (end < 0) { out += c; i++; continue; }
    out += text.slice(i, end).replace(/[^\n]/g, ' ');
    i = end;
  }
  return out;
}

// CSS: a rule or at-rule is the words before its '{'; its depth is how many blocks hold it. A @keyframes block's steps
// are no rules of their own.
export function cssOutline(text) {
  const t = blank(String(text), '"\'', false), out = [], open = [], lineAt = lineFinder(t);
  let from = -1, frames = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '{') {
      const name = from < 0 ? '' : t.slice(from, i).trim().replace(/\s+/g, ' ');
      if (name && !frames) out.push({ name, line: lineAt(from), depth: open.length });
      const isFrames = /^@(?:-\w+-)?keyframes\b/i.test(name);
      open.push(isFrames);
      if (isFrames) frames++;
      from = -1;
    } else if (c === '}' || c === ';') { if (c === '}' && open.pop()) frames--; from = -1; }
    else if (from < 0 && !/\s/.test(c)) from = i;
  }
  return out;
}

const ID = '[A-Za-z_$][\\w$]*';
// A function's '*' and a method's words take the spaces after them as \s*(?:\*\s*)?, not \s*\*?\s*: two \s* with only an
// optional '*' between them split a run of spaces every way when no name follows, so a line of n spaces took n * n
// steps. A comment or string is blanked to spaces first, so one long comment line in a class (40,000 characters) took
// about 1.3 s, on every draw of the Outline. Both say the same thing (a run of spaces, one '*' at most, then spaces), so
// every line gives the same match, name and index as before; the patterns are made once at load, as before, and
// exec is called as before. Known limits: only each pattern's source text differs (as .source reads it).
const JS_LINE = [
  new RegExp(`^\\s*(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?function\\s*(?:\\*\\s*)?(${ID})`),
  new RegExp(`^\\s*(?:export\\s+)?(?:default\\s+)?class\\s+(${ID})`),
  new RegExp(`^\\s*(?:export\\s+)?(?:const|let|var)\\s+(${ID})\\s*=\\s*(?:async\\s+)?(?:function\\b|(?:\\([^)]*\\)|${ID})\\s*=>)`),
];
// Each word before a method's name ends in \s+ and the line starts with \s*, so the \s* left after '*' added nothing.
const METHOD = new RegExp(`^\\s*(?:static\\s+)?(?:async\\s+)?(?:[gs]et\\s+)?(?:\\*\\s*)?(#?${ID})\\s*\\([^)]*\\)\\s*\\{`);
const NOT_METHOD = /^(?:if|for|while|switch|catch|with|function|return)$/;
// JavaScript, line by line: an item's depth is how many listed items hold it; a method counts inside a class's body only.
export function jsOutline(text) {
  const lines = blank(String(text), '"\'`', true).split('\n'), out = [], stack = [];
  let depth = 0;
  lines.forEach((l, i) => {
    while (stack.length && stack.at(-1).at >= depth) stack.pop();
    let name = null, cls = false;
    for (const [k, re] of JS_LINE.entries()) { const m = re.exec(l); if (m) { name = m[1]; cls = k === 1; break; } }
    if (!name && stack.at(-1)?.cls && stack.at(-1).at === depth - 1) { const m = METHOD.exec(l); if (m && !NOT_METHOD.test(m[1])) name = m[1]; }
    if (name) { out.push({ name, line: i + 1, depth: stack.length }); stack.push({ at: depth, cls }); }
    for (const c of l) depth += c === '{' ? 1 : c === '}' ? -1 : 0;
    depth = Math.max(0, depth);
  });
  return out;
}

// A tag's pattern up to the last '>' only: past it no '<' closes, and trying each one there to the end is n squared.
const upToLastGt = (t) => t.lastIndexOf('>') + 1;
const words = (html) => {
  const cut = upToLastGt(html);
  return (html.slice(0, cut).replace(/<[^>]*>/g, ' ') + html.slice(cut)).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
};
// HTML: each heading by its words (an empty one by its id), and each other element with an id as #id, in order.
export function htmlOutline(text) {
  const src = String(text), out = [];
  // Comments blanked, newlines kept: each <!-- to its first --> after it; with no --> left, none closes, as the pattern did.
  let t = '', at = 0;
  for (let a = src.indexOf('<!--'); a >= 0; a = src.indexOf('<!--', at)) {
    const b = src.indexOf('-->', a + 4);
    if (b < 0) break;
    t += src.slice(at, a) + src.slice(a, b + 3).replace(/[^\n]/g, ' ');
    at = b + 3;
  }
  t += src.slice(at);
  const lineAt = lineFinder(t), closes = new Map();
  // A heading's close: the first </hN> after its open tag. Opens come in order, so a close found stays the answer
  // until an open passes it, and a close not found is not found later either: each tag's text is searched once.
  const closeAfter = (tag, from) => {
    if (!closes.has(tag)) closes.set(tag, { re: new RegExp(`</${tag}\\s*>`, 'gi'), at: -2 });
    const k = closes.get(tag);
    if (k.at === -1 || k.at >= from) return k.at;
    k.re.lastIndex = from;
    return (k.at = k.re.exec(t)?.index ?? -1);
  };
  const tags = [];
  for (const m of t.slice(0, upToLastGt(t)).matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase(), id = /\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[2]), idName = id ? (id[1] ?? id[2] ?? id[3]).trim() : '';
    const heading = /^h[1-6]$/.test(tag), open = m.index + m[0].length;
    tags.push({ tag, at: m.index, open, close: heading ? closeAfter(tag, open) : -1, heading, idName, words: '' });
  }
  // Headings of one level opened before the same close share its text: each one's words are its own text up to the
  // next one's open tag, then that one's words. Read from the last, each stretch is read once. An open tag is a whole
  // tag when the text is read from an earlier open (a < left open before it runs to its >, which ends that tag), so this
  // gives the words of the whole stretch; a < left open in a heading's own text drops the rest of it, as that tag would.
  const next = new Map();
  for (let i = tags.length - 1; i >= 0; i--) {
    const h = tags[i];
    if (!h.heading || h.close < 0) continue;
    const n = next.get(h.tag);
    if (n && n.close === h.close) {
      const own = t.slice(h.open, n.at), lt = own.indexOf('<', upToLastGt(own));
      h.words = [words(lt < 0 ? own : own.slice(0, lt)), n.words].filter(Boolean).join(' ');
    } else h.words = words(t.slice(h.open, h.close));
    next.set(h.tag, h);
  }
  for (const h of tags) {
    const name = h.words || (h.idName ? `#${h.idName}` : '');
    if (name) out.push({ name, line: lineAt(h.at), depth: 0 });
  }
  return out;
}

export function outlineFor(mode, text) {
  return mode === 'css' ? cssOutline(text) : mode === 'javascript' ? jsOutline(text) : mode === 'html' ? htmlOutline(text) : [];
}
// The items whose name holds every typed word, any case; an empty box keeps all.
export function filterOutline(items, q) {
  const want = String(q).toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((it) => want.every((w) => it.name.toLowerCase().includes(w)));
}
