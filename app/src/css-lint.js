// Custom CSS advice (ours): a small reader that points out a missing brace, colon or semicolon, an unclosed comment
// or string, each with its line. Braces inside strings, comments and url() are not counted; @media and other at-rules
// nest as CSS does. The box saves whatever is typed; this list is advice only.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function cssProblems(text) {
  const s = String(text || ''), out = [], open = [];
  let line = 1, seg = '', segLine = 0;
  const add = (at, what) => out.push({ line: at, text: what });
  const keep = (ch) => { if (!seg.trim() && /\S/.test(ch)) segLine = line; seg += ch; };
  // A run inside a block ending at ; or } is a declaration: it needs a colon, and a second name: on a later line
  // means the one before it was not ended.
  const declaration = () => {
    const d = seg.trim();
    if (open.length && d && d[0] !== '@') {
      if (!d.includes(':')) add(segLine, `${d.replace(/\s+/g, ' ').slice(0, 40)} needs a colon`);
      else {
        const rows = seg.split('\n');
        let seen = false, at = line - rows.length + 1;
        for (const r of rows) {
          if (seen && /^\s*-?[a-z-][\w-]*\s*:/i.test(r)) { add(at, 'a declaration before this one needs a semicolon'); break; }
          if (r.includes(':')) seen = true;
          at++;
        }
      }
    }
    seg = '';
  };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '/' && s[i + 1] === '*') {
      const end = s.indexOf('*/', i + 2);
      if (end < 0) { add(line, 'unclosed comment'); break; }
      const rows = (s.slice(i, end).match(/\n/g) || []).length;
      keep(` ${'\n'.repeat(rows)}`); line += rows; // the comment's lines still count
      i = end + 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      let e = i + 1, rows = 0;
      while (e < s.length && s[e] !== ch && s[e] !== '\n') { if (s[e] === '\\') { if (s[e + 1] === '\n') rows++; e++; } e++; }
      if (s[e] !== ch) { add(line, 'unclosed string'); keep(s.slice(i, e)); line += rows; i = e - 1; continue; }
      keep(s.slice(i, e + 1)); line += rows; i = e;
      continue;
    }
    // An unquoted url(...) is read whole, so a brace or semicolon in it counts for nothing.
    if ((ch === 'u' || ch === 'U') && /^url\(\s*[^\s"']/i.test(s.slice(i, i + 64)) && !/[\w-]/.test(s[i - 1] || '')) {
      const end = s.indexOf(')', i);
      const stop = end < 0 ? s.length : end + 1;
      line += (s.slice(i, stop).match(/\n/g) || []).length;
      keep(s.slice(i, stop)); i = stop - 1;
      continue;
    }
    if (ch === '{') { open.push(line); seg = ''; continue; }
    if (ch === '}') {
      if (!open.length) { add(line, '} without an opening {'); seg = ''; continue; }
      declaration(); open.pop();
      continue;
    }
    if (ch === ';') { declaration(); continue; }
    keep(ch);
    if (ch === '\n') line++;
  }
  for (const at of open) add(at, '{ is never closed');
  return out.sort((a, b) => a.line - b.line);
}

// The list under the box: a press on a problem puts the caret on its line. A clean text says so; an empty box says nothing.
export function cssProblemsHtml(text) {
  if (!String(text || '').trim()) return '<div class="ss-css-lint" data-ss-css-lint></div>';
  const list = cssProblems(text);
  if (!list.length) return '<div class="ss-css-lint" data-ss-css-lint><p class="ss-css-ok">CSS looks fine</p></div>';
  return `<div class="ss-css-lint" data-ss-css-lint><ul class="ss-css-problems" aria-label="CSS problems">${list.map((p) => `<li><button type="button" class="ss-css-problem" data-ss-css-line="${p.line}">Line ${p.line}: ${esc(p.text)}</button></li>`).join('')}</ul></div>`;
}
