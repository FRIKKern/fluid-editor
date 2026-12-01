// Code Injection's checks (ours): what in a box would break the published page, each with its line. They warn and never
// block; nothing here is stored. where: 'head' (Site Header, This Page Header) or 'footer' (Site Footer).
import { fullOf, showRange } from './code-fold.js';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'keygen', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
// Tags a browser ends by itself when the next one starts or its parent ends.
const OPTIONAL_END = new Set(['p', 'li', 'dt', 'dd', 'option', 'optgroup', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot', 'colgroup', 'rp', 'rt', 'html', 'head', 'body']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const IN_HEAD = new Set(['meta', 'link', 'script', 'style', 'title', 'base', 'noscript', 'template']);

export function htmlProblems(text, where = 'footer') {
  const s = String(text ?? ''), out = [], stack = [];
  const lineAt = (i) => { let n = 1; for (let k = s.indexOf('\n'); k >= 0 && k < i; k = s.indexOf('\n', k + 1)) n++; return n; };
  const unclosed = (t) => { if (!OPTIONAL_END.has(t.name)) out.push({ line: t.line, words: `<${t.name}> is never closed` }); };
  let i = 0;
  while ((i = s.indexOf('<', i)) >= 0) {
    if (s.startsWith('<!--', i)) { const e = s.indexOf('-->', i + 4); if (e < 0) break; i = e + 3; continue; }
    if (s[i + 1] === '!' || s[i + 1] === '?') { const e = s.indexOf('>', i); if (e < 0) break; i = e + 1; continue; }
    const m = /^<(\/?)([a-zA-Z][\w:-]*)/.exec(s.slice(i, i + 64));
    if (!m) { i++; continue; }
    const name = m[2].toLowerCase(), line = lineAt(i);
    // The tag's end: the first > outside a quoted attribute value.
    let j = i + m[0].length, quote = '';
    for (; j < s.length; j++) {
      const ch = s[j];
      if (quote) { if (ch === quote) quote = ''; } else if (ch === '"' || ch === "'") { if (/=\s*$/.test(s.slice(Math.max(i, j - 8), j))) quote = ch; } else if (ch === '>') break;
    }
    if (quote) { out.push({ line, words: 'a quote in an attribute is never closed' }); break; }
    if (j >= s.length) { if (!m[1]) unclosed({ name, line }); break; }
    const selfClosed = s[j - 1] === '/';
    i = j + 1;
    if (m[1]) {
      const at = stack.findLastIndex((t) => t.name === name);
      if (at < 0) { out.push({ line, words: `</${name}> closes nothing` }); continue; }
      stack.splice(at).slice(1).forEach(unclosed);
      continue;
    }
    if (where === 'head' && !IN_HEAD.has(name) && !VOID.has(name) && !stack.some((t) => t.name === 'template')) out.push({ line, words: `<${name}> does not belong in the head` });
    if (VOID.has(name) || selfClosed) continue;
    if (RAW.has(name)) {
      const e = s.toLowerCase().indexOf(`</${name}`, i);
      if (e < 0) { out.push({ line, words: `<${name}> has no </${name}>` }); break; }
      i = e + 2 + name.length;
      const g = s.indexOf('>', i);
      i = g < 0 ? s.length : g + 1;
      continue;
    }
    stack.push({ name, line });
  }
  stack.forEach(unclosed);
  return out.sort((a, b) => a.line - b.line);
}

const esc = (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
export const problemsHtml = (list) => (list.length ? `<ul class="ci-problems">${list.map((p) => `<li><button type="button" class="ci-problem" data-line="${p.line}">Line ${p.line}: ${esc(p.words)}</button></li>`).join('')}</ul>` : '');

// The dialog's boxes: each lists its problems under it as typed; a press on one puts the caret at that line's start.
// Returns the number of problems now.
export function bindInjectLint(host, boxes, whereOf) {
  const lists = new Map(boxes.map((f) => [f, host.querySelector(`[data-ci-problems="${f.dataset.ci}"]`)]));
  const counts = new Map();
  const check = (f) => { const list = htmlProblems(fullOf(f), whereOf(f.dataset.ci)); counts.set(f, list.length); const el = lists.get(f); if (el) el.innerHTML = problemsHtml(list); };
  boxes.forEach(check);
  host.addEventListener('input', (e) => { if (lists.has(e.target)) check(e.target); });
  host.addEventListener('click', (e) => {
    const b = e.target.closest('.ci-problem');
    if (!b) return;
    const f = boxes.find((x) => lists.get(x)?.contains(b));
    if (!f) return;
    const full = fullOf(f), n = Number(b.dataset.line);
    let at = 0;
    for (let k = 1; k < n && at >= 0; k++) at = full.indexOf('\n', at) + 1 || -1;
    at = at < 0 ? full.length : at;
    f.focus();
    showRange(f, at, at);
  });
  return () => [...counts.values()].reduce((a, b) => a + b, 0);
}
