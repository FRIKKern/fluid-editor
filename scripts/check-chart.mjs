// The Chart block in plain Node: a Line Chart's value axis ends (rows 30 and 120, 3 and 12 once
// looped forever), a Pie's legend names its slices in their colours with Flip off and on, an
// emptied Import/Export box still renders, and a cell holding a comma or a quote survives
// Import/Export (parseCsv of chartCsv). The renders run in a worker, so an axis that never ends
// fails on a timeout instead of hanging the chain.
// Usage: node scripts/check-chart.mjs
import { Worker, isMainThread, parentPort } from 'node:worker_threads';

if (isMainThread) {
  const worker = new Worker(new URL(import.meta.url));
  const timer = setTimeout(() => { console.log('chart DIFF a render did not end within 10 s (a Line Chart axis that never ends?)'); worker.terminate(); process.exit(1); }, 10000);
  worker.on('message', ({ fails, total, lines }) => {
    clearTimeout(timer);
    for (const l of lines) console.log(l);
    console.log(`check-chart: ${total - fails} of ${total} pass`);
    process.exit(fails || !total ? 1 : 0);
  });
  worker.on('error', (e) => { clearTimeout(timer); console.log(`chart DIFF ${e.stack || e}`); process.exit(1); });
} else {
  const { renderSection } = await import('../app/src/render.js');
  const { demoModel } = await import('../app/src/demo.js');
  const { chartOf, chartCsv, parseCsv, CHART_PALETTES } = await import('../app/src/dialogs.js');
  let fails = 0, total = 0;
  const lines = [];
  const is = (what, ok) => { total++; if (!ok) { fails++; lines.push(`chart DIFF ${what}`); } };
  // A Chart block is a shape with standin 'chart', as the editor adds it (editor.js STANDIN_TYPES); type 'chart' renders no chart.
  const base = demoModel().sections[0], layout = base.blocks[0].layout;
  const render = (block) => renderSection({ ...base, blocks: [{ id: 'c', layout, type: 'shape', standin: 'chart', label: 'Chart', ...block }] }, { sections: [] });

  // A Line Chart's ticks run from at or under the lowest value to at or over the highest, in at most 7 even steps.
  for (const [lo, hi] of [[30, 120], [3, 12], [150, 250]]) {
    let html = '';
    try { html = render({ chartType: 'Line Chart', chartData: [['Label', 'A'], ['a', String(lo)], ['b', String(hi)]] }); } catch (e) { is(`Line Chart ${lo}/${hi} renders (${e.message})`, false); continue; }
    const ticks = [...html.matchAll(/text-anchor="end" class="fe-chart-text">([^<]*)</g)].map((m) => Number(m[1]));
    const steps = ticks.slice(1).map((t, n) => +(t - ticks[n]).toPrecision(12));
    is(`Line Chart ${lo}/${hi} has ticks (${ticks.length})`, ticks.length >= 2 && ticks.length <= 8 && ticks.every(Number.isFinite));
    is(`Line Chart ${lo}/${hi} ticks span the values (${ticks[0]} to ${ticks.at(-1)})`, ticks[0] <= lo && ticks.at(-1) >= hi);
    is(`Line Chart ${lo}/${hi} ticks are even (${steps.join(', ')})`, steps.length > 0 && steps.every((s) => s > 0 && s === steps[0]));
  }

  // A Pie's legend lists its rows in the slice colours, whatever Flip is set to.
  const rows = chartOf({}).data.slice(1).map((r) => r[0]), pal = CHART_PALETTES[chartOf({}).palette];
  is('the default data has rows', rows.length > 0);
  for (const flip of [false, true]) {
    const html = render({ chartType: 'Pie Chart', chartLegend: true, chartFlip: flip });
    const items = [...html.matchAll(/<li><span style="background-color:([^"]*)"><\/span>([^<]*)<\/li>/g)].map((m) => [m[1], m[2]]);
    is(`Pie legend with Flip ${flip ? 'on' : 'off'} names ${rows.join(', ')} (${items.map((i) => i[1]).join(', ')})`, items.length === rows.length && items.every(([, t], n) => t === rows[n]));
    is(`Pie legend with Flip ${flip ? 'on' : 'off'} is in the slice colours`, items.length > 0 && items.every(([c], n) => c === pal[n % pal.length]));
  }

  // A Pie whose only row above 0 is A draws A's whole disc in the first colour; rows of 0 or below draw no slice.
  for (const data of [[['', 'v'], ['A', '5'], ['B', '0']], [['', 'v'], ['A', '5'], ['B', '-3']]]) {
    const svg = render({ chartType: 'Pie Chart', chartData: data }).match(/<svg[^>]*>(.*?)<\/svg>/s)?.[1] ?? '';
    const marks = [...svg.matchAll(/<(circle|path) [^>]*fill="([^"]*)"/g)];
    is(`Pie ${JSON.stringify(data.slice(1))} draws one disc in ${pal[0]} (${marks.map((m) => `${m[1]} ${m[2]}`).join(', ')})`, marks.length === 1 && marks[0][1] === 'circle' && marks[0][2] === pal[0]);
  }

  // An emptied Import/Export box stores no rows; the Chart still renders.
  for (const type of ['Bar Chart', 'Line Chart', 'Pie Chart']) {
    let ok = true;
    try { render({ chartType: type, chartData: [] }); } catch { ok = false; }
    is(`${type} with no rows renders`, ok);
  }

  // Import/Export: a comma, a quote or edge spaces in a cell come back whole; the default data's CSV is plain.
  const d = [['Label', 'Population'], ['Washington, D.C.', '5'], ['x, y', '1'], ['He said "hi"', '2'], [' padded ', '3']];
  is(`parseCsv(chartCsv(d)) keeps every cell (${JSON.stringify(parseCsv(chartCsv(d)))})`, JSON.stringify(parseCsv(chartCsv(d))) === JSON.stringify(d));
  is('the default data\'s CSV is unquoted', chartCsv(chartOf({}).data) === 'Label,Population\nNew York,150\nLas Vegas,250\nSan Francisco,150');
  // Proof that the round trip comparison can fail: a bare comma split loses the cell.
  is('a bare comma split would fail the round trip', JSON.stringify(chartCsv(d).split('\n').map((l) => l.split(','))) !== JSON.stringify(d));

  parentPort.postMessage({ fails, total, lines });
}
