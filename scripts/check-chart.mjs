// The Chart block in plain Node: a Line Chart's value axis ends (rows 30 and 120, 3 and 12 once
// looped forever), a Pie's legend names its slices in their colours with Flip off and on, an
// emptied Import/Export box still renders, and a cell holding a comma or a quote survives
// Import/Export (parseCsv of chartCsv), a donut Pie draws ring bands, Show Values writes each mark's value (or only the
// picked ones: Values Last, Highest and lowest, Highest), Value prefix and
// suffix go on every number a visitor reads, and a Line Chart's
// Line, Points and Fill rows draw steps, a monotone curve, hidden points and a shaded area, and X and Y Axis Titles sit along
// their axes, Axis Start and Axis End set the value axis, a Goal draws its dashed line, and a series takes its own colour. The renders run in a worker, so an axis that never ends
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

  // A Line Chart whose values are all -5 draws inside its plot: every point between 16.5 and 200.5.
  const negCy = [...render({ chartType: 'Line Chart', chartData: [['Label', 'A'], ['a', '-5'], ['b', '-5']] }).matchAll(/<circle [^>]*cy="([^"]*)"/g)].map((m) => Number(m[1]));
  is(`Line Chart with rows -5 and -5 draws inside its plot (cy ${negCy.join(', ')})`, negCy.length === 2 && negCy.every((y) => y >= 16.5 && y <= 200.5));

  // A Bar Chart's value axis follows the frozen refit (CAP-T12BARAXIS2-PREDICTED.json): values 100 to 300 tick 0 to 300 by 50
  // upright and flipped, each label 5 under its place on the plot (184 to 16).
  const flip2 = [['', 'Population', 'Bb'], ['New York', '150', '200'], ['Las Vegas', '250', '100'], ['San Francisco', '150', '300']];
  for (const [flip, want] of [[false, [0, 50, 100, 150, 200, 250, 300]], [true, [0, 50, 100, 150, 200, 250, 300]]]) {
    const html = render({ chartType: 'Bar Chart', chartFlip: flip, chartData: flip2 });
    const got = [...html.matchAll(/y="([^"]*)" text-anchor="end" class="fe-chart-text">([^<]*)</g)].map((m) => [Number(m[2]), Number(m[1])]);
    const top = want.at(-1), at = (t) => 184 - (168 * t) / top + 5;
    is(`${flip ? 'flipped' : 'upright'} Bar Chart ticks ${want.join(', ')} (${got.map((g) => g[0]).join(', ')})`, JSON.stringify(got.map((g) => g[0])) === JSON.stringify(want));
    is(`${flip ? 'flipped' : 'upright'} Bar Chart tick labels sit at their places (${got.map((g) => g[1]).join(', ')})`, got.length === want.length && got.every(([t, yy]) => Math.abs(yy - at(t)) < 1e-6));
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

  // Hover: each bar, point and slice holds a <title> with its row's label, its series' name when there are two or more, and its value.
  const two = [['Label', '2024', '2025'], ['New York', '150', '160'], ['Las Vegas', '250', '90']];
  const tips = (html, tag) => [...html.matchAll(new RegExp(`<${tag} [^>]*>\\s*<title>([^<]*)</title>`, 'g'))].map((m) => m[1]);
  const barTips = tips(render({ chartType: 'Bar Chart', chartData: two }), 'rect');
  is(`two-series Bar Chart's first bar says New York, 2024: 150 (${barTips[0]})`, barTips[0] === 'New York, 2024: 150');
  is(`two-series Bar Chart's bars all have a title (${barTips.join(' | ')})`, barTips.length === 4 && barTips[3] === 'Las Vegas, 2025: 90');
  const flipTips = tips(render({ chartType: 'Bar Chart', chartData: two, chartFlip: true }), 'rect');
  is(`flipped Bar Chart's second bar is Las Vegas in 2024 (${flipTips[1]})`, flipTips[1] === 'Las Vegas, 2024: 250');
  const pointTips = tips(render({ chartType: 'Line Chart', chartData: two }), 'circle');
  is(`Line Chart's points say their row, series and value (${pointTips.join(' | ')})`, pointTips.length === 4 && pointTips[1] === 'Las Vegas, 2024: 250');
  const sliceTips = tips(render({ chartType: 'Pie Chart' }), 'path');
  // A slice's words name its share of the disc: 150 of 550 is 27%; 250 is 45.45%, the largest remainder, so 46% and the three add up to 100.
  is(`Pie's first slice says New York: 150 (27%) (${sliceTips.join(' | ')})`, sliceTips.length === rows.length && sliceTips[0] === 'New York: 150 (27%)' && sliceTips[1] === 'Las Vegas: 250 (46%)');
  const pieName = render({ chartType: 'Pie Chart' }).match(/class="fe-chart-plot"[^>]*aria-label="([^"]*)"/)?.[1];
  is(`Pie's plot says each share (${pieName})`, pieName === 'Pie Chart: New York 150 (27%), Las Vegas 250 (46%), San Francisco 150 (27%)');
  const wholeTips = tips(render({ chartType: 'Pie Chart', chartData: [['', 'v'], ['A', '5'], ['B', '0']] }), 'circle');
  is(`a lone Pie slice's disc says A: 5 (100%) (${wholeTips[0]})`, wholeTips[0] === 'A: 5 (100%)');

  // Big numbers: the axis shortens them (1.5M, never six zeros) and each bar's words write them in full with separators;
  // small values keep their ticks and words; the two formats on their own.
  const { fullNumber, shortNumber } = await import('../app/src/chart-numbers.js');
  const axisTexts = (html) => [...html.matchAll(/text-anchor="end" class="fe-chart-text">([^<]*)</g)].map((m) => m[1]);
  const bigHtml = render({ chartType: 'Bar Chart', chartData: [['Label', 'People'], ['One', '1500000'], ['Two', '2500000']] });
  const bigAxis = axisTexts(bigHtml), bigTips = tips(bigHtml, 'rect');
  is(`a Bar Chart of millions shortens its axis (${bigAxis.join(', ')})`, bigAxis.some((t) => t === '1M' || t === '1.5M') && !bigAxis.some((t) => /000000/.test(t)));
  is(`a Bar Chart of millions writes each bar in full (${bigTips.join(' | ')})`, bigTips[0] === 'One: 1,500,000' && bigTips[1] === 'Two: 2,500,000');
  const smallHtml = render({ chartType: 'Bar Chart', chartData: [['Label', 'People'], ['One', '150'], ['Two', '250']] });
  is(`a Bar Chart of 150 and 250 ticks by the frozen rule (${axisTexts(smallHtml).join(', ')})`, axisTexts(smallHtml).join(',') === '0,50,100,150,200,250,300');
  is(`a Bar Chart of 150 and 250 says its values as typed (${tips(smallHtml, 'rect').join(' | ')})`, tips(smallHtml, 'rect').join('|') === 'One: 150|Two: 250');
  is(`shortNumber(1500) is 1.5K (${shortNumber(1500)})`, shortNumber(1500) === '1.5K');
  is(`fullNumber(2.75) is 2.75 (${fullNumber(2.75)})`, fullNumber(2.75) === '2.75');

  // An emptied Import/Export box stores no rows; the Chart still renders.
  for (const type of ['Bar Chart', 'Line Chart', 'Pie Chart']) {
    let ok = true;
    try { render({ chartType: type, chartData: [] }); } catch { ok = false; }
    is(`${type} with no rows renders`, ok);
  }

  // donut: with a hole each slice is a band of two arcs, radii 100 and 50 for hole 0.5; a lone slice is a full ring with no
  // line to the centre; no hole draws exactly as before; a Pie Chart with Donut on has no point at the centre, 229.5 114.5.
  const { pieSlices } = await import('../app/src/pie-slices.js');
  const radii = (d) => [...d.matchAll(/A([\d.]+) /g)].map((m) => Number(m[1]));
  const band = pieSlices([150, 400], 0.5);
  is(`donut: each slice of pieSlices([150, 400], 0.5) holds arcs of radii 100 and 50 (${band.map((s) => radii(s.d).join('/')).join(', ')})`, band.length === 2 && band.every((s) => radii(s.d).join(',') === '100,50'));
  const ring = pieSlices([1], 0.5)[0].d;
  is(`donut: pieSlices([1], 0.5) is a full ring with no line to the centre (${ring})`, radii(ring).join(',') === '100,100,50,50' && !/L/.test(ring) && !ring.includes('229.5 114.5'));
  // The drawing before the hole, kept here as it was, so no hole must match it to the character.
  const old = (vs) => {
    const sum = vs.reduce((t, v) => t + (v > 0 ? v : 0), 0), p = (t) => `${229.5 + 100 * Math.cos(t)} ${114.5 + 100 * Math.sin(t)}`;
    let a = -Math.PI / 2;
    return vs.map((v) => { const a1 = a + (2 * Math.PI * v) / sum, d = `M229.5 114.5L${p(a)}A100 100 0 ${a1 - a > Math.PI ? 1 : 0} 1 ${p(a1)}Z`; a = a1; return { d, share: Math.round((100 * v) / sum) }; });
  };
  is('donut: pieSlices([150, 400]) with no hole draws as before', JSON.stringify(pieSlices([150, 400])) === JSON.stringify(old([150, 400])));
  const donutSvg = render({ chartType: 'Pie Chart', chartDonut: true }).match(/<svg[^>]*>(.*?)<\/svg>/s)?.[0] ?? '';
  const ds = [...donutSvg.matchAll(/<path d="([^"]*)"/g)].map((m) => m[1]);
  is(`donut: a Pie Chart with Donut on draws ${rows.length} ring slices and no point at 229.5 114.5`, ds.length === rows.length && ds.every((d) => !d.includes('229.5 114.5')) && /data-hole="0.5"/.test(donutSvg));
  const loneDonut = render({ chartType: 'Pie Chart', chartDonut: true, chartData: [['', 'v'], ['A', '5']] });
  is('donut: a lone slice with Donut on is a ring path, not a disc', !/<circle /.test(loneDonut) && /class="fe-chart-slice"/.test(loneDonut));
  // donut middle: the hole writes the rows' total and Total under it; no hole or a total of 0 writes nothing (pie-center.js).
  const { centerMarks, centerWords } = await import('../app/src/pie-center.js');
  const mid = centerMarks({ type: 'Pie Chart', hole: 0.5 }, [150, 400]), midTexts = [...mid.matchAll(/<text x="([^"]*)"[^>]*>([^<]*)<\/text>/g)].map((m) => [m[1], m[2]]);
  is(`donut middle: centerMarks of 150 and 400 with hole 0.5 reads 550 at x 229.5 and Total (${JSON.stringify(midTexts)})`, midTexts.some(([x, t]) => x === '229.5' && t === '550') && midTexts.some(([, t]) => t === 'Total'));
  is('donut middle: no hole writes nothing', centerMarks({ type: 'Pie Chart', hole: 0 }, [150, 400]) === '');
  is('donut middle: a total of 0 writes nothing', centerMarks({ type: 'Pie Chart', hole: 0.5 }, [0, 0]) === '');
  is(`donut middle: centerWords('New York', 150, 27) is 'New York 150, 27%' (${centerWords('New York', 150, 27)})`, centerWords('New York', 150, 27) === 'New York 150, 27%');
  const midSvg = render({ chartType: 'Pie Chart', chartDonut: true, chartData: [['', 'v'], ['A', '1500'], ['B', '500']] });
  is('donut middle: a donut Pie of 1500 and 500 writes 2K in its middle', /<g class="fe-chart-center"[^>]*><text x="229\.5"[^>]*>2K<\/text>/.test(midSvg));

  // show values: Show Values writes each bar's value on it; off, the chart is drawn as before; a Pie writes each slice's share.
  const valueTexts = (html) => [...html.matchAll(/<text [^>]*class="fe-chart-value"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  const valuesOn = render({ chartType: 'Bar Chart', chartValues: true }), valuesOff = render({ chartType: 'Bar Chart', chartValues: false });
  is(`show values: the default Bar Chart writes 150, 250, 150 (${valueTexts(valuesOn).join(', ')})`, valueTexts(valuesOn).join(',') === '150,250,150');
  is(`show values: off writes none and draws as before (${valueTexts(valuesOff).length})`, valueTexts(valuesOff).length === 0 && valuesOff === render({ chartType: 'Bar Chart' }) && valuesOn.replace(/<text [^>]*class="fe-chart-value"[^>]*>[^<]*<\/text>/g, '') === valuesOff);
  const pieValueTexts = valueTexts(render({ chartType: 'Pie Chart', chartValues: true, chartData: [['', 'v'], ['A', '150'], ['B', '400']] }));
  is(`show values: a Pie of 150 and 400 writes 27% and 73% (${pieValueTexts.join(', ')})`, pieValueTexts.join(',') === '27%,73%');
  const lineValueTexts = valueTexts(render({ chartType: 'Line Chart', chartValues: true, chartData: [['Label', 'A'], ['a', '1500'], ['b', '250']] }));
  is(`show values: a Line Chart writes 1.5K and 250 (${lineValueTexts.join(', ')})`, lineValueTexts.join(',') === '1.5K,250');

  // values pick (chart-values-which.js): Values All, Last, Highest and lowest or Highest keeps only those marks' labels, ties
  // all; a Pie lists All and Highest, and a Last stored on it writes every share.
  const { pickedMarks } = await import('../app/src/chart-values-which.js');
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  is(`values pick: pickedMarks([5, 9, 2, 9], 'last') is [3] (${pickedMarks([5, 9, 2, 9], 'last')})`, same(pickedMarks([5, 9, 2, 9], 'last'), [3]));
  is(`values pick: pickedMarks([5, 9, 2, 9], 'extremes') is [1, 2, 3] (${pickedMarks([5, 9, 2, 9], 'extremes')})`, same(pickedMarks([5, 9, 2, 9], 'extremes'), [1, 2, 3]));
  is(`values pick: pickedMarks([5, 9, 2, 9], 'highest') is [1, 3] (${pickedMarks([5, 9, 2, 9], 'highest')})`, same(pickedMarks([5, 9, 2, 9], 'highest'), [1, 3]));
  is(`values pick: pickedMarks([5, 9, 2], 'all') is [0, 1, 2] (${pickedMarks([5, 9, 2], 'all')})`, same(pickedMarks([5, 9, 2], 'all'), [0, 1, 2]));
  is(`values pick: pickedMarks([], 'last') is [] (${pickedMarks([], 'last')})`, same(pickedMarks([], 'last'), []));
  const twoLines = [['Label', 'A', 'B'], ['a', '1500', '10'], ['b', '250', '30'], ['c', '400', '20']];
  const lastTexts = valueTexts(render({ chartType: 'Line Chart', chartValues: true, chartValuesWhich: 'Last', chartData: twoLines }));
  is(`values pick: a Line Chart with Values Last writes each series' last, 400 and 20 (${lastTexts.join(', ')})`, lastTexts.join(',') === '400,20');
  const extHtml = render({ chartType: 'Bar Chart', chartValues: true, chartValuesWhich: 'Highest and lowest', chartData: twoLines });
  is(`values pick: a Bar Chart with Highest and lowest writes 1.5K, 10, 250, 30 (${valueTexts(extHtml).join(', ')})`, valueTexts(extHtml).join(',') === '1.5K,10,250,30');
  const pieHigh = valueTexts(render({ chartType: 'Pie Chart', chartValues: true, chartValuesWhich: 'Highest', chartData: [['', 'v'], ['A', '150'], ['B', '400']] }));
  const pieLast = valueTexts(render({ chartType: 'Pie Chart', chartValues: true, chartValuesWhich: 'Last', chartData: [['', 'v'], ['A', '150'], ['B', '400']] }));
  is(`values pick: a Pie with Highest writes 73% alone, with Last both shares (${pieHigh.join(', ')}; ${pieLast.join(', ')})`, pieHigh.join(',') === '73%' && pieLast.join(',') === '27%,73%');

  // value unit (chart-units.js): Value prefix $ goes on every axis tick, the marks' words, the plot's name and the table's
  // value cells, while data-rows (Download CSV, Copy table) keeps the bare numbers; a suffix % follows Show Values and the
  // words; a typed '<b>' is escaped; more than 6 characters are cut to 6; empty boxes draw as before.
  const unitData = [['Label', 'A'], ['a', '1500'], ['b', '3000']];
  const tickTexts = (html) => [...html.matchAll(/text-anchor="end" class="fe-chart-text">([^<]*)</g)].map((m) => m[1]);
  const dollar = render({ chartType: 'Bar Chart', chartPrefix: '$', chartData: unitData }), bare = render({ chartType: 'Bar Chart', chartData: unitData });
  is(`value unit: prefix $ writes ticks $0 to $4K (${tickTexts(dollar).join(', ')})`, tickTexts(dollar).includes('$3K') && !tickTexts(dollar).includes('3K') && tickTexts(dollar).every((t) => t.startsWith('$')));
  is('value unit: prefix $ goes on the marks\' words, the plot\'s name and the table cells; data-rows stays bare', dollar.includes('<title>a: $1,500</title>') && /aria-label="Bar Chart: a \$1,500, b \$3,000"/.test(dollar) && dollar.includes('<td>$1,500</td>') && dollar.includes('&quot;1500&quot;') && !dollar.includes('&quot;$1500&quot;'));
  const pct = render({ chartType: 'Bar Chart', chartSuffix: '%', chartValues: true, chartData: unitData });
  is(`value unit: suffix % with Show Values writes 1.5K% and 3K%, and the words 1,500% (${valueTexts(pct).join(', ')})`, valueTexts(pct).join(',') === '1.5K%,3K%' && pct.includes('<title>a: 1,500%</title>'));
  const pieUnit = render({ chartType: 'Pie Chart', chartPrefix: '$', chartValues: true, chartData: [['', 'v'], ['A', '150'], ['B', '400']] });
  is('value unit: a Pie keeps its shares and puts $ on the value', valueTexts(pieUnit).join(',') === '27%,73%' && pieUnit.includes('<title>A: $150 (27%)</title>') && pieUnit.includes('data-w="$150"'));
  const tagged = render({ chartType: 'Bar Chart', chartPrefix: '<b>', chartData: unitData });
  is('value unit: a typed <b> is escaped, never markup', tagged.split('<b>').length === bare.split('<b>').length && tickTexts(tagged).includes('&lt;b&gt;3K'));
  is(`value unit: more than 6 characters are cut to 6 (${chartOf({ chartPrefix: 'ABCDEFGH' }).prefix})`, chartOf({ chartPrefix: 'ABCDEFGH' }).prefix === 'ABCDEF');
  is(`value unit: empty boxes draw as before (${tickTexts(bare).join(', ')})`, render({ chartType: 'Bar Chart', chartPrefix: '', chartSuffix: '', chartData: unitData }) === bare && tickTexts(bare).includes('3K') && !tickTexts(bare).some((t) => t.includes('$')));

  // line style: Stepped holds each value to the next label; Curved is C commands through every point that never pass above
  // or below their ends' values; Straight with Points on and Fill off draws as before (the old path, kept here as it was);
  // Fill shades under each line at 20 per cent; Points off keeps each point at r 0.
  const { linePath } = await import('../app/src/chart-line-style.js');
  const tri = [[0, 10], [1, 20], [2, 15]];
  is(`line style: stepped is M0 10H1V20H2V15 (${linePath(tri, 'stepped')})`, linePath(tri, 'stepped') === 'M0 10H1V20H2V15');
  const cv = linePath(tri, 'curved'), cs = [...cv.matchAll(/C([^C]*)/g)].map((m) => m[1].trim().split(' ').map(Number));
  is(`line style: curved holds C commands and every point (${cv})`, /^M0 10C/.test(cv) && cs.length === 2 && cs.map((c) => c.slice(4).join(' ')).join(',') === '1 20,2 15');
  is('line style: curved stays between each segment\'s values', cs.every((c, n) => [c[1], c[3]].every((v) => v >= Math.min(tri[n][1], tri[n + 1][1]) - 1e-9 && v <= Math.max(tri[n][1], tri[n + 1][1]) + 1e-9)));
  const oldLine = (P) => { const at = (n) => P[Math.max(0, Math.min(P.length - 1, n))], hand = (n, s) => (n === 0 || n === P.length - 1 ? P[n] : [P[n][0] + s * 0.2 * (at(n + 1)[0] - at(n - 1)[0]), P[n][1] + s * 0.2 * (at(n + 1)[1] - at(n - 1)[1])]); return P.map((p, n) => (n ? `C${hand(n - 1, 1).join(' ')} ${hand(n, -1).join(' ')} ${p.join(' ')}` : `M${p.join(' ')}`)).join(''); };
  const lineHtml = render({ chartType: 'Line Chart', chartData: two }), straightHtml = render({ chartType: 'Line Chart', chartData: two, chartLine: 'Straight', chartPoints: true, chartFill: false });
  const circles = (html) => [...html.matchAll(/<circle cx="([^"]*)" cy="([^"]*)" r="([^"]*)"[^>]*data-series="(\d+)"/g)].map((m) => [Number(m[1]), Number(m[2]), m[3], Number(m[4])]);
  const pathsOf = (html, cls) => [...html.matchAll(new RegExp(`<path d="([^"]*)"[^>]*class="${cls}"`, 'g'))].map((m) => m[1]);
  const wasPaths = [0, 1].map((k) => oldLine(circles(lineHtml).filter((c) => c[3] === k).map((c) => [c[0], c[1]])));
  is('line style: Straight, Points on, Fill off draws as before', straightHtml === lineHtml && JSON.stringify(pathsOf(lineHtml, 'fe-chart-line')) === JSON.stringify(wasPaths) && circles(lineHtml).every((c) => c[2] === '4') && !/fe-chart-area/.test(lineHtml));
  const fillHtml = render({ chartType: 'Line Chart', chartData: two, chartLine: 'Curved', chartFill: true });
  is(`line style: Fill on holds a path with fill-opacity 0.2 for each series (${pathsOf(fillHtml, 'fe-chart-area').length})`, (fillHtml.match(/<path [^>]*fill-opacity="0.2"[^>]*class="fe-chart-area"/g) || []).length === 2 && pathsOf(fillHtml, 'fe-chart-area').every((d) => /V200.5H48.5Z$/.test(d)));
  is('line style: Points off keeps every point at r 0', circles(render({ chartType: 'Line Chart', chartData: two, chartPoints: false })).every((c) => c[2] === '0'));

  // axis titles: the default Bar Chart with X Axis Title City and Y Axis Title People writes City under its band labels and
  // People turned up the left; the plot shrinks so the labels move with it; empty titles draw as before; a Pie ignores both.
  const titled = render({ chartXTitle: 'City', chartYTitle: 'People' }), plain = render({});
  const xT = titled.match(/<text x="([^"]*)" y="([^"]*)" text-anchor="middle" class="fe-chart-axis-title" data-axis="x">City<\/text>/);
  const bandYs = [...titled.matchAll(/y="([^"]*)" text-anchor="(?:middle|end)" class="fe-chart-text fe-chart-category">/g)].map((m) => Number(m[1]));
  const baseY = Number(titled.match(/class="fe-chart-rule fe-chart-axis" style="left:[^;]*;top:calc\(([\d.-]+) \*/)?.[1]);
  is(`axis titles: City sits below the baseline (${baseY}) and the band labels (${bandYs.join(', ')}) at y ${xT?.[2]}`, !!xT && bandYs.length > 0 && Number(xT[2]) > baseY && bandYs.every((v) => Number(xT[2]) > v) && Number(xT[2]) < 229);
  is('axis titles: People is turned with rotate(-90)', /<text transform="translate\([\d.]+ [\d.]+\) rotate\(-90\)" text-anchor="middle" class="fe-chart-axis-title" data-axis="y">People<\/text>/.test(titled));
  const tickX = (html) => Number(html.match(/<text x="([^"]*)" y="[^"]*" text-anchor="end" class="fe-chart-text">/)?.[1]);
  is(`axis titles: the value labels move right to make room (${tickX(plain)} to ${tickX(titled)})`, tickX(titled) > tickX(plain));
  is('axis titles: the plot names them', /aria-label="Bar Chart, X axis City, Y axis People: /.test(titled));
  is('axis titles: empty titles draw exactly as before', render({ chartXTitle: '', chartYTitle: '' }) === plain && !/fe-chart-axis-title/.test(plain));
  const pieTitled = render({ chartType: 'Pie Chart', chartXTitle: 'City', chartYTitle: 'People' });
  is('axis titles: a Pie Chart ignores them', pieTitled === render({ chartType: 'Pie Chart' }) && !/City|People/.test(pieTitled));

  // Axis Start and Axis End (chart-y-range.js): a typed start under the values is kept, empty both is the Line Chart's own axis,
  // a start over the lowest value moves down to it with a note, and a Bar Chart with Axis Start 90 draws from 90.
  const { axisRange } = await import('../app/src/chart-y-range.js');
  const lineOwn = (vals) => { const t = [...render({ chartType: 'Line Chart', chartData: [['Label', 'A'], ...vals.map((v, n) => [`r${n}`, String(v)])] }).matchAll(/text-anchor="end" class="fe-chart-text">([^<]*)</g)].map((m) => Number(m[1])); return [t[0], t.at(-1), +(t[1] - t[0]).toPrecision(12)]; };
  const r90 = axisRange([95, 97, 100], 90, ''), rAuto = axisRange([95, 97, 100], '', ''), r98 = axisRange([95, 100], 98, '');
  is(`axis range: start 90 over 95 to 100 gives [90, 100, 2] (${JSON.stringify(r90)})`, JSON.stringify(r90) === '[90,100,2]' && !r90.notes.start);
  is(`axis range: both empty is the Line Chart's own axis (${JSON.stringify(rAuto)}, ${JSON.stringify(lineOwn([95, 97, 100]))})`, JSON.stringify(rAuto) === JSON.stringify(lineOwn([95, 97, 100])));
  is(`axis range: start 98 over 95 and 100 gives [95, 100, 1], 'Lowest value is 95' (${JSON.stringify(r98)} ${r98.notes.start})`, JSON.stringify(r98) === '[95,100,1]' && r98.notes.start === 'Lowest value is 95');
  const at90 = render({ chartAxisStart: '90' }), ticks90 = [...at90.matchAll(/text-anchor="end" class="fe-chart-text">([^<]*)</g)].map((m) => m[1]);
  const barBottoms = [...at90.matchAll(/<rect x="[^"]*" y="([^"]*)" width="[^"]*" height="([^"]*)"[^>]*class="fe-chart-bar"/g)].map((m) => +(Number(m[1]) + Number(m[2])).toFixed(3));
  is(`axis range: a Bar Chart with Axis Start 90 draws its first tick 90 (${ticks90.join(', ')}) and its bars from the baseline (${barBottoms.join(', ')})`, ticks90[0] === '90' && barBottoms.length === 3 && barBottoms.every((v) => v === barBottoms[0]));
  is('axis range: empty fields draw a Bar Chart as before', render({ chartAxisStart: '', chartAxisEnd: '' }) === plain);

  // Import/Export: a comma, a quote or edge spaces in a cell come back whole; the default data's CSV is plain.
  const d = [['Label', 'Population'], ['Washington, D.C.', '5'], ['x, y', '1'], ['He said "hi"', '2'], [' padded ', '3']];
  is(`parseCsv(chartCsv(d)) keeps every cell (${JSON.stringify(parseCsv(chartCsv(d)))})`, JSON.stringify(parseCsv(chartCsv(d))) === JSON.stringify(d));
  is('the default data\'s CSV is unquoted', chartCsv(chartOf({}).data) === 'Label,Population\nNew York,150\nLas Vegas,250\nSan Francisco,150');
  // Proof that the round trip comparison can fail: a bare comma split loses the cell.
  is('a bare comma split would fail the round trip', JSON.stringify(chartCsv(d).split('\n').map((l) => l.split(','))) !== JSON.stringify(d));

  // Import tables (chart-import-tables.js): a Markdown table, an HTML table, a semicolon CSV; plain CSV keeps its reader.
  const { tableKindOf, readMarkdownTable, readHtmlTable, readDelimited } = await import('../app/src/chart-import-tables.js');
  const j = JSON.stringify, md = readMarkdownTable('| City | Sales |\n|:--|--:|\n| Oslo | 12 |');
  is(`import: readMarkdownTable gives [['City', 'Sales'], ['Oslo', '12']] (${j(md)})`, j(md) === j([['City', 'Sales'], ['Oslo', '12']]));
  const ht = readHtmlTable('<table><tr><th>A</th><th>B</th></tr><tr><td><b>x</b></td><td>3</td></tr></table>');
  is(`import: readHtmlTable gives [['A', 'B'], ['x', '3']] (${j(ht)})`, j(ht) === j([['A', 'B'], ['x', '3']]));
  const span = readHtmlTable('<table><tr><td colspan="2">Q &amp; A</td></tr><tr><td>1</td><td>2</td><td>3</td></tr></table>');
  is(`import: a colspan cell repeats and a short row is padded (${j(span)})`, j(span) === j([['Q & A', 'Q & A', ''], ['1', '2', '3']]));
  is(`import: tableKindOf('a;b\\n1;2') is 'semicolon' (${tableKindOf('a;b\n1;2')})`, tableKindOf('a;b\n1;2') === 'semicolon');
  is(`import: readDelimited('a;b\\n1;2', ';') gives [['a', 'b'], ['1', '2']] (${j(readDelimited('a;b\n1;2', ';'))})`, j(readDelimited('a;b\n1;2', ';')) === j([['a', 'b'], ['1', '2']]));
  is(`import: tableKindOf('a,b\\n1,2') is 'csv' (${tableKindOf('a,b\n1,2')})`, tableKindOf('a,b\n1,2') === 'csv');
  is(`import: parseCsv reads a Markdown table and a tab block (${j(parseCsv('| City | Sales |\n|---|---|\n| Oslo | 12 |'))})`, j(parseCsv('| City | Sales |\n|---|---|\n| Oslo | 12 |')) === j(md) && j(parseCsv('a\tb\n1\t2')) === j([['a', 'b'], ['1', '2']]));

  // Chart Data cells read as people write numbers (chart-cell-numbers.js): money, per cents, thousands, k and M, brackets.
  const { readNumber, unitOf: cellUnitOf, cleanData } = await import('../app/src/chart-cell-numbers.js');
  for (const [text, comma, want] of [['$1,200', false, 1200], ['1.200,50', true, 1200.5], ['45%', false, 45], ['£3.5k', false, 3500], ['(30)', false, -30], ['n/a', false, null], ['12 €', false, 12], ['1 200', false, 1200], ['2M', false, 2000000], ['-$12', false, -12], ['', false, null]]) {
    is(`numbers: readNumber(${j(text)}${comma ? ', true' : ''}) is ${want} (${readNumber(text, comma)})`, readNumber(text, comma) === want);
  }
  is(`numbers: unitOf('$12') is { prefix: '$' } (${j(cellUnitOf('$12'))})`, j(cellUnitOf('$12')) === j({ prefix: '$' }));
  is(`numbers: unitOf('45%') is { suffix: '%' } (${j(cellUnitOf('45%'))})`, j(cellUnitOf('45%')) === j({ suffix: '%' }));
  is(`numbers: unitOf('12') is null (${j(cellUnitOf('12'))})`, cellUnitOf('12') === null);
  const cleaned = cleanData([['', 'A'], ['x', '$1,200']]);
  is(`numbers: cleanData([['', 'A'], ['x', '$1,200']]) gives [['', 'A'], ['x', '1200']] (${j(cleaned)})`, j(cleaned) === j([['', 'A'], ['x', '1200']]));
  const cleanKept = cleanData([['$', 'B'], ['$5', '1.50'], ['y', 'n/a'], ['z', '']]);
  is(`numbers: cleanData keeps the header, the labels, a plain number, text and an empty cell (${j(cleanKept)})`, j(cleanKept) === j([['$', 'B'], ['$5', '1.50'], ['y', 'n/a'], ['z', '']]));
  is(`numbers: parseCsv stores '$1,200' as 1200 (${j(parseCsv('City,Sales\nOslo,"$1,200"'))})`, j(parseCsv('City,Sales\nOslo,"$1,200"')) === j([['City', 'Sales'], ['Oslo', '1200']]));

  // Chart Data's totals line (chart-stats.js): a cell that is no number is left out and counted, an empty one left out.
  const { seriesStats, statsHtml } = await import('../app/src/chart-stats.js');
  const st = seriesStats([['', 'A', 'B'], ['x', '10', 'n/a'], ['y', '30', '4']]);
  is(`totals: seriesStats of 10, 30 and n/a, 4 (${JSON.stringify(st)})`, JSON.stringify(st) === JSON.stringify([{ total: 40, average: 20, low: 10, high: 30, bad: 0, median: 20, change: { pct: 200, dir: 'up' } }, { total: 4, average: 4, low: 4, high: 4, bad: 1, median: 4, change: null }]));
  const none = seriesStats([['', 'A'], ['x', '']]);
  is(`totals: a series with no numbers has total 0 and no average (${JSON.stringify(none)})`, none.length === 1 && none[0].total === 0 && none[0].average == null);
  const sh = statsHtml(st);
  is('totals: statsHtml names the group and holds 20 and 1 not a number', /aria-label="Series totals"/.test(sh) && /Average 20</.test(sh) && sh.includes('1 not a number'));
  is('totals: long values are shortened as the axis does, others written whole', /Total 1,250</.test(statsHtml(seriesStats([['', 'A'], ['x', '1250'], ['y', '0']]))) && /Total 15K</.test(statsHtml(seriesStats([['', 'A'], ['x', '15000'], ['y', '0']]))));
  // stats median change (chart-stats-more.js): the middle value or the mean of the two middle ones; the last row against the
  // first in whole per cent, null when the first is 0; empty cells left out.
  const { medianOf: smcMedian, changeOf: smcChange } = await import('../app/src/chart-stats-more.js');
  is(`stats median change: medianOf([3, 1, 2]) is 2 (${j(smcMedian([3, 1, 2]))})`, smcMedian([3, 1, 2]) === 2);
  is(`stats median change: medianOf([4, 1, 3, 2]) is 2.5 (${j(smcMedian([4, 1, 3, 2]))})`, smcMedian([4, 1, 3, 2]) === 2.5);
  is(`stats median change: changeOf([50, 60, 62]) is +24 up (${j(smcChange([50, 60, 62]))})`, j(smcChange([50, 60, 62])) === j({ pct: 24, dir: 'up' }));
  is(`stats median change: changeOf([100, 92]) is -8 down (${j(smcChange([100, 92]))})`, j(smcChange([100, 92])) === j({ pct: -8, dir: 'down' }));
  is(`stats median change: changeOf([0, 5]) is null (${j(smcChange([0, 5]))})`, smcChange([0, 5]) === null);
  const smcStats = seriesStats([['', 'Sales'], ['Jan', '50'], ['Feb', ''], ['Mar', '62']]);
  is(`stats median change: seriesStats of 50, empty, 62 gives median 56 and change 24 (${j(smcStats)})`, smcStats[0].median === 56 && smcStats[0].change?.pct === 24);
  const smcHtml = statsHtml(seriesStats([['', 'Sales'], ['Jan', '50'], ['Feb', '60'], ['Mar', '62']]));
  is(`stats median change: the line of 50, 60, 62 reads Median 60 and Change +24% (${smcHtml})`, /Median 60</.test(smcHtml) && /Change <span aria-hidden="true">▲<\/span> \+24%</.test(smcHtml));
  is('stats median change: a fall reads −8% with a down arrow', /Change <span aria-hidden="true">▼<\/span> −8%</.test(statsHtml(seriesStats([['', 'A'], ['x', '100'], ['y', '92']]))));
  // A block of cells in the data grid (chart-range.js): copied as tab-separated lines, emptied in place, corners in any order.
  const { rangeOf, rangeTsv, clearRange } = await import('../app/src/chart-range.js');
  const grid = [['', 'A', 'B'], ['x', '1', '2'], ['y', '3', '4']], gridWas = JSON.stringify(grid);
  is(`range: rangeTsv of [1,1] to [2,2] is '1\\t2\\n3\\t4' (${JSON.stringify(rangeTsv(grid, rangeOf([1, 1], [2, 2])))})`, rangeTsv(grid, rangeOf([1, 1], [2, 2])) === '1\t2\n3\t4');
  const cleared = clearRange(grid, rangeOf([1, 2], [2, 2]));
  is(`range: clearRange of [1,2] to [2,2] empties column B and keeps the header (${JSON.stringify(cleared)})`, JSON.stringify(cleared) === JSON.stringify([['', 'A', 'B'], ['x', '1', ''], ['y', '3', '']]) && JSON.stringify(grid) === gridWas);
  is('range: rangeOf([2, 2], [1, 1]) equals rangeOf([1, 1], [2, 2])', JSON.stringify(rangeOf([2, 2], [1, 1])) === JSON.stringify(rangeOf([1, 1], [2, 2])));
  is(`range: clearRange of the corner [0,0] leaves the data as it was (${JSON.stringify(clearRange(grid, rangeOf([0, 0], [0, 0])))})`, JSON.stringify(clearRange(grid, rangeOf([0, 0], [0, 0]))) === gridWas);

  // Fill in the data grid (chart-fill.js): a series goes on by its step, month names wrap, a label counts on; filled cells stay.
  const { continueSeries, fillDown, fillRight } = await import('../app/src/chart-fill.js');
  const series = (cells, n, want) => { const got = continueSeries(cells, n); is(`fill: continueSeries(${JSON.stringify(cells)}, ${n}) gives ${JSON.stringify(want)} (${JSON.stringify(got)})`, JSON.stringify(got) === JSON.stringify(want)); };
  series(['10', '20'], 3, ['30', '40', '50']);
  series(['7'], 2, ['7', '7']);
  series(['Nov', 'Dec'], 2, ['Jan', 'Feb']);
  series(['Q1', 'Q2'], 2, ['Q3', 'Q4']);
  series(['Week 9'], 1, ['Week 10']);
  series(['Saturday'], 2, ['Sunday', 'Monday']);
  series(['1', '2', '4'], 2, ['4', '4']);
  const fg = [['', 'S'], ['a', '10'], ['b', '20'], ['c', ''], ['d', '']], fgWas = JSON.stringify(fg), fd = fillDown(fg, 2, 1);
  is(`fill: fillDown at [2,1] fills column 1 with 30, 40 and keeps column 0 (${JSON.stringify(fd)})`, JSON.stringify(fd.map((row) => row[1])) === JSON.stringify(['S', '10', '20', '30', '40']) && JSON.stringify(fd.map((row) => row[0])) === JSON.stringify(fg.map((row) => row[0])) && JSON.stringify(fg) === fgWas);
  const kept = fillDown([['', 'S'], ['a', '10'], ['b', '20'], ['c', '99'], ['d', '']], 2, 1);
  is(`fill: a filled cell below is never overwritten (${JSON.stringify(kept.map((row) => row[1]))})`, JSON.stringify(kept.map((row) => row[1])) === JSON.stringify(['S', '10', '20', '99', '40']));
  const full = [['', 'S'], ['a', '1'], ['b', '2']];
  is('fill: nothing empty below gives the data back as it was', fillDown(full, 2, 1) === full);
  is(`fill: fillRight at [0,1] goes on along the header (${JSON.stringify(fillRight([['', 'Q1', '', ''], ['a', '1', '2', '3']], 0, 1)[0])})`, JSON.stringify(fillRight([['', 'Q1', '', ''], ['a', '1', '2', '3']], 0, 1)[0]) === JSON.stringify(['', 'Q1', 'Q2', 'Q3']));

  // change: a Line Chart's column label says each series' change from the column before (chart-change.js), the number
  // with plus or minus and its share; a change from 0 is the number alone, nothing before says nothing more.
  const { changeOf, changeWords, labelWithChanges } = await import('../app/src/chart-change.js');
  is(`change: changeOf(120, 150) is { by: 30, share: 25 } (${JSON.stringify(changeOf(120, 150))})`, JSON.stringify(changeOf(120, 150)) === '{"by":30,"share":25}');
  is(`change: changeOf(0, 50) is { by: 50, share: null } (${JSON.stringify(changeOf(0, 50))})`, JSON.stringify(changeOf(0, 50)) === '{"by":50,"share":null}');
  is(`change: changeOf(null, 5) is null (${JSON.stringify(changeOf(null, 5))})`, changeOf(null, 5) === null);
  is(`change: changeWords('A', 120, 150, String) is A 150 (+30, +25%) (${changeWords('A', 120, 150, String)})`, changeWords('A', 120, 150, String) === 'A 150 (+30, +25%)');
  is(`change: changeWords('B', 60, 50, String) is B 50 (-10, -17%) (${changeWords('B', 60, 50, String)})`, changeWords('B', 60, 50, String) === 'B 50 (-10, -17%)');
  const changeLabel = labelWithChanges('Two', [{ name: 'A', prev: 120, now: 150 }, { name: 'B', prev: 0, now: 50, since: 'One' }, { name: 'C', prev: null, now: 7 }], (n) => `$${fullNumber(n)}`);
  is(`change: labelWithChanges writes the unit, a change from 0 alone and nothing for a blank (${changeLabel})`, changeLabel === 'Two: A $150 (+$30, +25%), B $50 (+$50 since One), C $7');

  // csv drop: a .csv of labels and numbers dropped on a section is a Bar Chart with that data, other rows a Markdown table
  // (csv-drop.js); no rows is neither.
  const { tableKind, chartFromRows, markdownTable, tableFill } = await import('../app/src/csv-drop.js');
  const sales = [['City', 'Sales'], ['Oslo', '1,200'], ['Rome', '$900']], staff = [['Name', 'Role'], ['Ana', 'Chef']];
  const dropped = chartFromRows(sales, 'Sales.csv');
  is(`csv drop: tableKind of labels and numbers is chart (${tableKind(sales)})`, tableKind(sales) === 'chart');
  is(`csv drop: chartFromRows reads 1,200 and $900 as numbers (${JSON.stringify(dropped)})`, JSON.stringify(dropped.data) === JSON.stringify([['City', 'Sales'], ['Oslo', '1200'], ['Rome', '900']]) && dropped.type === 'Bar Chart' && dropped.title === 'Sales');
  is(`csv drop: tableKind of words is table (${tableKind(staff)})`, tableKind(staff) === 'table');
  is(`csv drop: markdownTable starts with its header (${JSON.stringify(markdownTable(staff))})`, markdownTable(staff).startsWith('| Name | Role |'));
  is(`csv drop: tableKind([]) is null (${tableKind([])})`, tableKind([]) === null);
  const chartFill = tableFill({ name: 'Sales.csv', type: 'text/csv' }, 'City,Sales\nOslo,"1,200"\nRome,$900\n').fill, chartBlock = {};
  chartFill?.(chartBlock);
  is(`csv drop: a dropped .csv fills a Chart block with its data (${chartFill?.kind} ${JSON.stringify(chartBlock)})`, chartFill?.kind === 'Chart' && JSON.stringify(chartBlock.chartData) === JSON.stringify(dropped.data) && chartBlock.chartTitle === 'Sales');
  is('csv drop: a file over 200 rows is refused', /over 200 rows/.test(tableFill({ name: 'Big.csv' }, Array.from({ length: 202 }, (_, n) => `r${n},${n}`).join('\n')).why || ''));

  // pinch: two fingers over a Line or Bar Chart zoom into the columns under them, at least two; a sideways drag pans
  // within the columns there are (chart-pinch.js).
  const { pinchColumns, panColumns } = await import('../app/src/chart-pinch.js');
  const pinched = pinchColumns({ x: 100 }, { x: 300 }, 12, { left: 0, width: 600 }), narrow = pinchColumns({ x: 10 }, { x: 20 }, 12, { left: 0, width: 600 });
  is(`pinch: fingers at 100 and 300 over 12 columns of 600 zoom to [2, 6] (${JSON.stringify(pinched)})`, JSON.stringify(pinched) === '[2,6]');
  is(`pinch: fingers in one column still zoom to at least 2 columns (${JSON.stringify(narrow)})`, narrow[1] - narrow[0] >= 1 && narrow[0] >= 0 && narrow[1] <= 11);
  is(`pinch: panColumns([2, 6], -100, 50, 12) is [4, 8] (${JSON.stringify(panColumns([2, 6], -100, 50, 12))})`, JSON.stringify(panColumns([2, 6], -100, 50, 12)) === '[4,8]');
  is(`pinch: panColumns([8, 11], -200, 50, 12) stays [8, 11] (${JSON.stringify(panColumns([8, 11], -200, 50, 12))})`, JSON.stringify(panColumns([8, 11], -200, 50, 12)) === '[8,11]');

  // trend: the Trend switch's least-squares line over the filled columns and its words (chart-trend.js); the tools' page
  // script carries all three, as the exported page has no modules.
  const { trendOf, trendLabel, drawTrend } = await import('../app/src/chart-trend.js');
  const { CHART_TOOLS_SCRIPT } = await import('../app/src/chart-tools.js');
  const t4 = trendOf([1, 2, 3, 4]), tGap = trendOf([10, null, 30]);
  is(`trend: trendOf([1, 2, 3, 4]) is { slope: 1, start: 1 } (${JSON.stringify(t4)})`, JSON.stringify(t4) === '{"slope":1,"start":1}');
  is(`trend: trendOf([10, null, 30]) rises 10 a column over the filled points (${JSON.stringify(tGap)})`, tGap?.slope === 10 && tGap?.start === 10);
  is(`trend: trendOf([5]) is null (${JSON.stringify(trendOf([5]))})`, trendOf([5]) === null && trendOf([null, null]) === null);
  is(`trend: trendLabel(12, String) is '+12 a column' (${trendLabel(12, String)})`, trendLabel(12, String) === '+12 a column');
  is(`trend: trendLabel(-2.5, String) is '-2.5 a column' (${trendLabel(-2.5, String)})`, trendLabel(-2.5, String) === '-2.5 a column');
  is('trend: the tools\' page script holds trendOf, trendLabel and drawTrend', [trendOf, trendLabel, drawTrend].every((f) => CHART_TOOLS_SCRIPT.includes(`function ${f.name}(`)) && CHART_TOOLS_SCRIPT.includes("['trend', 'Trend']"));

  // ahead: the Trend's forecast past the last column (chart-ahead.js): its values, its columns' names, and the page script
  // carries it.
  const { aheadValues, nextLabels } = await import('../app/src/chart-ahead.js');
  is(`ahead: aheadValues({ slope: 10, start: 100 }, 4, 3) is [140, 150, 160] (${j(aheadValues({ slope: 10, start: 100 }, 4, 3))})`, j(aheadValues({ slope: 10, start: 100 }, 4, 3)) === j([140, 150, 160]));
  is(`ahead: aheadValues(null, 4, 3) is [] (${j(aheadValues(null, 4, 3))})`, j(aheadValues(null, 4, 3)) === j([]));
  is(`ahead: nextLabels(['Jan', 'Feb', 'Mar'], 2) is ['Apr', 'May'] (${j(nextLabels(['Jan', 'Feb', 'Mar'], 2))})`, j(nextLabels(['Jan', 'Feb', 'Mar'], 2)) === j(['Apr', 'May']));
  is(`ahead: nextLabels(['Q1', 'Q2'], 1) is ['+1'] (${j(nextLabels(['Q1', 'Q2'], 1))})`, j(nextLabels(['Q1', 'Q2'], 1)) === j(['+1']));
  is('ahead: the tools\' page script holds aheadValues, nextLabels and drawAhead', ['aheadValues', 'nextLabels', 'drawAhead'].every((f) => CHART_TOOLS_SCRIPT.includes(`function ${f}(`)));

  // Insert and remove at the caret (chart-grid-insert.js): a row of 0s under or above a row, never above the header; a
  // series named Series n after or before a column; Cmd+Backspace keeps the Remove buttons' limits.
  const { insertRow, insertSeries, nextSeriesName, gridEditKey } = await import('../app/src/chart-grid-insert.js');
  const two2 = [['', 'A'], ['x', '1']], two2Was = JSON.stringify(two2);
  is(`insert: insertRow(data, 1, true) adds ['', '0'] under x (${j(insertRow(two2, 1, true))})`, j(insertRow(two2, 1, true)) === j([['', 'A'], ['x', '1'], ['', '0']]));
  is(`insert: insertSeries(data, 1, true) adds Series 2 of 0s (${j(insertSeries(two2, 1, true))})`, j(insertSeries(two2, 1, true)) === j([['', 'A', 'Series 2'], ['x', '1', '0']]));
  is(`insert: insertRow(data, 0, false) leaves the header first (${j(insertRow(two2, 0, false))})`, j(insertRow(two2, 0, false)) === j([['', 'A'], ['', '0'], ['x', '1']]));
  is(`insert: insertSeries(data, 0, false) leaves the label column first (${j(insertSeries(two2, 0, false))})`, j(insertSeries(two2, 0, false)) === j([['', 'Series 2', 'A'], ['x', '0', '1']]));
  is(`insert: nextSeriesName([['', 'Series 2', 'B']]) is 'Series 3' (${nextSeriesName([['', 'Series 2', 'B']])})`, nextSeriesName([['', 'Series 2', 'B']]) === 'Series 3');
  is('insert: the data given is left as it was', JSON.stringify(two2) === two2Was);
  const key = (k, mods = {}) => ({ key: k, metaKey: true, ...mods });
  const three = [['', 'A', 'B'], ['x', '1', '2'], ['y', '3', '4']];
  const ins = gridEditKey(key('Enter'), 1, 2, three), up = gridEditKey(key('Enter', { shiftKey: true }), 1, 2, three);
  is(`insert: Cmd+Enter in [1,2] adds a row at 2, caret in [2,1] (${j(ins)})`, ins?.at === '2,1' && j(ins.data[2]) === j(['', '0', '0']) && ins.data.length === 4);
  is(`insert: Cmd+Shift+Enter in [1,2] adds a row at 1, caret in [1,1] (${j(up)})`, up?.at === '1,1' && j(up.data[1]) === j(['', '0', '0']) && up.data[2][0] === 'x');
  const after = gridEditKey(key('ArrowRight', { altKey: true }), 1, 1, three), before = gridEditKey(key('ArrowLeft', { altKey: true }), 1, 1, three);
  is(`insert: Cmd+Alt+ArrowRight in [1,1] adds Series 3 at 2, caret in its header (${j(after)})`, after?.at === '0,2' && j(after.data[0]) === j(['', 'A', 'Series 3', 'B']));
  is(`insert: Cmd+Alt+ArrowLeft in [1,1] adds Series 3 at 1 (${j(before)})`, before?.at === '0,1' && j(before.data[0]) === j(['', 'Series 3', 'A', 'B']));
  const dropRow = gridEditKey(key('Backspace'), 2, 1, three), dropCol = gridEditKey(key('Backspace', { shiftKey: true }), 1, 2, three);
  is(`remove: Cmd+Backspace in [2,1] drops y, caret in [1,1] (${j(dropRow)})`, dropRow?.at === '1,1' && j(dropRow.data) === j([['', 'A', 'B'], ['x', '1', '2']]));
  is(`remove: Cmd+Shift+Backspace in [1,2] drops B, caret in [1,1] (${j(dropCol)})`, dropCol?.at === '1,1' && j(dropCol.data) === j([['', 'A'], ['x', '1'], ['y', '3']]));
  const refused = [gridEditKey(key('Backspace'), 0, 1, three), gridEditKey(key('Backspace', { shiftKey: true }), 1, 0, three), gridEditKey(key('Backspace'), 1, 1, two2), gridEditKey(key('Backspace', { shiftKey: true }), 1, 1, two2)];
  is(`remove: never the header row, the label column, the last row or the last series (${j(refused)})`, refused.every((x) => x && x.data === null));
  is('insert: a plain Enter, Cmd+D and Alt+ArrowRight are not these keys', gridEditKey({ key: 'Enter' }, 1, 1, three) === null && gridEditKey(key('d'), 1, 1, three) === null && gridEditKey({ key: 'ArrowRight', altKey: true }, 1, 1, three) === null);

  // chart goal (chart-goal.js): Goal draws a dashed line at its value with its label and the chart's unit; the value axis grows
  // to hold it; empty or not a number draws none; a Pie draws none and greys the rows.
  const { goalOf, axisWithGoal, goalLineSvg, goalRows } = await import('../app/src/chart-goal.js');
  is(`goal: goalOf reads 250 and the default label (${j(goalOf({ chartGoal: '250' }))})`, j(goalOf({ chartGoal: '250' })) === j({ value: 250, label: 'Goal' }));
  is('goal: no Goal, or one not a number, is null', goalOf({}) === null && goalOf({ chartGoal: 'x' }) === null && goalOf({ chartGoal: '  ' }) === null);
  is('goal: the axis holds the goal', Math.max(...axisWithGoal([200], { value: 250 })) === 250 && Math.max(...axisWithGoal([300], { value: 250 })) === 300 && j(axisWithGoal([300], null)) === j([300]));
  const goalSvg = goalLineSvg(40, 30, 500, { value: 250, label: 'Goal' }, { prefix: '$', suffix: '' });
  is(`goal: the line is dashed and reads Goal $250 (${goalSvg})`, goalSvg.includes('stroke-dasharray') && goalSvg.includes('>Goal $250<') && goalSvg.includes('M30 40H500'));
  const goalRowsData = [['Label', 'A'], ['a', '100'], ['b', '200']], goalBar = render({ chartData: goalRowsData, chartGoal: '250', chartPrefix: '$' });
  const goalTicks = [...goalBar.matchAll(/text-anchor="end" class="fe-chart-text">\$?([^<]*)</g)].map((m) => Number(m[1]));
  is(`goal: a Bar Chart with Goal 250 draws the line (class fe-chart-goal)`, /<path [^>]*class="fe-chart-goal"/.test(goalBar) && goalBar.includes('Goal $250'));
  is(`goal: the Bar Chart's axis grows past 250 (${goalTicks.join(', ')})`, goalTicks.at(-1) > 250);
  is('goal: the plot names the goal', /aria-label="[^"]*; Goal \$250"/.test(goalBar));
  is('goal: a Line Chart and a flipped Bar Chart draw it too', /class="fe-chart-goal"/.test(render({ chartType: 'Line Chart', chartData: goalRowsData, chartGoal: '250' })) && /class="fe-chart-goal"/.test(render({ chartFlip: true, chartData: goalRowsData, chartGoal: '250' })));
  is('goal: a Pie draws none and greys its Goal rows', !/fe-chart-goal/.test(render({ chartType: 'Pie Chart', chartGoal: '250' })) && goalRows({ type: 'Pie Chart' }).every((r) => r.out) && goalRows({ type: 'Bar Chart' }).every((r) => !r.out));
  is('goal: an empty Goal draws none', !/fe-chart-goal/.test(render({ chartData: goalRowsData })));
  // chart sound (chart-sound.js): S on a focused Line or Bar Chart plays each series, a tone per column from 220 to 880 Hz on
  // a log scale and a click for a missing value; the keys sheet lists S and the page script binds it.
  const { toneOf, melodyOf } = await import('../app/src/chart-sound.js');
  const { CHART_KEY_ROWS, CHART_KEYS_SCRIPT } = await import('../app/src/chart-keys.js');
  const soundMid = toneOf(50, 0, 100), soundNotes = melodyOf([1, null, 3], 0, 3);
  is(`sound: toneOf 0, 100 and 50 of 0 to 100 are 220, 880 and between 400 and 500 (${toneOf(0, 0, 100)}, ${toneOf(100, 0, 100)}, ${soundMid})`, toneOf(0, 0, 100) === 220 && toneOf(100, 0, 100) === 880 && soundMid > 400 && soundMid < 500);
  is(`sound: melodyOf([1, null, 3], 0, 3) is three notes, the middle one a click (${j(soundNotes)})`, soundNotes.length === 3 && soundNotes[1].click && !soundNotes[0].click && !soundNotes[2].click && soundNotes[0].hz < soundNotes[2].hz);
  is('sound: the keys sheet lists S', CHART_KEY_ROWS.some((r) => r[0] === 'S'));
  let soundParses = true;
  try { new Function(CHART_KEYS_SCRIPT); } catch { soundParses = false; }
  is('sound: CHART_KEYS_SCRIPT parses and holds bindChartSound', soundParses && CHART_KEYS_SCRIPT.includes('bindChartSound'));

  // chart colours (chart-colors.js): a series' own colour, kept by its name, wins over the palette's; the rest keep the
  // palette's in order; a rename keeps it; only a hex colour is taken; a Bar Chart's bars and legend and a Pie's slice draw in it.
  const { seriesColor, renameColors, colorsAfterEdit } = await import('../app/src/chart-colors.js');
  const ab = { data: [['', 'A', 'B']], colors: { B: '#ff0000' } }, p2 = ['#111', '#222'];
  is(`chart colours: series B takes its own (${seriesColor(ab, 1, p2)})`, seriesColor(ab, 1, p2) === '#ff0000');
  is(`chart colours: series A keeps the palette's first (${seriesColor(ab, 0, p2)})`, seriesColor(ab, 0, p2) === '#111');
  is('chart colours: a third series with none goes round the palette', seriesColor({ data: [['', 'A']], colors: {} }, 2, p2) === '#111');
  is(`chart colours: a rename keeps it (${j(renameColors({ B: '#f00' }, 'B', 'C'))})`, j(renameColors({ B: '#f00' }, 'B', 'C')) === j({ C: '#f00' }));
  is('chart colours: a header typed over renames its colour, a value cell does not', j(colorsAfterEdit(ab, 0, 2, 'C')) === j({ C: '#ff0000' }) && colorsAfterEdit(ab, 1, 2, '5') === ab.colors);
  is('chart colours: a value not a hex colour is the palette\'s', seriesColor({ data: [['', 'A']], colors: { A: 'red" onload="x' } }, 0, p2) === '#111' && seriesColor({ data: [['', 'constructor']] }, 0, p2) === '#111');
  const redBars = render({ chartLegend: true, chartColors: { Population: '#ff0000' } });
  const barFills = [...redBars.matchAll(/<rect [^>]*fill="([^"]*)"[^>]*class="fe-chart-bar"/g)].map((m) => m[1]);
  is(`chart colours: a Bar Chart with Population red fills its bars red (${barFills.join(', ')})`, barFills.length === 3 && barFills.every((f) => f === '#ff0000'));
  is('chart colours: its legend item is red', redBars.includes('<li><span style="background-color:#ff0000"></span>Population</li>'));
  const pieFills = [...render({ chartType: 'Pie Chart', chartColors: { 'Las Vegas': '#00ff00' } }).matchAll(/fill="([^"]*)" class="fe-chart-slice"/g)].map((m) => m[1]);
  is(`chart colours: a Pie's Las Vegas slice takes its own, the others the palette's (${pieFills.join(', ')})`, j(pieFills) === j([CHART_PALETTES.Grayscale[0], '#00ff00', CHART_PALETTES.Grayscale[2]]));

  // chart full screen (chart-fullscreen.js): the button's words, the native or window choice, and the page script carries it.
  const { fsLabelFor, chartFsMode } = await import('../app/src/chart-fullscreen.js');
  const { CHART_LEGEND_SCRIPT } = await import('../app/src/chart-legend.js');
  is(`chart full screen: the button reads Enlarge chart, then Exit full screen (${fsLabelFor(false)}, ${fsLabelFor(true)})`, fsLabelFor(false) === 'Enlarge chart' && fsLabelFor(true) === 'Exit full screen');
  is('chart full screen: a browser with requestFullscreen goes native', chartFsMode({ documentElement: { requestFullscreen() {} } }) === 'native');
  is('chart full screen: a browser without it (iPhone) covers the window', chartFsMode({ documentElement: {} }) === 'overlay');
  let parses = true;
  try { new Function(CHART_LEGEND_SCRIPT); } catch { parses = false; }
  is('chart full screen: the published chart script holds bindChartFullscreen and parses', CHART_LEGEND_SCRIPT.includes('bindChartFullscreen') && parses);

  // New cases go in scripts/cases/chart/<feature>.mjs, one file each (scripts/lib/case-files.mjs), not at the end of this file.
  const { runCaseFiles } = await import('./lib/case-files.mjs');
  await runCaseFiles('chart', { is });

  parentPort.postMessage({ fails, total, lines });
}
