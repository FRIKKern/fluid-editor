const TAG = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
const RAW = new Map('script style textarea title iframe xmp noembed noframes noscript'.split(' ')
  .map((name) => [name, new RegExp(`</${name}(?=[\\s/>])[^>]*>`, 'gi')]));

// Opening tags with their offsets and attribute text. Comment text, raw bodies and template contents are skipped.
export function* htmlTags(html) {
  const tags = new RegExp(TAG);
  let templates = 0;
  for (let tag; (tag = tags.exec(html));) {
    if (!tag[2]) continue;
    const name = tag[2].toLowerCase();
    if (tag[1]) {
      if (name === 'template' && templates) templates--;
      continue;
    }
    if (!templates) yield { name, text: tag[0], attrs: tag[3], at: tag.index };
    if (name === 'template') templates++;
    const end = RAW.get(name);
    if (end) {
      end.lastIndex = tags.lastIndex;
      tags.lastIndex = end.exec(html) ? end.lastIndex : html.length;
    } else if (name === 'plaintext') return;
  }
}

export const HTML_ATTR = /\s([^\s=/<>"']+)(?:\s*=\s*(?:(["'])([\s\S]*?)\2|([^\s<>"']+)))?/g;

export function htmlAttrs(text) {
  const out = new Map();
  for (const [, raw, quote, value, bare] of text.matchAll(HTML_ATTR)) {
    const key = raw.toLowerCase();
    if (!out.has(key)) out.set(key, { quote, value: value ?? bare ?? '' });
  }
  return out;
}
