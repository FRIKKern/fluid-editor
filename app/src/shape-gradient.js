// A Shape block's Color as a gradient (ours): two or three stops, each at its place (shape-gradient-stops.js), an angle
// (0 to 359, 90 to start) and Linear or Radial. The block keeps { stops: [css, ...], at?, angle, type } in b.gradient and its first stop in b.color, so Solid puts that back.
// The canvas, Preview, the published page and the export draw it the same way: an SVG gradient inside the shape's
// own outline, or a CSS gradient on a rectangle drawn as a box.
import { stopsOf, stopsCss } from './shape-gradient-stops.js';

export const GRAD_START = 90;
export const gradAngle = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? ((n % 360) + 360) % 360 : null; };
const parts = (g) => ({ s: stopsOf(g), list: stopsCss(g), angle: gradAngle(g.angle) ?? GRAD_START, radial: g.type === 'radial' });
export function gradientCss(g) {
  const { list, angle, radial } = parts(g);
  return radial ? `radial-gradient(${list})` : `linear-gradient(${angle}deg, ${list})`;
}
// CSS angles start at the top and turn clockwise; the line runs through the box's middle, in the box's own units.
export function gradientSvg(g, id) {
  const { s, angle, radial } = parts(g), r = (angle * Math.PI) / 180, f = (v) => Math.round(v * 1000) / 1000;
  const stops = s.map((x) => `<stop offset="${x.at / 100}" stop-color="${x.color}"/>`).join('');
  return `<defs>${radial ? `<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.707">${stops}</radialGradient>`
    : `<linearGradient id="${id}" x1="${f(0.5 - Math.sin(r) / 2)}" y1="${f(0.5 + Math.cos(r) / 2)}" x2="${f(0.5 + Math.sin(r) / 2)}" y2="${f(0.5 - Math.cos(r) / 2)}">${stops}</linearGradient>`}</defs>`;
}
// A new gradient: the colour now, then white, or black over a white one.
export const newGradient = (css) => ({ stops: [css, /^(rgba?\(255,\s*255,\s*255\b|#fff)/i.test(css) ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)'], angle: GRAD_START, type: 'linear' });
// The popup's part, over its palette (shapeColorHtml): Solid or Gradient, and with Gradient the bar with its two stops,
// a stop's Place with Add stop or Remove stop, the Angle box and dial, and Linear or Radial. The palette, custom and opacity parts below edit the chosen stop.
export function gradientPopHtml({ g, stop = 0 }) {
  const tab = (v, l, on) => `<button type="button" role="radio" class="sh-gtab${on ? ' is-on' : ''}" aria-checked="${on}" data-grad-tab="${v}">${l}</button>`;
  const tabs = `<div class="sh-gtabs" role="radiogroup" aria-label="Fill type">${tab('solid', 'Solid', !g)}${tab('gradient', 'Gradient', !!g)}</div>`;
  if (!g) return tabs;
  const { s, list, angle, radial } = parts(g), on = Math.min(stop, s.length - 1);
  const pin = (x, n) => `<button type="button" class="sh-gstop${n === on ? ' is-on' : ''}" aria-pressed="${n === on}" aria-label="Gradient stop ${n + 1}, ${x.at}%" data-grad-stop="${n}" style="left:${x.at}%;background:${x.color}"></button>`;
  const type = (v, l) => `<button type="button" role="radio" class="sh-gtype-b${radial === (v === 'radial') ? ' is-on' : ''}" aria-checked="${radial === (v === 'radial')}" data-grad-type="${v}">${l}</button>`;
  return `${tabs}<div class="sh-gbar" style="background:linear-gradient(90deg, ${list})">${s.map(pin).join('')}</div>`
    + `<div class="sh-grow"><label class="sh-gangle">Place<input type="text" inputmode="numeric" aria-label="Stop place" data-grad-place value="${s[on].at}"></label>%${s.length < 3 ? '<button type="button" class="sh-gstopb" data-grad-add>Add stop</button>' : '<button type="button" class="sh-gstopb" data-grad-remove>Remove stop</button>'}</div>`
    + `<div class="sh-grow"><label class="sh-gangle">Angle<input type="text" inputmode="numeric" aria-label="Angle" data-grad-angle value="${angle}"></label>`
    + `<span class="sh-gdial" role="slider" tabindex="0" aria-label="Angle dial" aria-valuemin="0" aria-valuemax="359" aria-valuenow="${angle}" data-grad-dial><i style="transform:rotate(${angle}deg)"></i></span>`
    + `<span class="sh-gtype" role="radiogroup" aria-label="Gradient type">${type('linear', 'Linear')}${type('radial', 'Radial')}</span></div>`;
}
// The dial: the angle from its middle to the press, 0 at the top, clockwise.
export const dialAngle = (rect, x, y) => gradAngle((Math.atan2(x - (rect.left + rect.width / 2), (rect.top + rect.height / 2) - y) * 180) / Math.PI);
