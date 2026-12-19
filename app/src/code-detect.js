// Ours, not read on the oracle: the Mode a pasted piece of code is written in, or null when it is unclear.
// A paste that fills a new Code block (still its starter text, or empty) takes this Mode (editor.js).
// Every step reads the paste in linear time: comments are cut by an indexOf walk, the white space around a function's
// name is read once (a lookahead and its backreference hold each run, so nothing is tried again), and a list mark is only
// looked for at the first character after a run of white space that holds a line break.
export const CODE_STARTER = '<p>Hello, World!</p>';

const TAG = /<\/?[a-z][\w-]*(\s[^<>]*)?\/?>|<!doctype\s/i;
const JS = /(^|[\s;{}(])(function(?=(\s*))\3\*?(?=(\s*))\4(?=([\w$]*))\5(?=(\s*))\6\(|(const|let|var)\s+[\w$[{]|import\s+[\w${*'"]|export\s+|return\b|class\s+[\w$]+|(if|for|while|switch)\s*\()|=>|\b(console|document|window)\.\w/m;
const CSS = /(^|\})\s*[^{}\s][^{}]*\{\s*-?[a-z][\w-]*\s*:\s*[^;{}]+/i;
const MD_HEAD = /^#{1,6}\s+\S/m;
const SPACES = /\s*/y, WORD = /\S*/y, DIGITS = /\d*/y, LINE_BREAK = /[\n\r\u2028\u2029]/;

const runEnd = (re, text, at) => { re.lastIndex = at; re.exec(text); return re.lastIndex; };

// What .replace(/\/\*[\s\S]*?\*\//g, '') gives: each /* to the first */ after it. A /* with no */ after it means none
// after it has one either, so the walk stops there.
function cutComments(text) {
  let out = '', at = 0;
  for (let open; (open = text.indexOf('/*', at)) >= 0;) {
    const close = text.indexOf('*/', open + 2);
    if (close < 0) break;
    out += text.slice(at, open);
    at = close + 2;
  }
  return at ? out + text.slice(at) : text;
}

// What /^\s*([-*+]|\d+\.)\s+\S/m.test(text) gives. From any line start, \s* can only end at the first non-space after
// it, so each run of white space is read once, and the mark is tried where the run holds a line break or starts the text.
function hasListMark(text) {
  for (let at = 0, lineStart = true; at < text.length;) {
    const mark = runEnd(SPACES, text, at);
    if (mark === text.length) return false;
    if (!lineStart && LINE_BREAK.test(text.slice(at, mark))) lineStart = true;
    if (lineStart) {
      let end = -1;
      if ('-*+'.includes(text[mark])) end = mark + 1;
      else {
        const digits = runEnd(DIGITS, text, mark);
        if (digits > mark && text[digits] === '.') end = digits + 1;
      }
      if (end > 0) {
        const space = runEnd(SPACES, text, end);
        if (space > end && space < text.length) return true;
      }
    }
    at = runEnd(WORD, text, mark);
    lineStart = false;
  }
  return false;
}

export function detectMode(text) {
  const t = cutComments(String(text ?? '')).trim();
  if (!t) return null;
  const js = JS.test(t);
  if (TAG.test(t)) return t.startsWith('<') || !js ? 'html' : null;
  if (MD_HEAD.test(t)) return 'markdown';
  if (js) return 'javascript';
  if (CSS.test(t)) return 'css';
  if (hasListMark(t)) return 'markdown';
  return null;
}
