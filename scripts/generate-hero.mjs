// npm run hero. A 24-column desktop and its 8-column phone layout, with a
// comparison of the two block positions. No live site or network needed.
import { readFileSync, writeFileSync } from 'node:fs';
import { lofoten } from './hero/lofoten.mjs';

const light = {
  bg: '#ffffff', panel: '#f7f7f7', control: '#efefef', ink: '#141414', sub: '#555555',
  edge: '#d4d4d4', strong: '#c1c1c1', shadow: '#dedede', grid: '#d9d9d9', line: '#2461cc',
  pass: '#18804b', good: '#116539', wash: '#e2f6e9', sky: '#d6e5ff',
};
const dark = {
  bg: '#181818', panel: '#121212', control: '#2c2c2c', ink: '#ededed', sub: '#bdbdbd',
  edge: '#444444', strong: '#676767', shadow: '#2d2d2d', grid: '#393939', line: '#83afff',
  pass: '#3fcf8e', good: '#73e6ae', wash: '#15372a', sky: '#294676',
};
const palette = colors => `svg{${Object.entries(colors).map(([k, v]) => `--${k}:${v}`).join(';')}}`;
function face(name, file) {
  const data = readFileSync(new URL(`./hero/${file}-var-latin.woff2`, import.meta.url)).toString('base64');
  return `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${data}) format("woff2");font-weight:100 900}`;
}

const fill = color => color.startsWith('#') ? color : `var(--${color})`;
const rect = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill(color)}"/>`;
const path = (d, color) => `<path d="${d}" fill="${fill(color)}"/>`;
const use = (id, x = 0, y = 0) => `<use href="#${id}" x="${x}" y="${y}"/>`;
const at = (x, y, content) => `<g transform="translate(${x} ${y})">${content}</g>`;
const text = (x, y, value, size = 15, weight = 500, color = 'ink', anchor = 'start', font = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill(color)}" text-anchor="${anchor}"${font}>${value}</text>`;
const mono = (x, y, value, color = 'sub', anchor) => text(x, y, value, 12, 500, color, anchor, ' class="mono"');
function knit(x, y, w, h, color, border) {
  const cut = (i, c) => path(`M${x + 4} ${y + i}H${x + w - 4}v2h${2 - i}v${2 - i}h2V${y + h - 4}h-2v${2 - i}h-${2 - i}v2H${x + 4}v-2h-${2 - i}v-${2 - i}h-2V${y + 4}h2v-${2 - i}h${2 - i}z`, c);
  return border ? cut(0, border) + cut(1, color) : cut(0, color);
}

// Times are seconds. The base style is always the finished pose. A stepped
// visibility change hands the same pixels to the next pose on the same tick.
const loop = 22, still = 19, phoneOn = 13.6, phoneOff = 16.7, raise = 11.7, reset = 21.6;
const gridRight = 519; // The last cell ends three pixels before the next column would start.
const css = [], spans = new Map();
const pct = t => `${+(100 * t / loop).toFixed(4)}%`;
function show(start, end, body) {
  const key = `${start}/${end}`;
  if (!spans.has(key)) {
    const name = `pose${spans.size}`;
    const on = start <= still && still < end;
    css.push(`.${name}{visibility:${on ? 'visible' : 'hidden'};animation:${name} ${loop}s steps(1,end) infinite}`,
      `@keyframes ${name}{${start ? '0%{visibility:hidden}' : ''}${pct(start)}{visibility:visible}${pct(end)}{visibility:hidden}}`);
    spans.set(key, name);
  }
  return `<g class="${spans.get(key)}">${body}</g>`;
}
function travel(name, points, body) {
  const transform = ([, x, y]) => `transform:translate(${x}px,${y}px)`;
  const rest = points.findLast(([t]) => t <= still);
  css.push(`.${name}{${transform(rest)};animation:${name} ${loop}s cubic-bezier(.2,.8,.2,1) infinite}`,
    `@keyframes ${name}{${points.map(p => `${pct(p[0])}{${transform(p)}}`).join('')}}`);
  return `<g class="${name}">${body}</g>`;
}

const icon = {
  screen: 'M0 0h18v12h-8v2h4v2H4v-2h4v-2H0zM2 2v8h14V2z',
  phone: 'M2 0h10v18H2zM4 2v12h6V2z',
  layers: 'M6 0h12v12H6zM8 2v8h8V2zM0 6h4v2H2v8h8v-2h2v4H0z',
  check: 'M0 6h2v2h2v2h2V8h2V6h2V4h2V2h2V0h4v4h-2v2h-2v2h-2v2h-2v2H8v2H4v-2H2v-2H0z',
  grid: 'M0 0h18v18H0zM2 2v6h6V2zM10 2v6h6V2zM2 10v6h6v-6zM10 10v6h6v-6z',
  mark: 'M0 0h8v2H4v2H2v4H0zM16 0h8v8h-2V4h-2V2h-4zM0 16h2v4h2v2h4v2H0zM14 12h2v2h2v2h2v2h2v2h2v2h-4v2h-2v-2h-2v2h-2z',
};
const glyph = (id, x, y, color = 'ink') => at(x, y, path(icon[id], color));
function header() {
  const tabs = mobile => knit(mobile ? 436 : 328, 18, mobile ? 98 : 108, 36, 'bg', 'strong')
    + glyph('screen', 341, 28, mobile ? 'sub' : 'ink') + text(367, 41, 'Desktop', 14, 600, mobile ? 'sub' : 'ink')
    + glyph('phone', 449, 27, mobile ? 'ink' : 'sub') + text(470, 41, 'Phone', 14, 600, mobile ? 'ink' : 'sub');
  return glyph('mark', 30, 24) + rect(40, 34, 4, 4, '#e5577a') + text(66, 42, 'Fluid Editor', 16, 650)
    + knit(326, 16, 210, 40, 'control') + show(0, phoneOn, tabs(false)) + show(phoneOn, phoneOff, tabs(true)) + show(phoneOff, loop, tabs(false))
    + glyph('layers', 586, 27) + text(616, 42, 'Layout check', 16, 650)
    + knit(736, 24, 62, 24, 'control') + mono(767, 40, 'Sample', 'sub', 'middle');
}
function grid() {
  const cols = [1, 4, 8, 12, 16, 20, 24], rows = [1, 3, 5, 7, 9, 11, 13];
  return `<pattern id="cell" x="40" y="100" width="20" height="24" patternUnits="userSpaceOnUse">
    ${rect(2, 2, 17, 21, 'grid')}${rect(3, 3, 15, 19, 'bg')}</pattern>
    <g id="grid"><rect x="40" y="100" width="480" height="312" fill="url(#cell)"/>
    ${cols.map(c => mono(31 + c * 20, 89, c, 'sub', 'middle')).join('')}
    ${rows.map(r => mono(26, 93 + r * 24, r, 'sub', 'middle')).join('')}</g>`;
}
function card(w) {
  return rect(0, 0, w, 144, '#fff5df')
    + at(18, 16, path('M6 0h4v4h2V2h2v4h-2v2h4v2h-4v2h2v2h-4v2H6v-4H4v2H2v-4h2V8H0V6h4V4H2V2h4z', '#c2415b'))
    + mono(40, 29, 'NORWAY / 01', '#653e3b')
    + text(16, 76, 'Lofoten', 32, 650, '#1a2836')
    + knit(16, 96, 112, 32, '#1a2836') + text(25, 117, 'Read guide', 14, 550, '#fff5df')
    + at(108, 107, path('M0 0h10v10H8V4H6v2H4v2H2v2H0V8h2V6h2V4h2V2H0z', '#fff5df'));
}
function photo(w, h) {
  return `<svg width="${w}" height="${h}" overflow="hidden">${use('fjord', Math.floor((w - 300) / 2), (h - 264) / 2)}</svg>`;
}
function selection(w, h) {
  let ring = `<rect width="${w}" height="${h}" fill="none" stroke="var(--line)" stroke-width="2"/>`;
  for (const x of [0, w / 2, w]) for (const y of [0, h / 2, h]) {
    if (x === w / 2 && y === h / 2) continue;
    ring += rect(x - 5, y - 5, 10, 10, 'line') + rect(x - 3, y - 3, 6, 6, '#ffffff');
  }
  return ring;
}
function guides(x, y, w, h) {
  return `<path d="M${x} 102v312M${x + w} 102v312M42 ${y}H${gridRight}M42 ${y + h}H${gridRight}" fill="none" stroke="var(--line)" stroke-dasharray="4 4" stroke-width="2"/>`;
}
function ghost(x, y, w, h) {
  return at(x, y, `<rect width="${w}" height="${h}" fill="var(--sky)" stroke="var(--line)" stroke-width="2" stroke-dasharray="6 4"/>`);
}

// A pose drives the crop, the selection, the inspector and both comparison
// thumbnails. Positions are snapped to the 20 × 24 pitch of the canvas.
const poses = [
  // t     text x/y/w       image x/y/w/h       active block, gesture
  [0,      62,126,160,      282,174,220,192,     'Text'],
  [1.1,    62,126,160,      282,174,220,192,     'Text','Move'],
  [1.4,    62,150,160,      282,174,220,192,     'Text','Move'],
  [1.8,    82,174,160,      282,174,220,192,     'Text','Move'],
  [2.2,    82,198,160,      282,174,220,192,     'Text','Move'],
  [2.6,    82,198,160,      282,174,220,192,     'Text'],
  [3.35,   82,198,160,      282,174,220,192,     'Text','Resize'],
  [3.8,    82,198,180,      282,174,220,192,     'Text','Resize'],
  [4.3,    82,198,200,      282,174,220,192,     'Text','Resize'],
  [4.65,   82,198,200,      282,174,220,192,     'Text'],
  [5.5,    82,198,200,      282,174,220,192,     'Image','Move'],
  [5.95,   82,198,200,      262,174,220,192,     'Image','Move'],
  [6.35,   82,198,200,      242,150,220,192,     'Image','Move'],
  [6.85,   82,198,200,      222,126,220,192,     'Image','Move'],
  [7.2,    82,198,200,      222,126,220,192,     'Image'],
  [8,      82,198,200,      222,126,220,192,     'Image','Resize'],
  [8.35,   82,198,200,      222,126,240,216,     'Image','Resize'],
  [8.75,   82,198,200,      222,126,260,216,     'Image','Resize'],
  [9.15,   82,198,200,      222,126,280,240,     'Image','Resize'],
  [9.55,   82,198,200,      222,126,300,264,     'Image','Resize'],
  [9.85,   82,198,200,      222,126,300,264,     'Image'],
  [10.6,   82,198,200,      222,126,300,264,     'Text'],
  [raise,  82,198,200,      222,126,300,264,     'Text'],
  [phoneOn],
  [phoneOff,82,198,200,     222,126,300,264,     'Text'],
  [reset,  62,126,160,      282,174,220,192,     'Text'],
];
const defs = new Map();
function symbol(id, draw) {
  if (!defs.has(id)) defs.set(id, `<g id="${id}">${draw()}</g>`);
  return use(id);
}

function footer(type, x, y, w, h, z, action, button) {
  return text(32, 463, type, 14, 650)
    + mono(96, 463, `C${1 + (x - 42) / 20}  R${1 + (y - 102) / 24}`)
    + mono(172, 463, `${Math.ceil(w / 20)} × ${h / 24}`)
    + mono(253, 463, `z-index ${z}`)
    + (button ? knit(382, 440, 152, 34, 'control', 'strong') + text(458, 462, button, 14, 550, 'ink', 'middle')
      : text(534, 462, action || 'Selected', 14, 550, 'sub', 'end'));
}
function desktop([t, tx, ty, tw, ix, iy, iw, ih, type, action]) {
  const front = t >= raise && t < reset, active = type === 'Text';
  const width = Math.min(iw, gridRight - ix);
  const box = active ? [tx, ty, tw, 144] : [ix, iy, width, ih];
  const original = active ? [62,126,160,144] : [282,174,220,192];
  const block = (isText, x, y, w, h, content) => {
    if (isText === active) content += symbol(`ring${w}x${h}`, () => selection(w, h));
    if (isText === active && action === 'Move') return `<g class="drag${type}">${content}</g>`;
    return at(x, y, content);
  };
  const label = block(true, tx, ty, tw, 144, symbol(`card${tw}`, () => card(tw)));
  const image = block(false, ix, iy, width, ih, symbol(`photo${width}x${ih}`, () => photo(width, ih)));
  const cue = action ? guides(...box) + (action === 'Move' ? ghost(...original) : '') : '';
  const button = front ? 'Reset demo' : t === 10.6 ? 'Bring forward' : '';
  return use('grid') + cue + (front ? image + label : label + image)
    + footer(type, ...box, active ? (front ? 3 : 1) : 2, action, button);
}
function phone() {
  return knit(144, 74, 276, 350, 'control', 'strong')
    + at(154, 84, photo(256, 184)) + at(154, 268, card(256))
    + text(32, 463, 'Phone', 14, 650) + mono(110, 463, '8 columns')
    + text(534, 462, 'Separate layout', 14, 550, 'sub', 'end');
}

// A one-fifth-width plan of the two blocks. Both previews use grid units so
// that a one-column move is visible even when the blocks already overlap.
function plan([t, tx, ty, tw, ix, iy, iw, ih]) {
  if (t === phoneOn) return rect(32, 6, 32, 30, 'sub') + rect(32, 36, 32, 22, 'sky') + rect(36, 42, 20, 4, 'line');
  const x = (tx - 42) / 5, y = (ty - 102) / 6 + 6;
  const label = rect(x, y, tw / 5, 24, 'line') + rect(x + 2, y + 2, tw / 5 - 4, 20, 'sky')
    + rect(x + 6, y + 6, 16, 4, 'line') + rect(x + 6, y + 14, 10, 2, 'line');
  const photo = rect((ix - 42) / 5, (iy - 102) / 6 + 6, iw / 5, ih / 6, 'sub');
  return t >= raise && t < reset ? photo + label : label + photo;
}
function canvas() {
  // While held, the pointer and the block travel together. The prospective
  // column and row (including the guides) change at each cell boundary.
  travel('dragText', [[0,62,126],[1.4,62,126],[1.68,62,150],[1.8,62,150],[2.08,82,174],[2.2,82,174],[2.48,82,198],[loop,82,198]], '');
  travel('dragImage', [[0,282,174],[5.95,282,174],[6.23,262,174],[6.35,262,174],[6.63,242,150],[6.85,242,150],[7.13,222,126],[loop,222,126]], '');
  const target = poses.find(([t]) => t === raise);
  return poses.map((pose, i) => {
    const t = pose[0], end = poses[i + 1]?.[0] ?? loop;
    const mobile = t === phoneOn;
    return show(t, end, (mobile ? phone() : desktop(pose))
      + at(586, 114, plan(mobile ? pose : target)) + at(702, 114, plan(pose)));
  }).join('\n');
}

function rail() {
  const frames = [586, 702].map((x, i) => text(x + 48, 97, i ? 'Fluid Editor' : 'Squarespace', 14, 550, 'sub', 'middle')
    + knit(x - 4, 110, 104, 72, 'bg', 'edge')).join('');
  const match = rect(588, 208, 14, 2, 'pass') + rect(588, 214, 14, 2, 'pass')
    + text(612, 217, '0 px drift', 16, 650, 'good');
  const waiting = text(586, 217, 'Comparing positions', 15, 500, 'sub');
  const rule = y => rect(586, y, 212, 1, 'edge');
  const result = 16.2;
  let out = frames + show(0, result, waiting) + show(result, reset, match) + show(reset, loop, waiting) + rule(238);
  for (const [i, [id, label, done]] of [
    ['grid', 'Grid cells', 12.35], ['phone', 'Phone reflow', 14.55], ['layers', 'Phone overlap', result - .2],
  ].entries()) {
    const y = 268 + i * 46;
    const pending = rect(782, y, 12, 2, 'strong');
    const spinner = at(788, y, '<g class="spin">' + path('M0 -6h-4v2h-2v8h2v2h8v-2h2v-4h-3v3h-6v-6h3z', 'sub') + '</g>');
    out += glyph(id, 586, y - 8, 'sub') + text(618, y + 6, label)
      + show(0, done - .64, pending) + show(done - .64, done, spinner) + show(reset, loop, pending)
      + show(done, done + .12, at(780, y - 7, path('M0 6h2v2h2v2h2v4H4v-2H2v-2H0z', 'pass')))
      + show(done + .12, reset, glyph('check', 780, y - 7, 'pass'));
  }
  const badge = label => knit(586, 410, 212, 48, 'control', 'edge')
    + text(692, 440, label, 16, 650, 'sub', 'middle');
  const verified = knit(586, 410, 212, 48, 'wash', 'pass')
    + glyph('check', 642, 427, 'pass') + text(672, 440, 'Verified', 16, 650, 'good');
  return out + rule(390) + show(0, raise, badge('Editing')) + show(raise, 17.25, badge('Checking layout'))
    + show(17.25, reset, travel('seal', [[0,0,6],[17.25,0,6],[17.47,0,0],[loop,0,0]], verified)) + show(reset, loop, badge('Editing'));
}
function pointer() {
  const cursor = path('M-2 -2h6v2h2v2h2v2h2v2h2v2h2v2h2v2h2v2h2v4h-8v2h2v4h-4v2H6v-4H4v-2H2v2h-4z', '#ffffff')
    + path('M0 0h2v2h2v2h2v2h2v2h2v2h2v2h2v2h2v2H8v2h2v2h2v2H8v2H6v-4H4v-4H2v2H0z', '#141414');
  const press = [[1.1,2.6],[3.35,4.65],[5.5,7.2],[8,9.85],[10.6,10.78],[11.46,raise - .06],[13.46,13.7],[16.56,16.8],[21.34,reset - .06]]
    .map(([start, end]) => show(start, end, rect(-4, -4, 8, 8, '#e5577a'))).join('');
  return travel('pointer', [
    [0,202,146],[1.4,202,146],[1.68,202,170],[1.8,202,170],[2.08,222,194],[2.2,222,194],[2.48,222,218],
    [2.9,222,218],[3.18,242,270],[3.68,242,270],[3.88,262,270],[4.18,262,270],[4.38,282,270],
    [4.9,282,270],[5.32,366,250],[5.95,366,250],[6.23,346,250],[6.35,346,250],[6.63,326,226],
    [6.85,326,226],[7.13,306,202],[7.45,306,202],[7.85,442,318],[8.23,442,318],[8.43,462,342],
    [8.63,462,342],[8.83,482,342],[9.03,482,342],[9.23,502,366],[9.43,502,366],[9.63,gridRight,390],
    [10,gridRight,390],[10.48,192,236],[10.82,192,236],[11.3,514,454],[12,514,454],[12.48,536,376],
    [12.65,536,376],[13.23,518,32],[15.9,518,32],[16.35,427,32],[16.86,427,32],[17.06,542,92],
    [17.4,542,506],[20.6,542,506],[21.15,514,454],[reset - .06,514,454],[loop,202,146],
  ], cursor + press);
}
const layer = knit(12, 14, 810, 478, 'shadow') + knit(8, 8, 810, 478, 'bg', 'strong')
  + rect(565, 66, 252, 415, 'panel') + rect(9, 430, 555, 51, 'panel')
  + rect(564, 9, 1, 476, 'edge') + rect(9, 65, 808, 1, 'edge') + rect(9, 429, 555, 1, 'edge')
  + header() + rail() + canvas() + pointer();
const svg = theme => `<svg xmlns="http://www.w3.org/2000/svg" width="830" height="500" viewBox="0 0 830 500" role="img" aria-labelledby="title desc">
<title id="title">Fluid Editor · A grid edit compared with Squarespace</title>
<desc id="desc">A Lofoten guide moves in front of a lighthouse photo on a 24-column grid. On a phone they stack without overlap. The layout check compares grid cells and phone reflow with Squarespace and finds zero drift in this sample.</desc>
<!-- Generated by scripts/generate-hero.mjs. Geist and Geist Mono licensed under scripts/hero/Geist-OFL.txt. -->
<style>
${face('Geist', 'Geist')}
${face('Geist Mono', 'GeistMono')}
${theme}
@keyframes spin{to{transform:rotate(360deg)}}.spin{animation:spin .64s steps(4,end) infinite}
text{font-family:Geist,system-ui,sans-serif;white-space:pre}.mono{font-family:"Geist Mono",monospace}
${css.join('\n')}
@media (prefers-reduced-motion: reduce){*{animation:none !important}.pointer{display:none}}
</style>
<defs>${grid()}
${lofoten()}
${[...defs.values()].join('\n')}</defs>
${layer}
</svg>
`;

for (const [file, theme] of [
  ['brand/hero-light.svg', palette(light)], ['brand/hero-dark.svg', palette(dark)],
  ['hero.svg', `${palette(light)}\n@media (prefers-color-scheme:dark){${palette(dark)}}`],
]) {
  const name = `docs/images/${file}`, url = new URL(`../${name}`, import.meta.url);
  const expected = svg(theme);
  if (process.argv.includes('--check')) {
    if (readFileSync(url, 'utf8') !== expected) throw new Error(`${name} is stale. Run npm run hero.`);
  } else {
    writeFileSync(url, expected);
    console.log(`${name} · ${Buffer.byteLength(expected)} bytes`);
  }
}
