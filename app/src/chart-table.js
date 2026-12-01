// A published chart's numbers as a table (ours, inferred: not read on the oracle). render.js chartHtml writes the chart's rows
// into a hidden <template class="fe-chart-data"> after its legend and caption, only when liveView is off (page.html,
// exportPage). This puts a Show data button there and the table under it, folded away: a press opens it and the button reads
// Hide data (aria-expanded true, aria-controls the table); a second press folds it. The editor canvas and Preview have no
// template, so they keep the chart alone. Self-contained, as it runs on the page as source.
export function bindChartTables(doc) {
  const win = doc.defaultView;
  if (win.__chartTables) return;
  win.__chartTables = true;
  const upgrade = () => {
    for (const t of doc.querySelectorAll('template.fe-chart-data')) {
      if (t.nextElementSibling?.classList.contains('fe-chart-data-toggle')) continue;
      const table = t.content.querySelector('table')?.cloneNode(true);
      if (!table) continue;
      table.hidden = true;
      const wrap = doc.createElement('div');
      wrap.className = 'fe-chart-table-wrap';
      wrap.append(table);
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'fe-chart-data-toggle';
      btn.textContent = 'Show data';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', table.id);
      t.after(btn, wrap);
    }
  };
  doc.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.fe-chart-data-toggle');
    if (!btn || !doc.contains(btn)) return;
    const table = doc.getElementById(btn.getAttribute('aria-controls')), open = btn.getAttribute('aria-expanded') !== 'true';
    if (!table) return;
    table.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Hide data' : 'Show data';
  });
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new charts.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const CHART_TABLE_SCRIPT = `(${bindChartTables})(document);`;
