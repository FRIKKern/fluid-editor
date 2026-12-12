// Site Styles > Custom CSS's problem list (ours): a small reader that names a missing brace, colon or semicolon, an
// unclosed comment or string, each with its line. Advice only: the box still saves what is typed, as before.
// Braces in strings, comments and url() are not counted; @media and the other group rules nest as CSS does.
// In a browser it also names a rule the browser drops (scout 9): a property it doesn't know ("colr") and a value the
// property doesn't take ("color: notacolor"), asked of CSS.supports. Custom properties (--x), vendor names (-webkit-…),
// values with var(), env() or attr(), and the descriptors of @font-face, @page and the like are not asked.
import { fullOf, unfoldAll } from './code-fold.js';
import { bindCssComplete } from './css-complete.js';

// Rules whose block holds what its parent holds (rules at the top, declarations inside a style rule).
const GROUP = /^@(?:-[a-z]+-)?(?:media|supports|container|layer|document|scope|starting-style|keyframes)\b/i;
// A new declaration's start on its own line: a name and a colon.
const NEXT = /\n[ \t]*(-{0,2}[a-z_][\w-]*)[ \t]*:/gi;

const askable = (name, value) => /^[a-z][a-z-]*$/i.test(name) && !/\b(?:var|env|attr)\(/i.test(value);
const supportsOf = () => (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' ? (p, v) => CSS.supports(p, v) : null);

// supports(property, value): CSS.supports in a browser; none in Node, where only the shape is read.
export function cssProblems(text = '', supports = supportsOf()) {
  const n = text.length, out = [], starts = [0];
  for (let i = 0; i < n; i++) if (text[i] === '\n') starts.push(i + 1);
  const lineAt = (i) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= i) lo = m; else hi = m - 1; } return lo + 1; };
  const add = (i, what) => out.push({ line: lineAt(i), text: what });
  // First pass: the text with strings, url() and escapes as x and comments as spaces (line breaks kept), so the second
  // pass sees only braces, colons and semicolons that count.
  const m = text.split('');
  const blank = (a, b, ch) => { for (let k = a; k < b; k++) if (m[k] !== '\n') m[k] = ch; };
  for (let i = 0; i < n;) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      const e = text.indexOf('*/', i + 2), end = e < 0 ? n : e + 2;
      if (e < 0) add(i, 'unclosed comment');
      blank(i, end, ' '); i = end;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      if (j >= n || text[j] === '\n') { add(i, 'unclosed string'); j = Math.min(j, n); blank(i + 1, j, 'x'); i = j; } else { blank(i + 1, j, 'x'); i = j + 1; }
    } else if (c === '\\') { blank(i, Math.min(i + 2, n), 'x'); i += 2; }
    else if ((c === 'u' || c === 'U') && /^url\(\s*[^\s"']/i.test(text.slice(i, i + 64)) && !/[\w-]/.test(text[i - 1] || '')) {
      const at = text.indexOf('(', i) + 1, e = text.indexOf(')', at), end = e < 0 ? n : e;
      blank(at, end, 'x'); i = end;
    } else i++;
  }
  const s = m.join('');
  // A declaration: each new name-and-colon line after the first is one more declaration that lacks its semicolon.
  const short = (a, b) => { let t = ''; for (let k = a; k < b; k++) t += s[k] === 'x' ? text[k] : s[k]; t = t.replace(/\s+/g, ' ').trim(); return t.length > 40 ? `${t.slice(0, 39)}…` : t; };
  const whole = (a, b) => { let t = ''; for (let k = a; k < b; k++) t += s[k] === 'x' ? text[k] : s[k]; return t; };
  const said = (t) => (t.length > 40 ? `${t.slice(0, 39)}…` : t);
  const dropped = (at, piece) => {
    const c = piece.indexOf(':'), name = piece.slice(0, c).trim(), value = piece.slice(c + 1).replace(/!\s*important\s*$/i, '').replace(/\s+/g, ' ').trim();
    if (!value) { add(at, `${said(name)} needs a value`); return; }
    if (!supports || !askable(name, value)) return;
    if (!supports(name, 'inherit')) add(at, `${said(name)} is not a CSS property`);
    else if (!supports(name, value)) add(at, `${said(value)} is not a value ${name} takes`);
  };
  const checkDecl = (from, to, props = true) => {
    const raw = s.slice(from, to), lead = raw.search(/\S/);
    if (lead < 0 || raw[lead] === '@') return;
    const cuts = [from + lead];
    for (const x of raw.matchAll(NEXT)) { const at = from + x.index + x[0].indexOf(x[1]); if (at > from + lead) cuts.push(at); }
    cuts.push(to);
    for (let k = 0; k < cuts.length - 1; k++) {
      const piece = s.slice(cuts[k], cuts[k + 1]);
      if (!piece.includes(':')) add(cuts[k], `${short(cuts[k], cuts[k + 1])} needs a colon`);
      else if (k > 0 && s.slice(cuts[k - 1], cuts[k]).includes(':')) add(cuts[k], 'a declaration before this one needs a semicolon');
      else if (props && cuts.length === 2) dropped(cuts[k], whole(cuts[k], cuts[k + 1]));
    }
  };
  // Second pass: braces open and close blocks; a block holds declarations unless it is the top or a group rule there.
  const stack = [];
  const holds = () => stack.at(-1)?.decl ?? false;
  // props: the block holds properties, not the descriptors of @font-face, @page, @property and the like.
  const props = () => stack.at(-1)?.props ?? true;
  let start = 0;
  for (let i = 0; i < n; i++) {
    const c = s[i];
    if (c === '{') { const head = s.slice(start, i).trim(), group = GROUP.test(head); stack.push({ at: i, decl: group ? holds() : true, props: props() && (group || head[0] !== '@') }); start = i + 1; }
    else if (c === '}') { if (!stack.length) add(i, '} without an opening {'); else { if (holds()) checkDecl(start, i, props()); stack.pop(); } start = i + 1; }
    else if (c === ';') { if (holds()) checkDecl(start, i, props()); start = i + 1; }
  }
  if (holds()) checkDecl(start, n, props());
  for (const b of stack) add(b.at, '{ is never closed');
  return out.sort((a, b) => a.line - b.line);
}

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const BTN = 'display:block;padding:0;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer';
// What shows under the box: nothing while it is empty, the problems as buttons (at most 20), or that it looks fine.
export function cssLintHtml(text) {
  if (!text?.trim()) return '';
  const list = cssProblems(text);
  if (!list.length) return '<span style="color:#6b6b6b">CSS looks fine.</span>';
  const more = list.length > 20 ? `<li>${list.length - 20} more</li>` : '';
  return `<ul style="margin:0;padding:0;list-style:none">${list.slice(0, 20).map((p) => `<li><button type="button" data-ss-css-line="${p.line}" style="${BTN}">Line ${p.line}: ${esc(p.text)}</button></li>`).join('')}${more}</ul>`;
}

// The panel's wiring: the list follows the box a short pause after typing; a press on a problem puts the caret on its line.
export function wireCssLint(panel) {
  bindCssComplete(panel); // property and value names offered as they are typed (css-complete.js)
  let timer = 0;
  panel.addEventListener('input', (e) => {
    if (!e.target.matches?.('[data-ss-css]')) return;
    clearTimeout(timer);
    timer = setTimeout(() => { const el = panel.querySelector('.ss-css-lint'); if (el) el.innerHTML = cssLintHtml(fullOf(e.target)); }, 400);
  });
  // The box keeps the focus through a mouse press, so its let-go does not draw the panel again under the click.
  panel.addEventListener('mousedown', (e) => { if (e.target.closest?.('[data-ss-css-line]')) e.preventDefault(); });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-ss-css-line]'), box = b && panel.querySelector('[data-ss-css]');
    if (!box) return;
    unfoldAll(box);
    const lines = fullOf(box).split('\n'), line = Math.min(+b.dataset.ssCssLine, lines.length);
    const at = lines.slice(0, line - 1).reduce((sum, l) => sum + l.length + 1, 0);
    box.focus(); box.setSelectionRange(at, at);
  });
}
