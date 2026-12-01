// What the Custom ease box reads besides its own four numbers (ours): a pasted CSS curve, 'cubic-bezier(0.68, -0.6, 0.32,
// 1.6)', with or without spaces, a leading dot (.42) or the property around it, or a CSS ease name. An x is held to 0..1
// and a y to -1..2, as a drag on the graph is (anim-ease.js); held says one was. A text it cannot read is null.
export const EASE_NAMES = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};
const NAME = /^(?:[a-z-]*timing-function\s*:\s*)?([a-z-]+)\s*;?$/;
const BEZIER = /cubic-bezier\s*\(([^)]*)\)/;

export function readEase(text) {
  const t = String(text ?? '').trim().toLowerCase(), name = NAME.exec(t)?.[1];
  if (name && Object.hasOwn(EASE_NAMES, name)) return { c: [...EASE_NAMES[name]] };
  const parts = (BEZIER.exec(t)?.[1] ?? t).split(',').map((p) => p.trim());
  if (parts.length !== 4 || parts.some((p) => !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/.test(p))) return null;
  const raw = parts.map(Number), c = raw.map((v, i) => Math.min(i % 2 ? 2 : 1, Math.max(i % 2 ? -1 : 0, v)));
  return c.some((v, i) => v !== raw[i]) ? { c, held: true } : { c };
}

export const easeCss = (c) => `cubic-bezier(${c.join(', ')})`;
