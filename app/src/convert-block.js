// Convert to (ours, not read on the oracle): the block menu turns a Text into a Button, Quote or Accordion, and any of
// those back into a Text, keeping its words. A Text's first line is the Button's label and its first link the Button's
// link; all its lines are the Quote; each heading starts an Accordion item and the paragraphs under it are its words
// (a paragraph before any heading starts one too). Back the same way: one paragraph per line, a heading per item.
// The new block keeps the old one's area, z and hidden flag on both views, and its animations.
const KINDS = { Text: ['Button', 'Quote', 'Accordion'], Button: ['Text'], Quote: ['Text'], Accordion: ['Text'] };
export const kindOf = (b) => (b?.type === 'text' ? 'Text' : b?.type === 'button' ? 'Button' : b?.type === 'accordion' ? 'Accordion' : b?.standin === 'quote' ? 'Quote' : null);
export const convertTargets = (b) => KINDS[kindOf(b)] || [];

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
// The first `ch` at or after `from` in s, looked up again only once passed; `from` never goes back between calls.
const nextOf = (s, ch) => {
  let at = -2;
  return (from) => { if (at !== -1 && at < from) at = s.indexOf(ch, from); return at; };
};
// The text with each tag dropped, as /<[^>]+>/g did: a < and at least one more character run to the first > after them.
// Once no > is left the rest stays (the pattern read to the end from every < before it).
function dropTags(s) {
  let out = '', from = 0;
  for (let i = s.indexOf('<'); i !== -1; i = s.indexOf('<', i + 1)) {
    if (i + 1 >= s.length || s[i + 1] === '>') continue;
    const j = s.indexOf('>', i + 2);
    if (j === -1) break;
    out += s.slice(from, i);
    from = j + 1;
    i = j;
  }
  return out + s.slice(from);
}
const plain = (h) => dropTags(String(h).replace(/<br\s*\/?>/gi, '\n')).replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (m, k) => ENT[k]);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WORD = /[A-Za-z0-9_]/;
const lowerAscii = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
// The name of a <p, <h1-<h6, <li or <pre starting at i, lower case, or '' (the names of /<(p|h[1-6]|li|pre)\b/i).
function partName(low, i) {
  const ends = (n) => low.startsWith(n, i + 1) && !WORD.test(low[i + 1 + n.length] ?? '');
  return ends('p') ? 'p' : /^h[1-6]$/.test(low.slice(i + 1, i + 3)) && ends(low.slice(i + 1, i + 3)) ? low.slice(i + 1, i + 3) : ends('li') ? 'li' : ends('pre') ? 'pre' : '';
}
// Each part as /<(p|h[1-6]|li|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi matched it, in one pass: [name, words]. A part's tag runs to
// the first > after its name and its words to the first close of its name after that; one with no close is passed
// over. The pattern read to the end of the text from every such tag with no > or no close after it.
function* textParts(s) {
  const low = lowerAscii(s), gt = nextOf(low, '>'), close = {};
  for (let i = low.indexOf('<'); i !== -1; i = low.indexOf('<', i + 1)) {
    const name = partName(low, i);
    if (!name) continue;
    const open = gt(i + 1 + name.length);
    if (open === -1) return;
    const shut = (close[name] ??= nextOf(low, `</${name}>`))(open + 1);
    if (shut === -1) continue;
    yield [name, s.slice(open + 1, shut)];
    i = shut + name.length + 2;
  }
}
// A Text's lines in order, each with whether it is a heading; empty lines dropped.
export function textLines(html) {
  const out = [];
  let any = false;
  for (const [name, words] of textParts(`${html || ''}`)) {
    any = true;
    const head = name[0] === 'h';
    for (const t of plain(words).split('\n')) if (t.trim()) out.push({ text: t.trim(), head });
  }
  if (!any) for (const t of plain(html || '').split('\n')) if (t.trim()) out.push({ text: t.trim(), head: false });
  return out;
}
// The first link as /<a\b[^>]*\bhref="([^"]*)"[^>]*>/i.exec found it, or null: [the tag, its address]. An <a tag runs to
// the first > after it and takes its last href=" whose address has a closing " and a > after that, else the href=" before
// it (its own " closes that one's address). The pattern read to the end of the text from every <a with no > after it,
// and back again through each href=" in it.
function firstLink(s) {
  const hrefs = [...s.matchAll(/\bhref="/gi)].map((m) => m.index), lastGt = s.lastIndexOf('>');
  const gt = nextOf(s, '>'), quote = nextOf(s, '"');
  let h = 0;
  for (const { index: i } of s.matchAll(/<a\b/gi)) {
    const end = gt(i + 2);
    if (end === -1) return null;
    while (h < hrefs.length && hrefs[h] < end) h++;
    if (!h || hrefs[h - 1] < i + 2) continue;
    let k = hrefs[h - 1], q = quote(k + 6);
    if (q === -1 || q > lastGt) {
      if (h < 2 || hrefs[h - 2] < i + 2) continue;
      k = hrefs[h - 2];
      q = s.indexOf('"', k + 6);
    }
    return [s.slice(i, s.indexOf('>', q + 1) + 1), s.slice(k + 6, q)];
  }
  return null;
}
const para = (t) => `<p style="white-space:pre-wrap;">${esc(t)}</p>`;

// The block b becomes as a `to`, with the id given; null when b cannot become one.
export function convert(b, to, id) {
  if (!convertTargets(b).includes(to)) return null;
  let body;
  if (kindOf(b) === 'Text') {
    const lines = textLines(b.html), a = firstLink(`${b.html || ''}`);
    if (to === 'Button') {
      body = { type: 'button', label: lines[0]?.text || 'Learn more' };
      if (a) { body.href = plain(a[1]); if (/\btarget="_blank"/i.test(a[0])) body.newTab = true; }
    } else if (to === 'Quote') {
      body = { type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Quote', standin: 'quote', quote: lines.map((l) => l.text).join('\n'), source: '' };
    } else {
      const items = [];
      for (const l of lines) {
        if (l.head || !items.length) items.push({ title: l.text, description: '' });
        else items.at(-1).description += `${items.at(-1).description ? '\n' : ''}${l.text}`;
      }
      body = { type: 'accordion', items: items.length ? items : [{ title: 'Accordion Item 1', description: '' }] };
    }
  } else {
    const k = kindOf(b);
    let html;
    if (k === 'Button') {
      const href = b.href ? ` href="${esc(b.href)}"${b.newTab ? ' target="_blank"' : ''}` : '';
      html = href ? `<p style="white-space:pre-wrap;"><a${href}>${esc(b.label || '')}</a></p>` : para(b.label || '');
    } else if (k === 'Quote') {
      html = [...String(b.quote ?? '').split('\n'), b.source || ''].filter((t) => t.trim()).map(para).join('');
    } else html = (b.items || []).map((it) => `<h3 style="white-space:pre-wrap;">${esc(it.title || '')}</h3>${String(it.description || '').split('\n').filter((t) => t.trim()).map(para).join('')}`).join('');
    body = { type: 'text', html: html || '<p style="white-space:pre-wrap;" data-rte-preserve-empty="true"></p>' };
  }
  const layout = {};
  for (const [v, l] of Object.entries(b.layout || {})) {
    layout[v] = { area: [...l.area], z: l.z, justify: l.justify ?? 'flex-start', align: l.align ?? 'flex-start' };
    if (l.hidden) layout[v].hidden = true;
  }
  const out = { id, ...body, layout };
  if (b.animations) out.animations = JSON.parse(JSON.stringify(b.animations));
  if (b.layerName) out.layerName = b.layerName;
  return out;
}

// The Convert to submenu's rows.
export const convertMenuHtml = (kinds) => kinds.map((k) => `<button type="button" class="cm-item" role="menuitem" data-cm="convert-${k}" aria-label="${k}"><span>${k}</span></button>`).join('');
