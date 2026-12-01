// An iframe pasted into an Embed, Code or Markdown block (a video or map from a site's Share box) keeps the
// shape its width and height attributes give it as site.css narrows it to the block: aspect-ratio from those
// two numbers, and height auto so the ratio draws. A style of its own comes after and wins. Ours.
const IFRAME = /<iframe(?=[\s/>])((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi;
const attrOf = (attrs, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3]) : null;
};
const num = (v) => (/^\s*\d+(?:\.\d+)?(?:px)?\s*$/i.test(v || '') ? parseFloat(v) : 0);

export function fitFrames(html) {
  return String(html ?? '').replace(IFRAME, (tag, attrs) => {
    const w = num(attrOf(attrs, 'width')), h = num(attrOf(attrs, 'height'));
    if (!w || !h) return tag;
    const fit = `aspect-ratio: ${w} / ${h}; height: auto;`;
    const style = /\sstyle\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
    if (!style) return `<iframe${attrs.replace(/\s*\/?\s*$/, '')} style="${fit}">`;
    const own = style[2] ?? style[3], q = style[2] != null ? '"' : "'";
    return `<iframe${attrs.replace(style[0], ` style=${q}${fit} ${own}${q}`)}>`;
  });
}
