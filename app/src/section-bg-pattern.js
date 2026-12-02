// A pattern over a section's background (ours): Edit Section > Background > Pattern. Dots, Lines, Grid or Diagonal stripes
// in one colour, kept in s.bgPattern { kind, color, size, opacity }; None drops it. A palette colour is kept as its palette
// variable, hsla(var(--accent-hsl), a), as a gradient stop is (section-bg-gradient.js), so Edit Palette changes it. The
// canvas, Preview, the published page and the export draw it with CSS gradients as one more layer of the section's
// background, over its colour, picture, video or art and the overlay, under its blocks: it costs no file.
import { roleCss } from './section-bg-gradient.js';

export const PATTERNS = [['dots', 'Dots'], ['lines', 'Lines'], ['grid', 'Grid'], ['diagonal', 'Diagonal']];
export const PATTERN_SIZE = { min: 4, max: 64, start: 16 };
const START = { color: roleCss('black'), opacity: 0.3 };
const safe = (c) => (/^[#\w(),.\s%-]+$/.test(String(c ?? '')) ? String(c) : '#000000');
const sizeOf = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(PATTERN_SIZE.max, Math.max(PATTERN_SIZE.min, n)) : PATTERN_SIZE.start; };
const opacityOf = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : START.opacity; };
const known = (k) => PATTERNS.some(([id]) => id === k);

// The pattern as CSS { image, size }, or null when the section has none. Lines are a pixel wide per 16 px of tile.
export function patternCss(s) {
  const p = s?.bgPattern;
  if (!known(p?.kind)) return null;
  const c = safe(p.color || START.color), n = sizeOf(p.size), w = Math.max(1, Math.round(n / 16)), tile = `${n}px ${n}px`;
  if (p.kind === 'dots') { const r = Math.max(1, Math.round(n * 0.15 * 2) / 2); return { image: `radial-gradient(circle, ${c} ${r}px, transparent ${r + 0.5}px)`, size: tile }; }
  if (p.kind === 'lines') return { image: `linear-gradient(${c} ${w}px, transparent ${w}px)`, size: tile };
  if (p.kind === 'grid') return { image: `linear-gradient(${c} ${w}px, transparent ${w}px), linear-gradient(90deg, ${c} ${w}px, transparent ${w}px)`, size: tile };
  return { image: `repeating-linear-gradient(45deg, ${c} 0 ${w}px, transparent ${w}px ${n}px)`, size: 'auto' };
}
// The layer drawn last in .section-background, or '' without a pattern.
export function patternBgHtml(s) {
  const css = patternCss(s);
  return css ? `<div class="section-background-pattern" data-pattern="${s.bgPattern.kind}" style="background-image: ${css.image}; background-size: ${css.size}; opacity: ${opacityOf(s.bgPattern.opacity)};"></div>` : '';
}

// The tab's rows, under every background kind: None and the four patterns, then Color, Size and Opacity of the chosen one.
export function patternRowsHtml(s) {
  const p = known(s.bgPattern?.kind) ? s.bgPattern : null, now = p?.kind || 'none';
  const seg = (id, l) => `<button type="button" role="radio" class="sp-seg${id === now ? ' is-on' : ''}" aria-checked="${id === now}" data-spat-kind="${id}">${l}</button>`;
  const head = `<div class="sp-head">Pattern</div><div class="sp-kinds sp-pattern-kinds" role="radiogroup" aria-label="Pattern">${seg('none', 'None')}${PATTERNS.map(([id, l]) => seg(id, l)).join('')}</div>`;
  if (!p) return head;
  const slide = (k, label, min, max, v, unit) => `<div class="sp-row sp-slide"><span class="sp-label">${label}</span><input type="range" data-spat="${k}" data-unit="${unit}" aria-label="Pattern ${label.toLowerCase()} slider" min="${min}" max="${max}" step="1" value="${v}" style="--p:${((v - min) / (max - min)) * 100}%"><input type="text" data-spat="${k}" aria-label="Pattern ${label.toLowerCase()}" value="${v}${unit}"></div>`;
  return head + `<button type="button" class="sp-row sp-color-row" data-sp-color="pattern" aria-label="Pattern color"><span class="sp-label">Color</span><i class="sp-dot" style="background:${safe(p.color || START.color)}"></i></button>`
    + slide('size', 'Size', PATTERN_SIZE.min, PATTERN_SIZE.max, sizeOf(p.size), 'px') + slide('opacity', 'Opacity', 0, 100, Math.round(opacityOf(p.opacity) * 100), '');
}

// The colour popup's swatch, and what it writes: a colour (already a palette variable where it is one), or null for the start colour.
export const patternColorOf = (s) => s.bgPattern?.color || START.color;
export function writePatternColor(s, css) {
  if (s.bgPattern) s.bgPattern = { ...s.bgPattern, color: css || START.color };
}

// The rows' presses and let-gos, each one undo step. ctx as wireBgFocal's: section(), snap(), save(before, what).
export function wireBgPattern(host, ctx) {
  const edit = (change, what) => {
    const s = ctx.section();
    if (!s) return;
    const before = ctx.snap();
    change(s);
    ctx.save(before, `pattern ${what}`); // with no change no step is kept, and the rows show the section again
  };
  host.addEventListener('click', (e) => {
    const k = e.target.closest('[data-spat-kind]')?.dataset.spatKind;
    if (!k) return;
    edit((s) => {
      if (!known(k)) delete s.bgPattern;
      else s.bgPattern = { color: START.color, size: PATTERN_SIZE.start, opacity: START.opacity, ...s.bgPattern, kind: k };
    }, k);
  });
  host.addEventListener('change', (e) => {
    const k = e.target.dataset?.spat;
    if (!k || !ctx.section()?.bgPattern) return;
    const v = parseFloat(e.target.value);
    edit((s) => {
      if (!Number.isFinite(v)) return;
      s.bgPattern = { ...s.bgPattern, [k]: k === 'size' ? sizeOf(v) : opacityOf(v / 100) };
    }, `${k} ${e.target.value}`);
  });
}
