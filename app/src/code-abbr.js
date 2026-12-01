import { foldsOf, fullOf, realOf, showRange } from './code-fold.js';
import { formatCode, VOID } from './code-format.js';

// Cmd+Alt+E (Ctrl+Alt+E off a Mac) in an HTML Code block's editor or an Embed block's Embed data (ours, not read on the
// oracle): the abbreviation just before the caret becomes its tags, laid out as Shift+Alt+F lays out HTML. '>' nests,
// '+' adds a sibling, '*n' repeats (1 to 50), '.' and '#' set class and id, '{words}' sets the text; a class or id with no
// tag is a div (li in a list, tr in a table, td in a row, option in a select). The caret goes to the first empty
// attribute or tag. A text that is not an abbreviation is left alone with a note. Other modes ignore the key.
const ELEMENT = /^([A-Za-z][\w-]*)?((?:[.#][\w-]+)*)(?:\{([^{}]*)\})?(?:\*(\d+))?/;
const CHILD = { ul: 'li', ol: 'li', table: 'tr', tbody: 'tr', thead: 'tr', tr: 'td', select: 'option' };
const ATTRS = { a: [['href', '']], img: [['src', ''], ['alt', '']], input: [['type', 'text']], link: [['rel', 'stylesheet'], ['href', '']], label: [['for', '']], form: [['action', '']] };
const MARK = '\u0000'; // where the caret may go, taken out before the text is written

function parse(s) {
  const root = { tag: '', kids: [] };
  let parent = root, i = 0;
  for (;;) {
    const m = ELEMENT.exec(s.slice(i));
    if (!m[1] && !m[2]) return null;
    const n = m[4] ? +m[4] : 1;
    if (n < 1 || n > 50) return null;
    const node = { tag: m[1] || CHILD[parent.tag.toLowerCase()] || 'div', cls: [], id: '', text: m[3] || '', n, kids: [] };
    for (const [, k, name] of m[2].matchAll(/([.#])([\w-]+)/g)) if (k === '.') node.cls.push(name); else node.id = name;
    parent.kids.push(node);
    i += m[0].length;
    if (i === s.length) return root.kids;
    const op = s[i++];
    if (op === '>') parent = node;
    else if (op !== '+') return null;
    if (i === s.length) return null;
  }
}

const html = (nodes) => nodes.map((n) => {
  const attrs = [...(n.id ? [['id', n.id]] : []), ...(n.cls.length ? [['class', n.cls.join(' ')]] : []), ...(ATTRS[n.tag.toLowerCase()] || [])];
  const open = `<${n.tag}${attrs.map(([k, v]) => ` ${k}="${v || MARK}"`).join('')}>`;
  const one = VOID.has(n.tag.toLowerCase()) ? open : `${open}${n.text + html(n.kids) || MARK}</${n.tag}>`;
  return one.repeat(n.n);
}).join('');

// The tags with the caret marks in, each line after the first at lead; null when s is not an abbreviation.
function marked(s, lead = '') {
  const nodes = s ? parse(s) : null;
  return nodes && formatCode(html(nodes), 'html').replace(/\n/g, `\n${lead}`);
}

export function expandAbbr(text) {
  const out = marked(text);
  return out == null ? null : out.split(MARK).join('');
}

// The abbreviation ending at the caret: back over its letters (and spaces inside {}), after the last tag it touches.
// null when the caret ends a tag or follows nothing.
export function abbrAt(v, caret) {
  let i = caret, brace = false;
  while (i > 0) {
    const c = v[i - 1];
    if (brace) { if (c === '\n') return null; if (c === '{') brace = false; i--; continue; }
    if (c === '}') brace = true;
    else if (!/[\w.#>+*{-]/.test(c)) break;
    i--;
  }
  if (brace) return null;
  if (i > 0 && !/\s/.test(v[i - 1])) {
    const g = v.indexOf('>', i);
    if (g < 0 || g >= caret) return null;
    i = g + 1;
  }
  return i < caret ? { from: i, to: caret, text: v.slice(i, caret) } : null;
}

// The edit for the key, or a note when there is nothing to expand.
export function abbrEdit(v, caret) {
  const a = abbrAt(v, caret);
  const lineFrom = a ? v.lastIndexOf('\n', a.from - 1) + 1 : 0;
  const out = a && marked(a.text, /^[ \t]*/.exec(v.slice(lineFrom))[0]);
  if (out == null) return { note: a ? `“${a.text}” is not an abbreviation` : 'No abbreviation before the caret' };
  const at = a.from + out.indexOf(MARK), tags = out.split(MARK).join('');
  const c = at < a.from ? a.from + tags.length : at;
  return { from: a.from, to: a.to, value: v.slice(0, a.from) + tags + v.slice(a.to), start: c, end: c };
}

function say(f, text) {
  const box = f.closest('.bp-code');
  if (!box) return;
  let n = box.nextElementSibling;
  if (!n?.matches('.bp-abbr-note')) {
    n = document.createElement('p');
    n.className = 'bp-note bp-abbr-note';
    n.setAttribute('role', 'status');
    box.after(n);
  }
  n.textContent = text;
  clearTimeout(n.timer);
  n.timer = setTimeout(() => n.remove(), 4000);
}

// From code-keys.js's keydown: true when the key was ours.
export function abbrKey(e, f, write) {
  if (e.code !== 'KeyE' || !e.altKey || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.isComposing) return false;
  if (f.closest('.bp-code')?.dataset.lang !== 'html' || f.dataset.content === 'markdown') return false;
  e.preventDefault(); e.stopPropagation();
  const v = fullOf(f), s = realOf(f, f.selectionStart);
  if (s !== realOf(f, f.selectionEnd)) return true;
  const r = abbrEdit(v, s);
  if (r.note) { say(f, r.note); return true; }
  if (foldsOf(f)) showRange(f, r.from, r.to);
  write(f, r);
  return true;
}
