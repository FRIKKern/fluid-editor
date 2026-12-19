// Code Injection's checks (ours): what in a box would break the published page, each with its line. An open tag never
// closed, a closing tag that closes nothing, a script or style without its end, an attribute's quote never closed, and in
// Site Header a tag that does not belong in the head. Void tags and comments are fine; script and style text is not read.
// The list warns; Save still saves what is typed.
import { fullOf } from './code-fold.js';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
// Tags whose end the browser writes itself.
const OPTIONAL_END = new Set(['p', 'li', 'dt', 'dd', 'option', 'optgroup', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot', 'colgroup', 'rt', 'rp', 'html', 'head', 'body']);
const HEAD_OK = new Set(['meta', 'link', 'script', 'style', 'title', 'base', 'noscript', 'template']);
const RAW = new Set(['script', 'style']);
// A raw tag's end, found from lastIndex on, so many scripts do not copy the rest of the text once each.
const RAW_END = { script: /<\/script\s*>/gi, style: /<\/style\s*>/gi };

// [{ line, words }] by line; where is 'head' for the two head boxes.
export function htmlProblems(text, where = 'footer') {
  const s = String(text || ''), out = [], open = [];
  // The line of i, counted on from the last place asked (the tags come in order), so the text is read once, not a tag each.
  let at = 0, n = 1;
  const lineAt = (i) => {
    if (i < at) { at = 0; n = 1; }
    for (; at < i; at++) if (s.charCodeAt(at) === 10) n++;
    return n;
  };
  // Each open name's places in open, the last on top, so a closing tag finds its opener without reading every open tag.
  const places = new Map();
  let i = 0;
  while (i < s.length) {
    const lt = s.indexOf('<', i);
    if (lt < 0) break;
    if (s.startsWith('<!--', lt)) { const e = s.indexOf('-->', lt + 4); i = e < 0 ? s.length : e + 3; continue; }
    if (/^<[!?]/.test(s.slice(lt, lt + 2))) { const e = s.indexOf('>', lt); i = e < 0 ? s.length : e + 1; continue; }
    const m = /^<(\/?)([a-z][\w-]*)/i.exec(s.slice(lt, lt + 64));
    if (!m) { i = lt + 1; continue; }
    const closing = !!m[1], name = m[2].toLowerCase(), line = lineAt(lt);
    // The tag's end, past any quoted value.
    let j = lt + m[0].length, quote = '', quoteAt = -1;
    for (; j < s.length; j++) {
      const ch = s[j];
      if (quote) { if (ch === quote) quote = ''; continue; }
      if ((ch === '"' || ch === "'") && /=\s*$/.test(s.slice(Math.max(lt, j - 8), j))) { quote = ch; quoteAt = j; continue; }
      if (ch === '>') break;
    }
    if (quote) { out.push({ line: lineAt(quoteAt), words: 'a quote in an attribute is never closed' }); break; }
    const selfClosed = s[j - 1] === '/';
    i = j + 1;
    if (closing) {
      const mine = places.get(name), k = mine?.length ? mine[mine.length - 1] : -1;
      if (k < 0) { if (!VOID.has(name)) out.push({ line, words: `</${name}> closes nothing` }); continue; }
      const shut = open.splice(k);
      for (const o of shut) places.get(o.name).pop();
      for (const o of shut.slice(1)) if (!OPTIONAL_END.has(o.name)) out.push({ line: o.line, words: `<${o.name}> is never closed` });
      continue;
    }
    if (where === 'head' && !HEAD_OK.has(name) && !VOID.has(name)) out.push({ line, words: `<${name}> does not belong in the head` });
    if (VOID.has(name) || selfClosed) continue;
    if (RAW.has(name)) {
      const end = RAW_END[name];
      end.lastIndex = i;
      const e = end.exec(s);
      if (!e) { out.push({ line, words: `<${name}> has no </${name}>` }); break; }
      i = e.index;
      i = s.indexOf('>', i) + 1;
      continue;
    }
    if (!places.has(name)) places.set(name, []);
    places.get(name).push(open.length);
    open.push({ name, line });
  }
  for (const o of open) if (!OPTIONAL_END.has(o.name)) out.push({ line: o.line, words: `<${o.name}> is never closed` });
  return out.sort((a, b) => a.line - b.line);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
// The list under a box: one button a problem, a press puts the caret on its line.
export const problemsHtml = (list) => (list.length ? `<ul class="ci-problems">${list.map((p) => `<li><button type="button" class="ci-problem" data-ci-line="${p.line}">Line ${p.line}: ${esc(p.words)}</button></li>`).join('')}</ul>` : '');

// The dialog's boxes, checked now and as they are typed. Gives the number of problems in all three.
export function lintBoxes(host, boxes) {
  const whereOf = (f) => (f.dataset.ci === 'siteFooter' ? 'footer' : 'head');
  const listOf = (f) => {
    let el = f.closest('.ps-label').querySelector(':scope > .ci-list');
    if (!el) { el = document.createElement('div'); el.className = 'ci-list'; el.setAttribute('aria-live', 'polite'); f.closest('.ps-label').append(el); }
    return el;
  };
  const count = new Map();
  const check = (f) => { const list = htmlProblems(fullOf(f), whereOf(f)); count.set(f, list.length); listOf(f).innerHTML = problemsHtml(list); };
  for (const f of boxes) check(f);
  host.addEventListener('input', (e) => { if (boxes.includes(e.target)) check(e.target); });
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ci-line]');
    if (!b) return;
    const f = b.closest('.ps-label').querySelector('[data-ci]'), n = +b.dataset.ciLine;
    const at = f.value.split('\n').slice(0, n - 1).reduce((a, l) => a + l.length + 1, 0);
    f.focus(); f.setSelectionRange(at, at);
  });
  return () => [...count.values()].reduce((a, b) => a + b, 0);
}
