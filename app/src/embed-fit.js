// An iframe pasted into an Embed, Code or Markdown block (a video or map from a site's Share box) keeps the
// shape its width and height attributes give it as site.css narrows it to the block: aspect-ratio from those
// two numbers, and height auto so the ratio draws. A style of its own comes after and wins. Ours.
// Consume whole tags and raw-text elements so an iframe in a quoted attribute or script string stays text.
const HTML = /<!--(?:>|->|[\s\S]*?(?:--!?>|$))|(<(iframe|script|style|textarea|title|xmp|noembed|noframes|noscript)(?=[\t\n\f\r />])((?:"[^"]*"|'[^']*'|[^"'>])*)>)[\s\S]*?(?:<\/\2(?=[\t\n\f\r />])[^>]*>|$)|<\/?[a-z](?:"[^"]*(?:"|$)|'[^']*(?:'|$)|[^"'>])*(?:>|$)/gi;
const ATTR = /[\t\n\f\r ]+([^\t\n\f\r =/"'<>`]+)(?:[\t\n\f\r ]*=[\t\n\f\r ]*("[^"]*"|'[^']*'|[^\t\n\f\r "'<>]+))?/gy;
const valueOf = (attr) => (attr?.[2] || '').replace(/^(["'])([\s\S]*)\1$/, '$2');
const num = (v) => (/^\s*\d+(?:\.\d+)?(?:px)?\s*$/i.test(v || '') ? parseFloat(v) : 0);

export function fitFrames(html) {
  return String(html ?? '').replace(HTML, (tag, open, name, attrs) => {
    if (name?.toLowerCase() !== 'iframe') return tag;
    const entries = [...attrs.matchAll(ATTR)], last = entries.at(-1);
    const end = last ? last.index + last[0].length : 0;
    if (!/^[\t\n\f\r ]*\/?$/.test(attrs.slice(end))) return tag;
    const first = (name) => entries.find((m) => m[1].toLowerCase() === name);
    const w = num(valueOf(first('width'))), h = num(valueOf(first('height'))), ratio = w / h;
    if (!(ratio > 0 && Number.isFinite(ratio))) return tag;
    const style = first('style'), own = valueOf(style), quote = style?.[2]?.startsWith("'") ? "'" : '"';
    const fit = ` style=${quote}aspect-ratio: ${w} / ${h}; height: auto;${own ? ` ${own}` : ''}${quote}`;
    const at = style?.index ?? end, after = at + (style?.[0].length ?? 0);
    return open.slice(0, 7) + attrs.slice(0, at) + fit + attrs.slice(after) + '>' + tag.slice(open.length);
  });
}
