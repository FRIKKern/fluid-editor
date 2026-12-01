// A Number field's Minimum, Maximum and Step (ours, inferred: not read on the oracle). Empty boxes mean no bound. With
// any of them set the published field is a number input with those as its min, max and step, so the arrow keys step by
// Step and the browser's validity names a value outside them; form-errors.js words that under the field:
// 'Guests must be 1 or more.', 'Guests must be 10 or less.', 'Guests must be a whole step of 0.5.'.
// With none set it stays the plain decimal text box it was.
import { escapeHtml as e } from './render.js';

export const NUMBER_BOUNDS = ['min', 'max', 'step'];
const NUM = /^-?(\d+|\d*\.\d+)$/;

// The view's rows, drawn with the view's own typed-box row.
export const numberRowsHtml = (f, line) => `${line('Minimum', 'min', 'No minimum', f.min)}${line('Maximum', 'max', 'No maximum', f.max)}${line('Step', 'step', 'Any', f.step)}`;

// The published input's type and bounds. Without a Step a bounded field takes any decimal.
export function numberInputAttrs(f) {
  if (!NUMBER_BOUNDS.some((k) => f[k] != null)) return ' type="text" inputmode="decimal"';
  const at = (k) => (f[k] != null ? ` ${k}="${e(f[k])}"` : '');
  return ` type="number" inputmode="decimal"${at('min')}${at('max')} step="${e(f.step ?? 'any')}"`;
}

// A typed bound: an empty box is no bound; a number is kept unless it is no number, a Step of 0 or less, or a Maximum
// under the Minimum (or a Minimum over the Maximum). A refused value is not written: false, and the box takes the old back.
export function writeNumberBound(f, key, v) {
  const s = String(v ?? '').trim();
  if (!s) { delete f[key]; return true; }
  if (!NUM.test(s)) return false;
  const n = Number(s), lo = key === 'min' ? n : Number(f.min ?? -Infinity), hi = key === 'max' ? n : Number(f.max ?? Infinity);
  if ((key === 'step' && n <= 0) || lo > hi) return false;
  f[key] = s;
  return true;
}
