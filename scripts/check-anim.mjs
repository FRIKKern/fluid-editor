// The animation curves and the Animation editor's field names, in plain Node: every ease gives a
// number at each frame, a 0s Duration runs 0 ms, and each editor field has a name.
// Usage: node scripts/check-anim.mjs
import { EASES, curve, seconds, newAnimation } from '../app/src/animations.js';
import { animEditorHtml } from '../app/src/anim-panel.js';

let fails = 0, total = 0;
const is = (what, ok) => { total++; if (!ok) { fails++; console.log(`anim DIFF ${what}`); } };

for (const ease of EASES) for (const bounce of ['0', '1']) for (let i = 1; i <= 9; i++) {
  const t = i / 10, p = curve({ ease, bounce, duration: '0.5s', custom: '0.25, 0.1, 0.25, 1' }, t);
  is(`${ease} bounce ${bounce} at t ${t} is a number (${p})`, Number.isFinite(p));
}
is(`a 0s Duration runs 0 ms (${seconds({ duration: '0s' })})`, seconds({ duration: '0s' }) === 0);
is(`an empty Duration runs 400 ms (${seconds({ duration: '' })})`, seconds({ duration: '' }) === 400);

const html = animEditorHtml(newAnimation('hover'), 'End');
const inputs = [...html.matchAll(/<input\b[^>]*\bdata-afield="[^"]*"[^>]*>/g)].map((m) => m[0]);
const label = (tag) => /\baria-label="([^"]*)"/.exec(tag)?.[1] ?? '';
is('the End tab has fields', inputs.length > 0);
for (const tag of inputs) is(`field ${/data-afield="([^"]*)"/.exec(tag)[1]} has a name`, label(tag).trim() !== '');
for (const name of ['Opacity', 'Scale X']) is(`a field named ${name}`, inputs.some((tag) => label(tag) === name));

console.log(`check-anim: ${total - fails} of ${total} pass`);
if (fails || !total) process.exit(1);
