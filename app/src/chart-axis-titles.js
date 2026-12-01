// Axis titles (ours, not on the oracle): a Bar or Line Chart's X Axis Title and Y Axis Title from its Design tab. The X title
// is written centred under the band labels, the Y title turned up the left side beside the value labels, in the chart's
// text style (fe-chart-axis-title, not fe-chart-text: chart-zoom.js and chart-tools.js take a middle-anchored fe-chart-text
// for a band label). Flip X And Y Axes swaps rows and series but keeps the bands along the bottom and the values up the
// side, so each title stays on its axis. Each title takes room from the plot box: the X title 22 off its bottom, the Y title
// 22 off its left, so nothing overlaps. Empty titles take no room and draw nothing; a Pie has no axes and ignores both.
// Pure: render.js chartHtml calls these with its plot box and its escape.
export const AXIS_TITLE_ROOM = 22;

// The titles a chart draws: '' for none.
export const axisTitlesOf = (c) => (c.type === 'Pie Chart' ? { x: '', y: '' } : { x: (c.xTitle || '').trim(), y: (c.yTitle || '').trim() });

// The plot box [L, R, T, B] with the titles' room taken out.
export function axisTitleBox(c, [L, R, T, B]) {
  const t = axisTitlesOf(c);
  return [L + (t.y ? AXIS_TITLE_ROOM : 0), R, T, B - (t.x ? AXIS_TITLE_ROOM : 0)];
}

// The titles' SVG for the plot box (already shrunk) whose band labels sit labelY down: the X title 21 under the labels'
// baseline, the Y title's baseline 16 in from the picture's left edge, both centred on the plot.
export function axisTitlesSvg(c, [L, R, T, B], labelY, esc) {
  const t = axisTitlesOf(c), r = (v) => +v.toFixed(2);
  const x = t.x ? `<text x="${r((L + R) / 2)}" y="${r(labelY + 21)}" text-anchor="middle" class="fe-chart-axis-title" data-axis="x">${esc(t.x)}</text>` : '';
  const y = t.y ? `<text transform="translate(16 ${r((T + B) / 2)}) rotate(-90)" text-anchor="middle" class="fe-chart-axis-title" data-axis="y">${esc(t.y)}</text>` : '';
  return x + y;
}

// The titles as said in the plot's name: ', X axis City, Y axis People'.
export function axisTitlesSaid(c) {
  const t = axisTitlesOf(c);
  return `${t.x ? `, X axis ${t.x}` : ''}${t.y ? `, Y axis ${t.y}` : ''}`;
}
