// A section's background as a gradient (ours): Edit Section > Background > Gradient. Two or three colours, an Angle
// (0 to 359, 180 to start) and Linear or Radial, kept in s.bgGradient { stops, angle, type } with s.bgKind 'Gradient'.
// A palette colour is kept as its palette variable, hsla(var(--accent-hsl), a), so Edit Palette changes it everywhere
// the page is drawn; any other colour is kept as it is. The canvas, Preview, the published page and the export draw it
// as the section's background layer, under the overlay and the divider.
export const GRAD_ANGLE = 180;
const ROLE = /^hsla\(var\(--(white|lightAccent|accent|darkAccent|black)-hsl\), ([\d.]+)\)$/;
export const roleCss = (role, a = 1) => `hsla(var(--${role}-hsl), ${Math.round(a * 100) / 100})`;
// The palette colour a stop holds, { role, a }, or null for its own colour.
export const stopRole = (css) => { const m = ROLE.exec(String(css ?? '')); return m ? { role: m[1], a: Number(m[2]) } : null; };
const DEFAULTS = ['accent', 'white', 'lightAccent'];
export const defaultStop = (k) => roleCss(DEFAULTS[k] || 'accent');
export const newSectionGradient = () => ({ stops: [defaultStop(0), defaultStop(1)], angle: GRAD_ANGLE, type: 'linear' });
const safe = (c) => (/^[#\w(),.\s%-]+$/.test(String(c ?? '')) ? String(c) : '#000000');
export const angleOf = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? ((n % 360) + 360) % 360 : null; };

// The section's gradient as CSS, or '' when it has none.
export function gradientCss(s) {
  const g = s?.bgGradient;
  if (!g?.stops?.length) return '';
  const stops = g.stops.slice(0, 3).map(safe).join(', ');
  return g.type === 'radial' ? `radial-gradient(${stops})` : `linear-gradient(${angleOf(g.angle) ?? GRAD_ANGLE}deg, ${stops})`;
}
export const gradientBgHtml = (s) => `<div class="section-background-gradient" style="background-image: ${gradientCss(s)};"></div>`;

// The tab's rows: the bar with a pin per stop (a pin opens the section colour popup, data-sp-color="grad:k"; a press on
// the bar or Add color adds a third stop, dragging a pin off the bar or Delete on a focused pin removes one of three),
// then Angle and Linear or Radial.
export function gradientRowsHtml(s) {
  const g = s.bgGradient || newSectionGradient(), n = g.stops.length, radial = g.type === 'radial';
  const pin = (c, k) => `<button type="button" class="sp-gstop" data-sp-color="grad:${k}" aria-label="Gradient color ${k + 1}"${n > 2 ? ' aria-keyshortcuts="Delete"' : ''} style="left:${(k / (n - 1)) * 100}%;background:${safe(c)}"></button>`;
  const type = (v, l) => `<button type="button" role="radio" class="sp-seg${radial === (v === 'radial') ? ' is-on' : ''}" aria-checked="${radial === (v === 'radial')}" data-sgrad-type="${v}">${l}</button>`;
  return `<div class="sp-gbar" data-sgrad-bar title="${n < 3 ? 'Press to add a color' : 'Drag a color off to remove it'}" style="background:linear-gradient(90deg, ${g.stops.map(safe).join(', ')})">${g.stops.map(pin).join('')}</div>`
    + (n < 3 ? '<div class="sp-row"><button type="button" class="sh-gstopb" data-sgrad-add>Add color</button></div>' : '')
    + `<div class="sp-row"><span class="sp-label">Angle</span><input type="text" inputmode="numeric" class="sp-val" data-sgrad-angle aria-label="Angle" value="${angleOf(g.angle) ?? GRAD_ANGLE}"></div>`
    + `<div class="sp-row"><span class="sp-label">Type</span><span class="sp-kinds" role="radiogroup" aria-label="Gradient type">${type('linear', 'Linear')}${type('radial', 'Radial')}</span></div>`;
}

// The rows' presses, each one undo step. ctx as wireBgFocal's: section(), snap(), save(before, what).
export function wireBgGradient(host, ctx) {
  const edit = (change, what) => {
    const s = ctx.section();
    if (!s?.bgGradient) return;
    const before = ctx.snap();
    s.bgGradient = { ...s.bgGradient, ...change(s.bgGradient) };
    if (ctx.snap() !== before) ctx.save(before, `gradient ${what}`);
  };
  const add = () => edit((g) => (g.stops.length < 3 ? { stops: [g.stops[0], defaultStop(2), g.stops[1]] } : {}), 'color added');
  const remove = (k) => edit((g) => (g.stops.length > 2 ? { stops: g.stops.filter((_, j) => j !== k) } : {}), 'color removed');
  const focus = (q) => host.querySelector?.(q)?.focus?.(); // the panel is drawn again: the focus goes on from the new rows
  host.addEventListener('pointerdown', (e) => {
    const bar = e.target.closest('[data-sgrad-bar]'), pin = e.target.closest('.sp-gstop');
    if (!bar || e.button || !ctx.section()?.bgGradient) return;
    if (!pin) { e.preventDefault(); add(); return; }
    if (ctx.section().bgGradient.stops.length < 3) return;
    const k = Number(pin.dataset.spColor.slice(5)), q = bar.getBoundingClientRect();
    const up = (ev) => {
      removeEventListener('pointerup', up, true);
      if (Math.abs(ev.clientY - (q.top + q.height / 2)) < 40) return; // let go on the bar: a press, its popup opens
      ev.stopPropagation();
      remove(k);
    };
    addEventListener('pointerup', up, true);
  });
  // Delete or Backspace on a focused pin removes it when there are three, one undo step, and the focus goes to Add color.
  // With two the key does nothing: it never reaches the canvas, where it would remove the picked block.
  host.addEventListener('keydown', (e) => {
    const pin = e.target.closest?.('[data-sgrad-bar] .sp-gstop');
    if (!pin || (e.key !== 'Delete' && e.key !== 'Backspace') || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); e.stopPropagation();
    if ((ctx.section()?.bgGradient?.stops.length ?? 0) < 3) return;
    remove(Number(pin.dataset.spColor.slice(5)));
    focus('[data-sgrad-add]');
  });
  host.addEventListener('click', (e) => {
    if (e.target.closest('[data-sgrad-add]')) { add(); focus('[data-sp-color="grad:1"]'); return; } // the new middle pin
    const t = e.target.closest('[data-sgrad-type]');
    if (t) edit(() => ({ type: t.dataset.sgradType }), `type ${t.dataset.sgradType}`);
  });
  host.addEventListener('change', (e) => {
    if (!e.target.matches('[data-sgrad-angle]')) return;
    const a = angleOf(parseFloat(e.target.value));
    if (a == null) { e.target.value = ctx.section()?.bgGradient?.angle ?? GRAD_ANGLE; return; } // words: the box shows the angle again
    edit(() => ({ angle: a }), `angle ${a}`);
  });
}
