// Site Styles > Custom CSS (ours): the problems a short pause after typing finds in the box, listed under it with their
// line numbers: a { never closed, a } without its {, a declaration with no colon or missing the semicolon before the
// next one, an unclosed comment or string. Advice only: the box still saves what is typed. Braces inside strings,
// comments and url() are not counted; @media and other at-rules nest as CSS does. A press on a problem puts the caret
// on its line.
import { fullOf, showRange } from './code-fold.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Strings, comments and unquoted url() contents blanked to spaces (new lines kept), so only real braces, colons and
// semicolons are left; an unclosed comment or string is a problem on the line it starts.
function mask(text, problems) {
  let out = '', line = 1, i = 0;
  const n = text.length;
  const blank = (c) => (c === '\n' ? '\n' : ' ');
  while (i < n) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      const at = line, end = text.indexOf('*/', i + 2), stop = end < 0 ? n : end + 2;
      for (; i < stop; i++) { if (text[i] === '\n') line++; out += blank(text[i]); }
      if (end < 0) problems.push({ line: at, text: 'unclosed comment' });
      continue;
    }
    if (c === '"' || c === "'") {
      const at = line;
      out += c; i++;
      let closed = false;
      while (i < n) {
        const d = text[i];
        if (d === '\\' && i + 1 < n && text[i + 1] !== '\n') { out += '  '; i += 2; continue; }
        if (d === '\n') break; // CSS ends a string at a new line: it was never closed
        if (d === c) { out += c; i++; closed = true; break; }
        out += ' '; i++;
      }
      if (!closed) problems.push({ line: at, text: 'unclosed string' });
      continue;
    }
    if ((c === 'u' || c === 'U') && /^url\(/i.test(text.slice(i, i + 4)) && !/[-\w]/.test(text[i - 1] || '')) {
      out += text.slice(i, i + 4); i += 4;
      let j = i;
      while (j < n && /[ \t]/.test(text[j])) j++;
      if (text[j] !== '"' && text[j] !== "'") {
        const end = text.indexOf(')', i), stop = end < 0 ? n : end;
        for (; i < stop; i++) { if (text[i] === '\n') line++; out += blank(text[i]); }
      }
      continue;
    }
    if (c === '\n') line++;
    out += c; i++;
  }
  return out;
}

// The problems in a CSS text, by line: [{ line, text }]. An empty list means it reads as CSS.
export function cssProblems(text) {
  const problems = [];
  const src = mask(String(text || ''), problems);
  const lineAt = (i) => { let l = 1; for (let k = 0; k < i; k++) if (src[k] === '\n') l++; return l; };
  const stack = [];
  let seg = 0;
  // A declaration ended by ; or }: it needs a colon, and a second name: in it means a semicolon was left out.
  const declaration = (from, to) => {
    const s = src.slice(from, to), lead = s.search(/\S/);
    if (lead < 0 || s[lead] === '@') return;
    if (!s.includes(':')) {
      const words = s.trim().replace(/\s+/g, ' ');
      problems.push({ line: lineAt(from + lead), text: `${words.length > 40 ? `${words.slice(0, 40)}…` : words} needs a colon` });
      return;
    }
    const m = /^\s*-{0,2}[a-zA-Z][-\w]*\s*:[^]*?\s(-{0,2}[a-zA-Z][-\w]*)\s*:/.exec(s);
    if (m) problems.push({ line: lineAt(from + m.index + m[0].lastIndexOf(m[1])), text: 'a declaration before this one needs a semicolon' });
  };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '{') { stack.push(i); seg = i + 1; }
    else if (c === '}') {
      if (!stack.length) problems.push({ line: lineAt(i), text: '} without an opening {' });
      else { declaration(seg, i); stack.pop(); }
      seg = i + 1;
    } else if (c === ';') {
      if (stack.length) declaration(seg, i);
      seg = i + 1;
    }
  }
  for (const at of stack) problems.push({ line: lineAt(at), text: '{ is never closed' });
  return problems.sort((a, b) => a.line - b.line);
}

// The list under the box: each problem a button that takes the caret to its line; a clean text says so, an empty one shows nothing.
export function cssProblemsHtml(text) {
  if (!String(text || '').trim()) return '';
  const list = cssProblems(text);
  if (!list.length) return '<p class="ss-css-fine">CSS looks fine.</p>';
  return `<ul class="ss-css-problems">${list.map((p) => `<li><button type="button" data-css-line="${p.line}">Line ${p.line}: ${esc(p.text)}</button></li>`).join('')}</ul>`;
}

// The view's wiring: the list follows the box a short pause after typing; a press on a problem puts the caret on its line.
export function bindCssLint(root) {
  let timer = 0;
  root.addEventListener('input', (e) => {
    if (!e.target.matches?.('[data-ss-css]')) return;
    const box = e.target;
    clearTimeout(timer);
    timer = setTimeout(() => { const host = root.querySelector('.ss-css-lint'); if (host && box.isConnected) host.innerHTML = cssProblemsHtml(fullOf(box)); }, 400);
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-css-line]'), box = b && root.querySelector('[data-ss-css]');
    if (!box) return;
    const lines = fullOf(box).split('\n'), want = Math.min(Number(b.dataset.cssLine), lines.length);
    let at = 0;
    for (let k = 0; k < want - 1; k++) at += lines[k].length + 1;
    box.focus();
    showRange(box, at, at);
  });
}
