// A Markdown table too wide for its block on a phone shows each row as a card. Ours, inferred: not read on the oracle.
// labelCells gives each body cell its column's header words as data-label (tags dropped, entities kept as written; an
// empty header writes none). Below 768 px the published page (page-a11y.js) gives a table wider than its block the class
// fe-table-cards: each row becomes a card, each cell on its own line after its label in bold, a thin rule between rows.
// The header row stays in the table for screen readers, visually hidden; a sortable table (md-table-sort.js) shows its
// header buttons as one wrapping line above the cards, so a press still sorts them, and the Filter box hides cards as it
// hides rows. Wider screens, tables that fit, the editor canvas and print draw the table form.
const words = (h) => h.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().replace(/"/g, '&quot;');

export function labelCells(html) {
  return html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (table) => {
    const head = table.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i);
    if (!head) return table;
    const names = [...head[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((m) => words(m[1]));
    return table.replace(/<tbody\b[^>]*>[\s\S]*?<\/tbody>/gi, (body) => body.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, (row) => {
      let k = 0;
      return row.replace(/<td\b(?![^>]*\bdata-label=)/gi, () => { const name = names[k++]; return name ? `<td data-label="${name}"` : '<td'; });
    }));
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
