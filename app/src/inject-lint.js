// Code Injection's checks (ours): what in a box would break the published page, each with its line. A tag never closed,
// a closing tag that closes nothing, a script or style without its end, a quote in an attribute never closed and, in a
// head box, a tag that does not belong in the head. Void tags (fine anywhere), comments and tags whose end may be left out are fine; the
// text inside script and style is not read. It imports nothing, so the checks load in node too.
const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const OPTIONAL_END = new Set('p li dt dd tr td th thead tbody tfoot colgroup option optgroup rt rp html head body'.split(' '));
const RAW = new Set(['script', 'style', 'title', 'textarea']);
const IN_HEAD = new Set('meta link script style title base noscript template'.split(' '));

// [{ line, words }], first line first. where: 'head' for Site Header and This Page Header, 'footer' for Site Footer.
export function htmlProblems(text, where = 'footer') {
  const src = String(text ?? ''), out = [], stack = [];
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
  const lineAt = (x) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= x) lo = m; else hi = m - 1; } return lo + 1; };
  const add = (at, words) => out.push({ line: lineAt(at), words });
  let i = 0;
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt < 0) break;
    if (src.startsWith('<!--', lt)) { const e = src.indexOf('-->', lt + 4); if (e < 0) { add(lt, 'a comment <!-- is never closed'); break; } i = e + 3; continue; }
    if (src[lt + 1] === '!' || src[lt + 1] === '?') { const e = src.indexOf('>', lt); i = e < 0 ? src.length : e + 1; continue; }
    const close = src[lt + 1] === '/', m = /^[a-zA-Z][a-zA-Z0-9-]*/.exec(src.slice(lt + (close ? 2 : 1), lt + 80));
    if (!m) { i = lt + 1; continue; } // a bare < is text
    const name = m[0].toLowerCase();
    // The tag's end: the first > outside a quoted attribute value.
    let j = lt + (close ? 2 : 1) + m[0].length, end = -1, broken = false;
    while (j < src.length) {
      const ch = src[j];
      if (ch === '>') { end = j; break; }
      if ((ch === '"' || ch === "'") && /=\s*$/.test(src.slice(Math.max(lt, j - 8), j))) {
        const q = src.indexOf(ch, j + 1), inside = q < 0 ? src.slice(j + 1) : src.slice(j + 1, q);
        if (q < 0 || /\n[^\n]*<\/?[a-zA-Z]/.test(inside)) { broken = true; break; }
        j = q + 1; continue;
      }
      j++;
    }
    if (broken) {
      add(lt, 'a quote in an attribute is never closed');
      const e = src.indexOf('>', j + 1); i = e < 0 ? src.length : e + 1; continue;
    }
    if (end < 0) { add(lt, `<${close ? '/' : ''}${name} is never ended with >`); break; }
    i = end + 1;
    if (close) {
      const at = stack.map((s) => s.name).lastIndexOf(name);
      if (at < 0) { add(lt, `</${name}> closes nothing`); continue; }
      for (const s of stack.splice(at).slice(1)) if (!OPTIONAL_END.has(s.name)) add(s.at, `<${s.name}> is never closed`);
      continue;
    }
    if (where === 'head' && !IN_HEAD.has(name) && !VOID.has(name)) add(lt, `<${name}> does not belong in the head`);
    if (VOID.has(name) || src[end - 1] === '/') continue;
    if (RAW.has(name)) {
      const e = src.toLowerCase().indexOf(`</${name}`, i);
      if (e < 0) { add(lt, `<${name}> has no </${name}>`); break; }
      const g = src.indexOf('>', e); i = g < 0 ? src.length : g + 1;
      continue;
    }
    stack.push({ name, at: lt });
  }
  for (const s of stack) if (!OPTIONAL_END.has(s.name)) add(s.at, `<${s.name}> is never closed`);
  return out.sort((a, b) => a.line - b.line);
}

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const BTN = 'display:block;padding:0;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer';
// What shows under a box: nothing when it holds no problem, else the problems as buttons (at most 20), each naming its line.
export function problemsHtml(list) {
  if (!list?.length) return '';
  const more = list.length > 20 ? `<li>${list.length - 20} more</li>` : '';
  return `<ul style="margin:0;padding:0;list-style:none">${list.slice(0, 20).map((p) => `<li><button type="button" data-ci-line="${p.line}" style="${BTN}">Line ${p.line}: ${esc(p.words)}</button></li>`).join('')}${more}</ul>`;
}
