// What the Custom ease box reads (ours): four numbers, 'cubic-bezier(0.68, -0.6, 0.32, 1.6)' with or without spaces or a
// leading 0 (.42), or a CSS ease name, as { c: [x1, y1, x2, y2] }. An x is held to 0..1 and a y to -1..2, as a drag on the
// graph is, and then the answer says held: true. Anything else is null. easeCss writes the curve back as CSS.
export const EASE_NAMES = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};
const NUM = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
export function readEase(text) {
  const s = String(text ?? '').trim().replace(/;$/, '').trim().toLowerCase();
  if (Object.hasOwn(EASE_NAMES, s)) return { c: [...EASE_NAMES[s]] };
  const inner = /^(?:cubic-bezier\s*)?\(([^()]*)\)$/.exec(s)?.[1] ?? s;
  const parts = inner.split(',').map((p) => p.trim());
  if (parts.length !== 4 || !parts.every((p) => NUM.test(p))) return null;
  const raw = parts.map(Number), c = raw.map((v, i) => (i % 2 ? Math.min(2, Math.max(-1, v)) : Math.min(1, Math.max(0, v))));
  return c.some((v, i) => v !== raw[i]) ? { c, held: true } : { c };
}
export const easeCss = (c) => `cubic-bezier(${c.map(Number).join(', ')})`;
