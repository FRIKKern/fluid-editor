// scripts/cases/chrome/phone-stack-names-linear.mjs: Check Page's Phones rows (page-check-phone.js) and tap rows
// (phone-tap.js) on many blocks put on one phone place. For each block both copied the blocks before it
// (slice(0, k).find) and named the one it met with nameOf, which filtered the whole section for that block's number among
// its type: 40,000 Buttons on one place took seconds, and time grew with the square of the count. The blocks before are
// now read in place, and namerOf numbers the section's blocks in one pass. Every row reads as before: a seeded fuzz checks
// them, and the errors thrown, against the old reading kept below.
import * as tap from '../../../app/src/phone-tap.js';
import { phoneIssues } from '../../../app/src/page-check-phone.js';
import { sectionName } from '../../../app/src/section-outline.js';

const { tapIssues, tapSize, nameOf, TAP_MIN, TAP_GAP } = tap;
// namerOf is new; a tree without it names each block with nameOf, so the timings below show the old cost there.
const namerOf = tap.namerOf ?? ((s) => (b) => nameOf(s, b));

// The old reading, as it was, for the fuzz.
const PHONE_ROW = 24;
const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
function placeOf(block, section, width) {
  const a = block.layout?.mobile?.area;
  if (!a) return null;
  const g = num(section.gap), rg = num(section.rowGap ?? section.gap);
  const gutter = Math.max(0, width * 0.06 - g), cell = Math.max(0, (width - 2 * gutter - 9 * g) / 8);
  const track = (n) => (n === 1 || n === 10 ? gutter : cell);
  const xAt = (line) => { let x = 0; for (let n = 1; n < line; n++) x += track(n) + g; return x; };
  const [r0, c0, r1, c1] = a;
  const x = xAt(c0), w = Math.max(0, xAt(c1) - g - x);
  const y = (r0 - 1) * (PHONE_ROW + rg), h = Math.max(0, (r1 - r0) * (PHONE_ROW + rg) - rg);
  return { x, y, w, h };
}
function oldTapIssues(section, width = 375) {
  const out = new Map();
  const add = (b, what) => { if (!out.has(b.id)) out.set(b.id, []); out.get(b.id).push(what); };
  const shown = (section.blocks || []).filter((b) => tappable(b) && !b.layout?.mobile?.hidden && b.layout?.mobile?.area)
    .map((b) => ({ b, p: placeOf(b, section, width), size: tapSize(b, section, width) }))
    .sort((m, n) => m.p.y - n.p.y || m.p.x - n.p.x);
  shown.forEach(({ b, p, size }, k) => {
    if (size.w < TAP_MIN || size.h < TAP_MIN) add(b, `Too small to tap on phones (${Math.round(size.w)} x ${Math.round(size.h)} px)`);
    const near = shown.slice(0, k).find((o) => {
      const dx = Math.max(0, o.p.x - (p.x + p.w), p.x - (o.p.x + o.p.w)), dy = Math.max(0, o.p.y - (p.y + p.h), p.y - (o.p.y + o.p.h));
      return Math.hypot(dx, dy) < TAP_GAP;
    });
    if (near) add(b, `Too close to ${nameOf(section, near.b)} to tap`);
  });
  return out;
}
const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const over = (a, b) => !!a && !!b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
function oldPhoneIssues(model, words, width = 375) {
  const out = [];
  for (const s of model.sections || []) {
    let where = null;
    const row = (b, what) => out.push({ sid: s.id, bid: b.id, what, where: where ??= sectionName(s, words), block: kind(b), tab: null, field: null, view: 'mobile' });
    const blocks = [...(s.blocks || [])].filter((b) => b.layout?.mobile).sort((a, b) => {
      const p = a.layout.mobile.area || [0, 0], q = b.layout.mobile.area || [0, 0];
      return p[0] - q[0] || p[1] - q[1];
    });
    const rows = s.rows?.mobile, taps = oldTapIssues(s, width);
    blocks.forEach((b, k) => {
      const m = b.layout.mobile, d = b.layout.desktop || {};
      if (m.hidden && d.hidden) { row(b, 'Hidden in both views'); return; }
      if (m.hidden || !m.area) return;
      const hit = blocks.slice(0, k).find((o) => !o.layout.mobile.hidden && over(o.layout.mobile.area, m.area) && !over(o.layout.desktop?.area, d.area));
      if (hit) row(b, `Overlaps ${nameOf(s, hit)} on phones`);
      if (rows && m.area[2] > rows + 1) row(b, 'Cut off on phones');
      for (const what of taps.get(b.id) || []) row(b, what);
    });
  }
  return out;
}

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`phone stack names linear: ${what}: got ${String(got).slice(0, 300)}, want ${String(want).slice(0, 300)}`); };
  const fast = (what, budget, run) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > budget) errors.push(`phone stack names linear: ${what} took ${Math.round(ms)} ms (budget ${budget} ms)`);
    return got;
  };
  const words = () => '';

  // 40,000 Buttons on one phone place, each at its own desktop place: every one after the first is too close to Button 1,
  // and overlaps it on phones only. The place is big enough to tap.
  {
    const n = 40000;
    const sec = { id: 's1', name: 'Stack', blocks: Array.from({ length: n }, (_, i) => ({ id: `b${i}`, type: 'button',
      layout: { mobile: { area: [1, 2, 3, 4] }, desktop: { area: [1 + 2 * i, 1, 2 + 2 * i, 2] } } })) };
    const taps = fast('tap rows, 40,000 Buttons on one phone place', 1000, () => tapIssues(sec));
    same('tap rows: one for each Button after the first', taps.size, n - 1);
    same('Button 1 has none', taps.has('b0'), false);
    same('the last is too close to Button 1', JSON.stringify(taps.get(`b${n - 1}`)), JSON.stringify(['Too close to Button 1 to tap']));
    const rows = fast('Phones rows, 40,000 Buttons on one phone place', 1500, () => phoneIssues({ sections: [sec] }, words));
    same('Phones rows: each Button after the first overlaps and is too close', rows.length, 2 * (n - 1));
    same('the last Button overlaps Button 1', rows.filter((r) => r.bid === `b${n - 1}`).map((r) => r.what).join(' | '),
      'Overlaps Button 1 on phones | Too close to Button 1 to tap');
    // Images and Social Links between them: each is named by its number among its own type.
    const mixed = { ...sec, blocks: sec.blocks.map((b, i) => ({ ...b, type: ['button', 'image', 'social'][i % 3], href: 'x' })) };
    mixed.blocks.unshift({ id: 'first', type: 'image', href: 'x', layout: { mobile: { area: [1, 2, 3, 4] }, desktop: { area: [0, 0, 0, 0] } } });
    const mixedRows = fast('Phones rows, 40,001 mixed blocks on one phone place', 1500, () => phoneIssues({ sections: [mixed] }, words));
    same('mixed: every block after the first overlaps Image 1', mixedRows.filter((r) => r.what === 'Overlaps Image 1 on phones').length, n);
    const namer = namerOf(mixed);
    const names = fast('namerOf, 40,001 names', 500, () => mixed.blocks.map(namer));
    same('namerOf: the last block is Button 13334', names.at(-1), 'Button 13334');
    same('namerOf: the one before is Social 13333', names.at(-2), 'Social 13333');
    same('namerOf: the image after the first is Image 2', names[2], 'Image 2');
  }

  // As before on random sections: types (with odd ones: none, 0, 5, NaN), names, the same block twice, hidden ones,
  // stacks, overlaps on desktop too, gaps, phone widths. What each throws is part of the result.
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const area = () => {
    if (rnd() < 0.05) return pick([undefined, null, [], [1, 1], [NaN, 1, 2, 3], [1, 1, 1, 1]]);
    const r0 = 1 + Math.floor(rnd() * 6), c0 = 1 + Math.floor(rnd() * 9);
    return [r0, c0, r0 + 1 + Math.floor(rnd() * 3), Math.min(11, c0 + 1 + Math.floor(rnd() * 4))];
  };
  const TYPES = ['button', 'button', 'image', 'image', 'social', 'social', 'text', 'stack', '', undefined, 'Button', NaN, 0, 5];
  const run = (f) => {
    try { return `ok ${JSON.stringify(f(), (_, v) => (v instanceof Map ? [...v] : v))}`; } catch (e) { return `${e?.constructor?.name}: ${e?.message}`; }
  };
  let cases = 0;
  for (let c = 0; c < 3000; c++) {
    const pool = Array.from({ length: Math.floor(rnd() * 9) }, (_, i) => {
      const b = { id: `b${i % 5}`, type: pick(TYPES) };
      if (rnd() < 0.2) b.name = pick(['Hero', '', 'Buy']);
      if (rnd() < 0.6) b.href = pick(['', ' ', 'https://x']);
      if (rnd() < 0.15) b.buttonStyle = pick(['secondary', 'tertiary', 'odd']);
      if (rnd() < 0.95) {
        b.layout = { mobile: { area: area() } };
        if (rnd() < 0.15) b.layout.mobile.hidden = true;
        if (rnd() < 0.7) b.layout.desktop = { area: rnd() < 0.3 ? b.layout.mobile.area : area() };
        if (b.layout.desktop && rnd() < 0.15) b.layout.desktop.hidden = true;
      }
      return b;
    });
    const blocks = pool.slice();
    if (pool.length && rnd() < 0.2) blocks.splice(Math.floor(rnd() * blocks.length), 0, pick(pool)); // the same block twice
    const sec = { id: 's', name: 'S', blocks };
    if (rnd() < 0.3) sec.gap = pick([0, 8, 24, '12', 'x']);
    if (rnd() < 0.2) sec.rowGap = pick([0, 16]);
    if (rnd() < 0.5) sec.rows = { mobile: Math.floor(rnd() * 8) };
    const width = pick([375, 320, 414, 0]);
    same(`tap rows, case ${c}`, run(() => tapIssues(sec, width)), run(() => oldTapIssues(sec, width)));
    same(`Phones rows, case ${c}`, run(() => phoneIssues({ sections: [sec] }, words, width)), run(() => oldPhoneIssues({ sections: [sec] }, words, width)));
    const namer = namerOf(sec);
    for (const b of [...blocks, { id: 'out', type: 'button' }]) same(`namerOf, case ${c}`, run(() => namer(b)), run(() => nameOf(sec, b)));
    cases++;
  }
  same('fuzz cases run', cases, 3000);
};
