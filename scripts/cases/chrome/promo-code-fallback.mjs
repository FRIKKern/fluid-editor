// scripts/cases/chrome/promo-code-fallback.mjs: a Promotional Pop-up's Copy code (promo-code.js) where the clipboard is
// missing or refuses: the code is selected, the button reads Selected and the status says to press Ctrl+C or Cmd+C, both
// back to Copy code and empty after two seconds; with the clipboard, Copied and 'Code copied'. A small stand-in DOM.
import { PROMO_CODE_SCRIPT } from '../../../app/src/promo-code.js';

const tick = () => new Promise((r) => setImmediate(r));

// Runs the button's onclick with a stub box; clipboard: undefined (none), 'ok' or 'refuse'.
async function press(clipboard) {
  const code = { textContent: 'SPRING20' }, status = { textContent: '' };
  const box = { querySelector: (q) => (q === '.fe-promo-code-text' ? code : q === '.fe-promo-code-status' ? status : null) };
  const btn = { textContent: 'Copy code', parentNode: box };
  const picked = [], put = [], timers = [];
  const range = { selectNodeContents: (n) => picked.push(n) };
  const document = { createRange: () => range };
  const sel = { removeAllRanges() {}, addRange: (r) => picked.push(r === range ? 'range' : r) };
  const navigator = clipboard === undefined ? {} : {
    clipboard: { writeText: (t) => { put.push(t); return clipboard === 'ok' ? Promise.resolve() : Promise.reject(new Error('refused')); } },
  };
  const setTimeout = (f, ms) => { timers.push([f, ms]); return timers.length; };
  const run = new Function('document', 'getSelection', 'navigator', 'setTimeout', 'clearTimeout', PROMO_CODE_SCRIPT);
  run.call(btn, document, () => sel, navigator, setTimeout, () => {});
  await tick(); await tick();
  const shown = [btn.textContent, status.textContent];
  const last = timers[timers.length - 1];
  if (last) last[0]();
  return { picked, put, shown, after: [btn.textContent, status.textContent], ms: last?.[1], code };
}

export default async ({ errors }) => {
  const hint = 'Code selected. Press Ctrl+C (Cmd+C on a Mac) to copy';
  for (const [what, clip] of [['no clipboard API', undefined], ['clipboard refused', 'refuse']]) {
    const r = await press(clip);
    const name = `Promo Copy code, ${what}`;
    if (r.picked[0] !== r.code || r.picked[1] !== 'range') errors.push(`${name}: want the code selected, got ${JSON.stringify(r.picked.map((p) => (p === r.code ? 'code' : p)))}`);
    if (r.shown[0] !== 'Selected' || r.shown[1] !== hint) errors.push(`${name}: want the button "Selected" and the status "${hint}", got ${JSON.stringify(r.shown)}`);
    if (r.ms !== 2000 || r.after[0] !== 'Copy code' || r.after[1] !== '') errors.push(`${name}: want Copy code and an empty status after 2000 ms, got ${JSON.stringify([r.ms, ...r.after])}`);
  }
  const r = await press('ok');
  if (JSON.stringify(r.put) !== '["SPRING20"]' || r.picked.length || r.shown[0] !== 'Copied' || r.shown[1] !== 'Code copied') errors.push(`Promo Copy code with the clipboard: want writeText('SPRING20'), no selection, Copied and "Code copied", got ${JSON.stringify({ put: r.put, picked: r.picked.length, shown: r.shown })}`);
};
