// A Markdown table too wide for its block on a phone shows each row as a card. Ours, inferred: not read on the oracle.
// labelCells gives each body cell its column's header words as data-label (tags dropped, entities kept as written; an
// empty header writes none). Below 768 px the published page (page-a11y.js) gives a table wider than its block the class
// fe-table-cards: each row becomes a card, each cell on its own line after its label in bold, a thin rule between rows.
// The header row stays in the table for screen readers, visually hidden; a sortable table (md-table-sort.js) shows its
// header buttons as one wrapping line above the cards, so a press still sorts them, and the Filter box hides cards as it
// hides rows. Wider screens, tables that fit, the editor canvas and print draw the table form.
// The words of a header cell: tags dropped, spaces read as one. A tag runs from a < to the first > after it, as
// /<[^>]*>/g took it; once no > is left the rest stays as written, without scanning it again from every <.
const words = (h) => {
  let out = '';
  let at = 0;
  for (let lt = h.indexOf('<'); lt >= 0; lt = h.indexOf('<', at)) {
    const gt = h.indexOf('>', lt + 1);
    if (gt < 0) break;
    out += h.slice(at, lt);
    at = gt + 1;
  }
  return (out + h.slice(at)).replace(/\s+/g, ' ').trim().replace(/"/g, '&quot;');
};

// Each <name ...>...</name> in s, in order, as /<name\b[^>]*>[\s\S]*?<\/name>/gi finds them: the open tag runs to the
// first > after it and the part to the first </name> after that. One pass: once a <name has no > or no </name> after
// it, no later one has either, so the search stops there instead of reading on to the end from every <name.
function* parts(s, name) {
  const open = new RegExp(`<${name}\\b`, 'gi');
  const close = new RegExp(`</${name}>`, 'gi');
  for (let m = open.exec(s); m; m = open.exec(s)) {
    const gt = s.indexOf('>', m.index + name.length + 1);
    if (gt < 0) return;
    close.lastIndex = gt + 1;
    const c = close.exec(s);
    if (!c) return;
    open.lastIndex = c.index + c[0].length;
    yield { at: m.index, inner: s.slice(gt + 1, c.index), end: open.lastIndex };
  }
}

// s with each part of that name given to f, as s.replace(/<name\b[^>]*>[\s\S]*?<\/name>/gi, f).
const swap = (s, name, f) => {
  let out = '';
  let at = 0;
  for (const p of parts(s, name)) {
    out += s.slice(at, p.at) + f(s.slice(p.at, p.end));
    at = p.end;
  }
  return out + s.slice(at);
};

// The row with each <td that has no data-label= before its > (any case) given the next column's words, as
// row.replace(/<td\b(?![^>]*\bdata-label=)/gi, ...) did. The next > and the next data-label= are each looked for once
// and kept while later <td come before them, so a row of <td with no > is one pass, not one scan to its end per <td.
const labelRow = (row, names) => {
  const td = /<td\b/gi;
  const label = /\bdata-label=/gi;
  let gt = -1;
  let dl = -1;
  let k = 0;
  let out = '';
  let at = 0;
  for (let m = td.exec(row); m; m = td.exec(row)) {
    const from = m.index + 3;
    if (gt !== row.length && gt < from) { gt = row.indexOf('>', from); if (gt < 0) gt = row.length; }
    if (dl !== row.length && dl < from) { label.lastIndex = from; dl = label.exec(row)?.index ?? row.length; }
    if (dl < gt) continue;
    const name = names[k++];
    out += row.slice(at, m.index) + (name ? `<td data-label="${name}"` : '<td');
    at = td.lastIndex;
  }
  return out + row.slice(at);
};

export function labelCells(html) {
  return swap(html, 'table', (table) => {
    const head = parts(table, 'thead').next().value;
    if (!head) return table;
    const names = [...parts(head.inner, 'th')].map((p) => words(p.inner));
    return swap(table, 'tbody', (body) => swap(body, 'tr', (row) => labelRow(row, names)));
  });
}

const C = 'table.fe-table-cards';
const HIDE = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0';
export const TABLE_CARDS_CSS = '@media screen and (max-width:767px){'
  + `${C}{display:block;width:100%;border:0}`
  + `${C}>thead{${HIDE}}`
  + `${C}[data-md-sort]>thead{position:static;display:block;width:auto;height:auto;margin:0 0 .4em;overflow:visible;clip:auto;clip-path:none;white-space:normal}`
  + `${C}[data-md-sort]>thead>tr{display:flex;flex-wrap:wrap;gap:.2em 1em}`
  + `${C}[data-md-sort]>thead>tr>th{display:block;padding:0;border:0}`
  + `${C}>tbody{display:block}`
  + `${C}>tbody>tr{display:block;padding:.5em 0;border:0}`
  + `${C}>tbody>tr+tr{border-top:1px solid rgba(128,128,128,.35)}`
  + `${C}>tbody>tr>td{display:block;padding:.1em 0;border:0;text-align:left}`
  + `${C}>tbody>tr>td[data-label]::before{content:attr(data-label);content:attr(data-label) / "";font-weight:700;margin-right:.5em}`
  + '}';
