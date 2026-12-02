// A Shape gradient's stops and their places (ours): two or three colours, each at 0 to 100 per cent along the bar.
// b.gradient.stops keeps the colours in order and b.gradient.at their places, written once a stop is added or moved.
// A gradient without places is the two-stop one saved before and draws as it did: the first at 0, the last at 100.
export const safeStop = (c) => (/^[#\w(),.\s%-]+$/.test(String(c ?? '')) ? String(c) : '#000000');
const place = (v) => { const n = Math.round(Number(v)); return v !== '' && v != null && Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null; };
// [{ color, at }], in order; places never go back past the stop before.
export function stopsOf(g) {
  const cs = (g?.stops || []).slice(0, 3), n = Math.max(cs.length, 2), out = [];
  for (let i = 0; i < n; i++) out.push({ color: safeStop(cs[i]), at: Math.max(out[i - 1]?.at ?? 0, place(g?.at?.[i]) ?? Math.round((i * 100) / (n - 1))) });
  return out;
}
const back = (g, s) => ({ ...g, stops: s.map((x) => x.color), at: s.map((x) => x.at) });
const rgbOf = (c) => { const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c) || /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(c); return m && m.slice(1, 4).map((v) => (m[0][0] === '#' ? parseInt(v, 16) : Number(v))); };
const mix = (a, b) => { const x = rgbOf(a), y = rgbOf(b); return x && y ? `rgb(${x.map((v, k) => Math.round((v + y[k]) / 2)).join(', ')})` : a; };
// Add stop: a third stop halfway between the two, its colour between theirs.
export function addStop(g) {
  const s = stopsOf(g);
  return s.length >= 3 ? g : back(g, [s[0], { color: mix(s[0].color, s[1].color), at: Math.round((s[0].at + s[1].at) / 2) }, s[1]]);
}
// Two always stay.
export function removeStop(g, i) {
  const s = stopsOf(g);
  return s.length <= 2 ? g : back(g, s.filter((_, k) => k !== i));
}
// Stop i to a place: past another stop it swaps with it, so the order stays. { g, i } with its new index, or null when
// the place is words or the same.
export function moveStopAt(g, i, at) {
  const s = stopsOf(g), was = s[i]?.at, to = place(at);
  if (was == null || to == null || to === was) return null;
  const rest = s.filter((_, k) => k !== i);
  let j = rest.findIndex((x) => (to > was ? x.at > to : x.at >= to));
  if (j < 0) j = rest.length;
  rest.splice(j, 0, { ...s[i], at: to });
  return { g: back(g, rest), i: j };
}
export const moveStop = (g, i, at) => moveStopAt(g, i, at)?.g ?? g;
// The CSS stop list: as before for two stops without places, else each colour with its place.
export function stopsCss(g) {
  const s = stopsOf(g);
  return !Array.isArray(g?.at) && s.length === 2 ? `${s[0].color}, ${s[1].color}` : s.map((x) => `${x.color} ${x.at}%`).join(', ');
}
