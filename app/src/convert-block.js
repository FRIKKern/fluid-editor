// Convert to (ours, not read on the oracle): the block menu turns a Text into a Button, Quote or Accordion, and any of
// those back into a Text, keeping its words. A Text's first line is the Button's label and its first link the Button's
// link; all its lines are the Quote; each heading starts an Accordion item and the paragraphs under it are its words
// (a paragraph before any heading starts one too). Back the same way: one paragraph per line, a heading per item.
// The new block keeps the old one's area, z and hidden flag on both views, and its animations.
const KINDS = { Text: ['Button', 'Quote', 'Accordion'], Button: ['Text'], Quote: ['Text'], Accordion: ['Text'] };
export const kindOf = (b) => (b?.type === 'text' ? 'Text' : b?.type === 'button' ? 'Button' : b?.type === 'accordion' ? 'Accordion' : b?.standin === 'quote' ? 'Quote' : null);
export const convertTargets = (b) => KINDS[kindOf(b)] || [];

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const plain = (h) => String(h).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (m, k) => ENT[k]);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// A Text's lines in order, each with whether it is a heading; empty lines dropped.
export function textLines(html) {
  const out = [], re = /<(p|h[1-6]|li|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m, any = false;
  while ((m = re.exec(html || ''))) {
    any = true;
    const head = /^h/i.test(m[1]);
    for (const t of plain(m[2]).split('\n')) if (t.trim()) out.push({ text: t.trim(), head });
  }
  if (!any) for (const t of plain(html || '').split('\n')) if (t.trim()) out.push({ text: t.trim(), head: false });
  return out;
}
const para = (t) => `<p style="white-space:pre-wrap;">${esc(t)}</p>`;

// The block b becomes as a `to`, with the id given; null when b cannot become one.
export function convert(b, to, id) {
  if (!convertTargets(b).includes(to)) return null;
  let body;
  if (kindOf(b) === 'Text') {
    const lines = textLines(b.html), a = /<a\b[^>]*\bhref="([^"]*)"[^>]*>/i.exec(b.html || '');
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
