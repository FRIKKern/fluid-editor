// On a phone, a published Markdown table wider than its block shows each row as a card. Ours, inferred: not read on the
// oracle. labelCells gives each body cell its column's header words as data-label (tags dropped, entities kept, an empty
// header gives none); page-a11y.js marks a wide labelled table's scroller fe-table-cards, and under 768 px TABLE_CARDS_CSS
// draws each row as a block, each cell on its own line after its label in bold, a thin rule between rows. The table stays
// a table, so a screen reader keeps its headers; the header row stays on top as the sort buttons (md-table-sort.js), and
// a filtered row stays hidden (table-filter.js). Wider screens, tables that fit, and print draw the table form.
const words = (h) => h.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().replace(/"/g, '&quot;');
const ROW = /<tr\b[^>]*>[\s\S]*?<\/tr>/gi;

export function labelCells(html) {
  if (!html || !/<table\b/i.test(html)) return html;
  return html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (table) => {
    const head = (table.match(ROW) || []).find((r) => /<th\b/i.test(r));
    if (!head) return table;
    const labels = [...head.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((m) => words(m[1]));
    return table.replace(ROW, (tr) => {
      let k = 0;
      return tr.replace(/<td\b([^>]*)>/gi, (m, attrs) => {
        const label = labels[k++];
        return label && !/\sdata-label=/i.test(attrs) ? `<td data-label="${label}"${attrs}>` : m;
      });
    });
  });
}

const C = '.fe-table-cards>table';
export const TABLE_CARDS_CSS = '@media screen and (max-width:767px){'
  + `${C},${C}>thead,${C}>tbody,${C}>tbody>tr,${C}>tbody>tr>td{display:block;width:auto}`
  + `${C}>thead{position:static!important;transform:none!important}`
  + `${C}>thead>tr{display:flex;flex-wrap:wrap;gap:.25em 1em;padding-bottom:.4em}`
  + `${C}>thead>tr>th{display:block;border:0;padding:0;text-align:start}`
  + `${C}>tbody>tr{padding:.5em 0}${C}>tbody>tr{border-top:1px solid rgba(128,128,128,.4)}`
  + `${C}>*>tr>*{position:static!important;background:none}`
  + `${C}>tbody>tr>td{border:0;padding:.15em 0;text-align:start}`
  + `${C}>tbody>tr>td[data-label]::before{content:attr(data-label);font-weight:700;margin-inline-end:.5em}`
  + '}';
export const TABLE_CARDS_SCRIPT = `(function(d){var s=d.createElement('style');s.textContent=${JSON.stringify(TABLE_CARDS_CSS)};d.head.append(s)})(document);`;
