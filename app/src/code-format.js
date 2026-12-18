// Shift+Alt+F in a Code block's editor (code-keys.js; ours, not read on the oracle): the code laid out again for its Mode.
// HTML: one element per line, each nested one two spaces in; text and inline tags stay on their line; pre and textarea
// as written, script and style re-indented as JavaScript and CSS. CSS: one declaration per line, a blank line between
// rules. JavaScript: each line re-indented by its brackets, its words kept. Strings and comments are never changed.
// Markdown and Plain Text are left alone.
const STEP = '  ';

// JavaScript: a line's indent is the brackets open before it, less those it starts by closing. A line starting inside a
// block comment or a template string is left as written.
function layJs(text, lead) {
  const out = [];
  let depth = 0, inside = null, prev = '';
  for (const line of text.split('\n')) {
    const from = depth, startsInside = inside;
    let i = 0, closers = 0, leading = !inside;
    while (i < line.length) {
      const c = line[i];
      if (inside === '*/') { const e = line.indexOf('*/', i); if (e < 0) break; inside = null; i = e + 2; continue; }
      if (inside) { // a string or a template string, to its quote
        if (c === '\\') { i += 2; continue; }
        if (c === inside) { inside = null; prev = 'x'; }
        i++;
        continue;
      }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (line.startsWith('//', i)) break;
      if (line.startsWith('/*', i)) { inside = '*/'; i += 2; leading = false; continue; }
      if (c === '"' || c === "'" || c === '`') { inside = c; i++; leading = false; continue; }
      if (c === '/' && (!prev || /^[(,=:[!&|?{};+\-*%<>~^]$/.test(prev) || /^(return|typeof|case|in|of|void|delete)$/.test(prev))) {
        let e = i + 1, cls = false; // a regular expression, to its closing slash
        while (e < line.length && (cls || line[e] !== '/')) { if (line[e] === '\\') e++; else if (line[e] === '[') cls = true; else if (line[e] === ']') cls = false; e++; }
        i = e + 1; prev = 'x'; leading = false; continue;
      }
      if ('}])'.includes(c)) { if (leading) closers++; depth = Math.max(0, depth - 1); }
      else { leading = false; if ('{[('.includes(c)) depth++; }
      const w = /^[\w$]+/.exec(line.slice(i, i + 64));
      prev = w ? w[0] : c;
      i += w ? w[0].length : 1;
    }
    if (inside === '"' || inside === "'") inside = null; // a quote left open ends with its line
    if (startsInside) { out.push(line); continue; }
    const body = inside ? line.trimStart() : line.trim();
    out.push(body ? lead + STEP.repeat(Math.max(0, from - closers)) + body : '');
  }
  return out;
}

// CSS: a run up to { is a selector, up to ; or } a declaration, each on its own line; a comment after a declaration on
// its line stays there, any other on a line of its own.
function layCss(s, lead) {
  const out = [];
  let depth = 0, buf = '', closed = false, broke = true, i = 0;
  const emit = (line, closing = false) => {
    if (closed && !closing) out.push('');
    closed = closing; broke = false;
    out.push(lead + STEP.repeat(depth) + line);
  };
  const decl = () => {
    const b = buf.trim(), c = b.indexOf(':');
    buf = '';
    if (!depth || b[0] === '@' || c <= 0 || /["'/]/.test(b.slice(0, c))) return b;
    return `${b.slice(0, c).trimEnd()}: ${b.slice(c + 1).trimStart()}`;
  };
  while (i < s.length) {
    const c = s[i];
    if (s.startsWith('/*', i)) {
      const e = s.indexOf('*/', i + 2), end = e < 0 ? s.length : e + 2, com = s.slice(i, end);
      i = end;
      if (buf.trim()) buf += com;
      else if (!broke && out.length && out[out.length - 1]) out[out.length - 1] += ` ${com}`;
      else emit(com);
      continue;
    }
    if (c === '"' || c === "'") {
      let e = i + 1;
      while (e < s.length && s[e] !== c && s[e] !== '\n') e += s[e] === '\\' ? 2 : 1;
      e = Math.min(s.length, e + 1);
      buf += s.slice(i, e); i = e;
      continue;
    }
    if (/\s/.test(c)) {
      if (c === '\n') broke = true;
      if (buf.trim() && !/\s$/.test(buf)) buf += ' ';
      i++;
      continue;
    }
    i++;
    if (c === '{') { emit(`${buf.trim()} {`.trimStart()); buf = ''; depth++; }
    else if (c === ';') { if (buf.trim()) emit(`${decl()};`); else buf = ''; }
    else if (c === '}') {
      if (buf.trim()) emit(`${decl()};`);
      buf = '';
      depth = Math.max(0, depth - 1);
      emit('}', true);
    } else buf += c;
  }
  if (buf.trim()) emit(depth ? `${decl()};` : buf.trim());
  return out;
}

// HTML: read into elements, then each child of a block on its own line. An element whose content is only text and
// inline tags on one line stays whole on its line.
export const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const INLINE = new Set('a abbr b bdi bdo br cite code data dfn em i img kbd mark q s samp small span strong sub sup time u var wbr'.split(' '));
const RAW = new Set(['script', 'style', 'pre', 'textarea']);
const TAG_AT = /<(\/?)([a-z][\w:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*?)(\/?)>/iy;
function readHtml(s) {
  const root = { kind: 'el', children: [] }, stack = [root];
  let i = 0, textFrom = 0;
  const top = () => stack[stack.length - 1];
  const text = (to) => { if (to > textFrom) top().children.push({ kind: 'text', from: textFrom, to }); };
  const leaf = (kind, from, to) => { text(from); top().children.push({ kind, from, to }); i = textFrom = to; };
  while ((i = s.indexOf('<', i)) >= 0) {
    if (s.startsWith('<!--', i)) { const e = s.indexOf('-->', i + 4); leaf('comment', i, e < 0 ? s.length : e + 3); continue; }
    if (s[i + 1] === '!' || s[i + 1] === '?') { const e = s.indexOf('>', i); leaf('decl', i, e < 0 ? s.length : e + 1); continue; }
    TAG_AT.lastIndex = i;
    const m = TAG_AT.exec(s);
    if (!m) { i++; continue; }
    const end = i + m[0].length, name = m[2].toLowerCase();
    if (m[1]) {
      let k = stack.length - 1;
      while (k > 0 && stack[k].name !== name) k--;
      if (!k) { leaf('stray', i, end); continue; }
      text(i);
      Object.assign(stack[k], { closeFrom: i, to: end });
      stack.length = k;
      i = textFrom = end;
      continue;
    }
    text(i);
    const el = { kind: 'el', name, from: i, openTo: end, to: end, closeFrom: -1, children: [] };
    top().children.push(el);
    i = textFrom = end;
    if (m[4] || VOID.has(name)) continue;
    if (!RAW.has(name)) { stack.push(el); continue; }
    const close = new RegExp(`</${name}\\s*>`, 'ig');
    close.lastIndex = end;
    const c = close.exec(s);
    Object.assign(el, { rawTo: c ? c.index : s.length, closeFrom: c ? c.index : -1, to: c ? c.index + c[0].length : s.length });
    i = textFrom = el.to;
  }
  i = s.length;
  text(s.length);
  return root;
}
function layHtml(s, lead) {
  const out = [], src = (n) => s.slice(n.from, n.to);
  const inline = (n) => n.kind === 'text' || n.kind === 'comment' || n.kind === 'stray' || (n.kind === 'el' && INLINE.has(n.name));
  const flat = (n) => {
    if (n.kind === 'text') return !s.slice(n.from, n.to).trim().includes('\n');
    if (n.kind !== 'el') return !src(n).includes('\n');
    if (n.name === 'script' || n.name === 'style') return false;
    if (RAW.has(n.name)) return !src(n).includes('\n');
    return (n.closeFrom >= 0 || VOID.has(n.name) || n.openTo === n.to) && !s.slice(n.from, n.openTo).includes('\n') && n.children.every((k) => inline(k) && flat(k));
  };
  const flow = (kids, d) => {
    const ind = lead + STEP.repeat(d);
    let line = '', gap = false, any = false;
    const push = (text) => { if (gap && any) out.push(''); gap = false; any = true; out.push(ind + text); };
    const flush = () => { if (line.trim()) push(line.trim()); line = ''; };
    for (const n of kids) {
      if (n.kind === 'text') {
        const parts = src(n).split('\n');
        parts.forEach((p, k) => {
          if (k) { flush(); if (!p.trim() && k < parts.length - 1) gap = true; }
          line += p;
        });
      } else if (inline(n) && flat(n)) line += src(n);
      else {
        flush();
        if (n.kind !== 'el' || (RAW.has(n.name) && n.name !== 'script' && n.name !== 'style') || flat(n)) { push(src(n)); continue; }
        const open = s.slice(n.from, n.openTo), close = n.closeFrom >= 0 ? s.slice(n.closeFrom, n.to) : '';
        if (n.name === 'script' || n.name === 'style') {
          const body = s.slice(n.openTo, n.rawTo), type = /\stype\s*=\s*["']?([^"'\s>]*)/i.exec(open)?.[1].toLowerCase();
          const lay = n.name === 'style' ? layCss : !type || /javascript|ecmascript|module/.test(type) ? layJs : null;
          if (!body.trim() || !lay) { push(open + body + close); continue; }
          push(open);
          // trimEnd() drops what /\s+$/ dropped (both read \s as the spaces and line breaks of the spec), without trying
          // every space run to the end; the empty lines at the start are counted, not shift()ed one by one.
          const inner = lay(body.replace(/^[ \t\r]*\n/, '').trimEnd(), ind + STEP);
          let first = 0;
          while (first < inner.length && !inner[first]) first++;
          out.push(...inner.slice(first));
          if (close) out.push(ind + close);
          continue;
        }
        push(open);
        flow(n.children, d + 1);
        if (close) out.push(ind + close);
      }
    }
    flush();
  };
  flow(readHtml(s).children, 0);
  return out;
}

const LAY = { javascript: layJs, css: layCss, html: layHtml };
const lay = (text, lang, lead) => {
  const lines = LAY[lang](text, lead);
  // The blank lines at each end dropped by counting, not by shift(), which moved every line left once per blank line.
  let a = 0, b = lines.length;
  while (a < b && !lines[a].trim()) a++;
  while (b > a && !lines[b - 1].trim()) b--;
  return lines.slice(a, b).join('\n');
};

// Whether the text ends in a line break with only spaces after it, as /\n\s*$/ read it, walked back from its end: the
// regex tried every line break to the end, so a text of many blank lines took seconds.
const SPACE = /\s/;
const endsInBreak = (text) => {
  const s = `${text}`;
  for (let i = s.length - 1; i >= 0 && SPACE.test(s[i]); i--) if (s[i] === '\n') return true;
  return false;
};

// The whole text laid out again; a text ending in a line break keeps it. Other modes come back as they were.
export function formatCode(text, lang) {
  if (!LAY[lang]) return text;
  const out = lay(text, lang, '');
  return out && endsInBreak(text) ? `${out}\n` : out;
}

// For the key: with a caret the whole text, the caret staying after as many letters as it was; with a selection only the
// lines it touches, at the first one's indent, and the selection covers them after.
export function formatRange(v, s, e, lang) {
  if (!LAY[lang]) return { value: v, start: s, end: e };
  if (s === e) {
    const value = formatCode(v, lang);
    let n = 0, at = 0;
    for (let k = 0; k < s; k++) if (!/\s/.test(v[k])) n++;
    while (at < value.length && n) { if (!/\s/.test(value[at])) n--; at++; }
    return { value, start: at, end: at };
  }
  const last = v[e - 1] === '\n' ? e - 1 : e, from = s ? v.lastIndexOf('\n', s - 1) + 1 : 0;
  let to = v.indexOf('\n', last);
  if (to < 0) to = v.length;
  const part = v.slice(from, to), next = lay(part, lang, /^[ \t]*/.exec(part)[0]);
  return { value: v.slice(0, from) + next + v.slice(to), start: from, end: from + next.length };
}
