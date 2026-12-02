import { chartCsv, csvCell } from './dialogs.js';
import { fileName } from './page-file.js';

// A published chart's numbers as a table (ours, inferred: not read on the oracle). render.js chartHtml writes the chart's rows
// into a hidden <template class="fe-chart-data"> after its legend and caption, only when liveView is off (page.html,
// exportPage). This puts a Show data button there and the table under it, folded away: a press opens it and the button reads
// Hide data (aria-expanded true, aria-controls the table); a second press folds it. The editor canvas and Preview have no
// template, so they keep the chart alone. Self-contained, as it runs on the page as source.
// Over the open table three buttons (ours): Download CSV saves the rows as typed (the template's data-rows) as
// <title or chart>.csv by the Chart panel's Import / Export rule (toCsv is chartCsv, passed in as source); Copy table puts
// them on the clipboard tab-separated, so they paste as cells, and reads Copied for two seconds; Save as picture draws the
// chart's SVG at twice its size on white and saves a .png. A polite status line under them says what each did.
export function bindChartTables(doc, toCsv, nameOf) {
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
      wrap.dataset.rows = t.dataset.rows || '[]';
      const tools = doc.createElement('div');
      tools.className = 'fe-chart-data-tools';
      tools.hidden = true;
      for (const [act, text] of [['csv', 'Download CSV'], ['copy', 'Copy table'], ['png', 'Save as picture']]) {
        const b = doc.createElement('button');
        b.type = 'button';
        b.dataset.chartAct = act;
        b.textContent = text;
        tools.append(b);
      }
      const note = doc.createElement('p');
      note.className = 'fe-chart-data-note';
      note.setAttribute('role', 'status');
      note.setAttribute('aria-live', 'polite');
      tools.append(note);
      wrap.append(tools, table);
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'fe-chart-data-toggle';
      btn.textContent = 'Show data';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', table.id);
      t.after(btn, wrap);
    }
  };
  const save = (blob, name) => {
    const a = doc.createElement('a');
    a.href = win.URL.createObjectURL(blob);
    a.download = name;
    a.click();
    win.setTimeout(() => win.URL.revokeObjectURL(a.href), 1000);
    return name;
  };
  // The chart's SVG with its look written on each mark, drawn at twice its size on a white ground.
  const picture = (svg, done) => {
    const r = svg.getBoundingClientRect(), w = Math.round(r.width) || 459, h = Math.round(r.height) || 229;
    const copy = svg.cloneNode(true), from = [svg, ...svg.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll('*')];
    from.forEach((el, i) => {
      const s = win.getComputedStyle(el);
      for (const k of ['fill', 'stroke', 'stroke-width', 'stroke-opacity', 'fill-opacity', 'opacity', 'display', 'visibility', 'font-family', 'font-size', 'font-weight']) to[i].style.setProperty(k, s.getPropertyValue(k));
    });
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copy.setAttribute('width', w);
    copy.setAttribute('height', h);
    copy.style.setProperty('transform', 'none');
    const img = new win.Image();
    img.onload = () => {
      const c = doc.createElement('canvas');
      c.width = w * 2;
      c.height = h * 2;
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((blob) => done(blob), 'image/png');
    };
    img.onerror = () => done(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new win.XMLSerializer().serializeToString(copy))}`;
  };
  doc.addEventListener('click', (e) => {
    const tool = e.target.closest?.('[data-chart-act]');
    if (tool && doc.contains(tool)) {
      const wrap = tool.closest('.fe-chart-table-wrap'), note = wrap?.querySelector('.fe-chart-data-note');
      if (!wrap) return;
      const say = (text) => { if (note) note.textContent = text; };
      let rows = [];
      try { rows = JSON.parse(wrap.dataset.rows); } catch { rows = []; }
      const title = wrap.querySelector('caption')?.textContent || 'chart', act = tool.dataset.chartAct;
      if (act === 'csv') say(`Downloaded ${save(new win.Blob([toCsv(rows)], { type: 'text/csv' }), nameOf(title, 'csv'))}`);
      else if (act === 'copy') {
        const text = rows.map((r) => r.join('\t')).join('\n');
        Promise.resolve().then(() => win.navigator.clipboard.writeText(text)).then(() => {
          tool.textContent = 'Copied';
          say('Copied the table; paste it into a spreadsheet');
          win.clearTimeout(tool.__back);
          tool.__back = win.setTimeout(() => { tool.textContent = 'Copy table'; }, 2000);
        }, () => say('Could not copy the table'));
      } else if (act === 'png') {
        const svg = wrap.parentElement?.querySelector('.fe-chart-plot svg');
        if (!svg) { say('Could not draw the chart'); return; }
        picture(svg, (blob) => say(blob ? `Saved ${save(blob, nameOf(title, 'png'))}` : 'Could not draw the chart'));
      }
      return;
    }
    const btn = e.target.closest?.('.fe-chart-data-toggle');
    if (!btn || !doc.contains(btn)) return;
    const table = doc.getElementById(btn.getAttribute('aria-controls')), open = btn.getAttribute('aria-expanded') !== 'true';
    if (!table) return;
    table.hidden = !open;
    const tools = table.parentElement?.querySelector('.fe-chart-data-tools');
    if (tools) tools.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Hide data' : 'Show data';
  });
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new charts.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const CHART_TABLE_SCRIPT = `(${bindChartTables})(document, ((csvCell) => ${chartCsv})(${csvCell}), ${fileName});`;
