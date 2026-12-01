// A published Line or Bar Chart heard (ours, as screen-reader chart sonification; not on the oracle). S on the focused plot
// plays each shown series as a short melody: one 0.15 s tone per column, higher for a larger value (220 to 880 Hz across
// the plot's shown values, an even step on a log scale), a soft click for a missing value, series one after another with
// a short gap, each named first in the plot's polite line ('Sales, rising'). Space or S again stops, as does leaving the plot.
// While it plays the column's mark is outlined and labelled as the arrow keys do (chart-keys.js). Series hidden from the
// legend and columns left out of a zoom are display none, so they are skipped. Pie Charts are left alone. A browser
// without Web Audio says 'Sound is not available'. Nothing plays without a key press. It runs on the page as source
// (chart-keys.js appends it), so each function reads only its arguments.

// The notes for a series: a tone per value, or a click where there is none. min and max are the plot's value range.
export function melodyOf(values, min, max) {
  return values.map((v) => {
    if (v === null || v === undefined || v === '' || !Number.isFinite(+v)) return { click: true, hz: 0, dur: 0.15 };
    const t = max > min ? Math.min(1, Math.max(0, (+v - min) / (max - min))) : 0.5;
    return { click: false, hz: +(220 * 4 ** t).toFixed(2), dur: 0.15 };
  });
}
// One value's pitch in Hz.
export function toneOf(value, min, max) {
  return melodyOf([value], min, max)[0].hz;
}

export function bindChartSound(doc, melody, parts) {
  const win = doc.defaultView;
  if (win.__chartSound) return;
  win.__chartSound = true;
  const GAP = 0.4;
  let now = null;
  const shown = (m) => win.getComputedStyle(m).display !== 'none';
  const words = (m) => m.dataset.tip ?? m.querySelector(':scope > title')?.textContent ?? '';
  const valueOf = (m) => {
    const raw = m.classList.contains('fe-chart-point') ? m.dataset.v : words(m).split(': ').at(-1).replace(/[^\d.eE+-]/g, '');
    return raw === undefined || raw === '' || !Number.isFinite(Number(raw)) ? null : Number(raw);
  };
  const plain = (m) => { m.style.stroke = ''; m.style.strokeWidth = ''; };
  const stop = () => {
    if (!now) return;
    const { ctx, timers, plot } = now;
    now = null;
    timers.forEach((t) => win.clearTimeout(t));
    ctx.close?.();
    if (plot.__soundMark) { plain(plot.__soundMark); plot.__soundMark = null; }
    const tip = plot.querySelector(':scope > .fe-chart-tip');
    if (tip) tip.hidden = true;
  };
  const play = (plot, svg) => {
    const { tip, live } = parts(doc, plot);
    const C = win.AudioContext || win.webkitAudioContext;
    if (!C) { live.textContent = 'Sound is not available'; return; }
    const series = new Map();
    for (const m of svg.querySelectorAll('.fe-chart-bar[data-series], .fe-chart-point[data-series]')) {
      if (!shown(m)) continue;
      const k = +m.dataset.series;
      if (!series.has(k)) series.set(k, []);
      series.get(k).push(m);
    }
    if (!series.size) return;
    const all = [...series.values()].flat().map(valueOf).filter((v) => v !== null);
    const min = Math.min(...all), max = Math.max(...all);
    const lis = [...(plot.closest('.fe-chart')?.parentElement?.querySelectorAll('.chart-block-legend li') ?? [])];
    const ctx = new C(), timers = [];
    now = { ctx, timers, plot };
    const mark = (m) => {
      if (plot.__soundMark) plain(plot.__soundMark);
      plot.__soundMark = m;
      m.style.stroke = 'currentColor';
      m.style.strokeWidth = '2';
      const p = plot.getBoundingClientRect(), r = m.getBoundingClientRect();
      tip.textContent = words(m);
      tip.style.left = `${r.left - p.left + r.width / 2}px`;
      tip.style.top = `${r.top - p.top}px`;
      tip.hidden = false;
    };
    const later = (s, f) => timers.push(win.setTimeout(f, s * 1000));
    let at = 0.05;
    for (const [k, ms] of [...series.entries()].sort((a, b) => a[0] - b[0])) {
      const vs = ms.map(valueOf), filled = vs.filter((v) => v !== null);
      const name = lis[k]?.textContent.trim() || ms[0].dataset.name || `Series ${k + 1}`;
      const way = filled.length < 2 || filled.at(-1) === filled[0] ? 'level' : filled.at(-1) > filled[0] ? 'rising' : 'falling';
      later(at, () => { live.textContent = `${name}, ${way}`; });
      at += 0.6;
      melody(vs, min, max).forEach((n, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + at, len = n.click ? 0.02 : n.dur;
        o.type = n.click ? 'square' : 'sine';
        o.frequency.value = n.click ? 1200 : n.hz;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(n.click ? 0.05 : 0.2, t0 + 0.005);
        g.gain.linearRampToValueAtTime(0, t0 + len - 0.005);
        o.connect(g).connect(ctx.destination);
        o.start(t0);
        o.stop(t0 + len);
        const m = ms[i];
        later(at, () => mark(m));
        at += n.dur;
      });
      at += GAP;
    }
    later(at, stop);
  };
  doc.addEventListener('keydown', (e) => {
    const plot = e.target.closest?.('.fe-chart-plot');
    if (!plot || e.target !== plot || e.altKey || e.ctrlKey || e.metaKey) return;
    const svg = plot.querySelector(':scope > svg');
    if (!svg || svg.classList.contains('fe-chart-pie')) return;
    const s = e.key === 's' || e.key === 'S';
    if (!s && !(e.key === ' ' && now?.plot === plot)) return;
    e.preventDefault();
    if (now?.plot === plot) { stop(); return; }
    stop();
    if (s) play(plot, svg);
  });
  doc.addEventListener('focusout', (e) => { if (now && e.target === now.plot) stop(); });
}
