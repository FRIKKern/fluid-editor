// An iframe pasted into an Embed, Code or Markdown block (a video or map from a site's Share box) keeps the
// shape its width and height attributes give it as site.css narrows it to the block: aspect-ratio from those
// two numbers, and height auto so the ratio draws. A style of its own comes after and wins. Ours.
// Consume whole tags and raw-text elements so an iframe in a quoted attribute or script string stays text.
const TAG = /<!--|<(iframe|script|style|textarea|title|xmp|noembed|noframes|noscript)(?=[\t\n\f\r />])|<\/?[a-z]/gi;
const TAG_END = /[>"']/g;
const COMMENT_END = /--!?>/g;
const SCRIPT_DATA = /<!--|<\/script(?=[\t\n\f\r />])/gi;
const SCRIPT_ESCAPED = /-->|<\/?script(?=[\t\n\f\r />])/gi;
const SCRIPT_DOUBLE_ESCAPED = /-->|<\/script(?=[\t\n\f\r />])/gi;
const ATTR = /[\t\n\f\r ]+([^\t\n\f\r =/"'<>`]+)(?:[\t\n\f\r ]*=[\t\n\f\r ]*("[^"]*"|'[^']*'|[^\t\n\f\r "'<>]+))?/gy;
const valueOf = (attr) => (attr?.[2] || '').replace(/^(["'])([\s\S]*)\1$/, '$2');
const num = (v) => (/^\s*\d+(?:\.\d+)?(?:px)?\s*$/i.test(v || '') ? parseFloat(v) : 0);

function tagEnd(html, from) {
  TAG_END.lastIndex = from;
  while (TAG_END.test(html)) {
    const at = TAG_END.lastIndex - 1, c = html[at];
    if (c === '>') return at;
    const quoteEnd = html.indexOf(c, at + 1);
    if (quoteEnd === -1) break;
    TAG_END.lastIndex = quoteEnd + 1;
  }
  return -1;
}

function scriptClose(html, from) {
  // Each state searches only for the next transition or the outer close.
  let state = SCRIPT_DATA;
  for (;;) {
    state.lastIndex = from;
    if (!state.test(html)) return -1;
    from = state.lastIndex;
    const last = html[from - 1];
    if (last === '-') {
      state = SCRIPT_ESCAPED;
      // The dashes in <!-- also count toward -->, as in <!-->.
      from -= 2;
    } else if (last === '>') {
      state = SCRIPT_DATA;
    } else if (state === SCRIPT_DOUBLE_ESCAPED) {
      state = SCRIPT_ESCAPED;
    } else if (state === SCRIPT_ESCAPED && html[from - '<script'.length] === '<') {
      state = SCRIPT_DOUBLE_ESCAPED;
    } else {
      return from;
    }
  }
}

function rawTextClose(html, name, from) {
  if (name === 'script') return scriptClose(html, from);
  const close = new RegExp(`</${name}(?=[\\t\\n\\f\\r />])`, 'gi');
  close.lastIndex = from;
  return close.test(html) ? close.lastIndex : -1;
}

function fittedAttrs(attrs) {
  const entries = [...attrs.matchAll(ATTR)], last = entries.at(-1);
  const end = last ? last.index + last[0].length : 0;
  if (!/^[\t\n\f\r ]*\/?$/.test(attrs.slice(end))) return attrs;
  const first = (name) => entries.find((m) => m[1].toLowerCase() === name);
  const w = num(valueOf(first('width'))), h = num(valueOf(first('height'))), ratio = w / h;
  if (!(ratio > 0 && Number.isFinite(ratio))) return attrs;
  const style = first('style'), own = valueOf(style), quote = style?.[2]?.startsWith("'") ? "'" : '"';
  const fit = ` style=${quote}aspect-ratio: ${w} / ${h}; height: auto;${own ? ` ${own}` : ''}${quote}`;
  const at = style?.index ?? end, after = at + (style?.[0].length ?? 0);
  return attrs.slice(0, at) + fit + attrs.slice(after);
}

export function fitFrames(value) {
  const html = String(value ?? ''), parts = [];
  let copied = 0;
  TAG.lastIndex = 0;
  for (let tag; (tag = TAG.exec(html));) {
    const from = TAG.lastIndex, name = tag[1]?.toLowerCase();
    if (tag[0] === '<!--') {
      if (html[from] === '>') TAG.lastIndex = from + 1;
      else if (html.startsWith('->', from)) TAG.lastIndex = from + 2;
      else {
        COMMENT_END.lastIndex = from;
        if (!COMMENT_END.test(html)) break;
        TAG.lastIndex = COMMENT_END.lastIndex;
      }
      continue;
    }
    const end = tagEnd(html, from);
    if (end === -1) break;
    if (name === 'iframe') {
      const attrs = html.slice(from, end), fitted = fittedAttrs(attrs);
      if (fitted !== attrs) {
        parts.push(html.slice(copied, from), fitted);
        copied = end;
      }
    }
    TAG.lastIndex = end + 1;
    if (name) {
      // Find one matching close prefix, then scan for its end once, including when the rest is unfinished.
      const closeFrom = rawTextClose(html, name, TAG.lastIndex);
      if (closeFrom === -1) break;
      const closeEnd = tagEnd(html, closeFrom);
      if (closeEnd === -1) break;
      TAG.lastIndex = closeEnd + 1;
    }
  }
  return parts.length ? parts.join('') + html.slice(copied) : html;
}
