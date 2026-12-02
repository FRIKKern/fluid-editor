// The Code Editor view's Outline for a Code block (ours, not read on the oracle), read from its Mode: CSS lists each
// rule's selector and each @media block with its rules under it; JavaScript its functions, classes, methods and const
// arrow functions; HTML the elements with an id and the headings, by their words. Each item is { name, line (1-based),
// depth }. md-outline.js draws them and puts the caret on a pressed one's line; Cmd+Shift+O filters them in a box.

const lineAt = (text, at) => text.slice(0, at).split('\n').length;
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
  const t = blank(String(text), '"\'', false), out = [], open = [];
  let from = -1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '{') {
      const name = from < 0 ? '' : t.slice(from, i).trim().replace(/\s+/g, ' ');
      const inFrames = open.some((o) => /^@(?:-\w+-)?keyframes\b/i.test(o));
      if (name && !inFrames) out.push({ name, line: lineAt(t, from), depth: open.length });
      open.push(name);
      from = -1;
    } else if (c === '}' || c === ';') { if (c === '}') open.pop(); from = -1; }
    else if (from < 0 && !/\s/.test(c)) from = i;
  }
  return out;
}

const ID = '[A-Za-z_$][\\w$]*';
const JS_LINE = [
  new RegExp(`^\\s*(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?function\\s*\\*?\\s*(${ID})`),
  new RegExp(`^\\s*(?:export\\s+)?(?:default\\s+)?class\\s+(${ID})`),
  new RegExp(`^\\s*(?:export\\s+)?(?:const|let|var)\\s+(${ID})\\s*=\\s*(?:async\\s+)?(?:function\\b|(?:\\([^)]*\\)|${ID})\\s*=>)`),
];
const METHOD = new RegExp(`^\\s*(?:static\\s+)?(?:async\\s+)?(?:[gs]et\\s+)?\\*?\\s*(#?${ID})\\s*\\([^)]*\\)\\s*\\{`);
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

const words = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
// HTML: each heading by its words (an empty one by its id), and each other element with an id as #id, in order.
export function htmlOutline(text) {
  const t = String(text).replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')), out = [];
  for (const m of t.matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase(), id = /\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[2]), idName = id ? (id[1] ?? id[2] ?? id[3]).trim() : '';
    let name = idName ? `#${idName}` : '';
    if (/^h[1-6]$/.test(tag)) {
      const close = t.slice(m.index + m[0].length).search(new RegExp(`</${tag}\\s*>`, 'i'));
      name = (close < 0 ? '' : words(t.slice(m.index + m[0].length, m.index + m[0].length + close))) || name;
    }
    if (name) out.push({ name, line: lineAt(t, m.index), depth: 0 });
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
