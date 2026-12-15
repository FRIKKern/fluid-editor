// At pointer release the Text can still have its old rows. Check both moments
// against the same capture, including section height and each neighbour's area.
import { readFileSync } from 'node:fs';
import { drag } from '../../lib/cmux.mjs';
import { T3, loadText } from '../../lib/r2-width-replay.mjs';

const finding = (name) => JSON.parse(readFileSync(new URL(`../../../parity/findings/CAP-R2${name}.json`, import.meta.url)));
const area = (s) => s.split('/').map(Number);

export default async function ({ S, evalJs, pause, viewport, browser, groupCases }) {
  const resize = async (dx, check) => {
    const p = evalJs(S, `(() => {
      const frame = document.getElementById('site-frame'), q = frame.getBoundingClientRect();
      const r = frame.contentDocument.querySelector('.fe-block[data-block-id="t"]').getBoundingClientRect();
      return JSON.stringify([q.left + r.right, q.top + r.top + r.height / 2]);
    })()`);
    drag(S, p, [p[0] + dx, p[1]], { steps: 12, holdMs: 200 });
    for (const when of ['held', 'let go']) {
      if (when === 'let go') browser(S, 'press', 'Escape');
      await pause(150);
      check(when, evalJs(S, `(() => {
        const s = fe.model.sections[0];
        return JSON.stringify({ rows: s.rows.desktop, areas: Object.fromEntries(s.blocks.map(b => [b.id, b.layout.desktop.area.join('/')])) });
      })()`));
    }
  };

  for (const name of ['LEFTEDGE', 'SUM', 'NARROW1280']) {
    const { reads, steps } = finding(name);
    const walk = name === 'NARROW1280';
    const para = steps.find(x => x[0] === 'pasteMid')?.[3].replace(/<\/?p>/g, '');
    const html = walk ? `<p>Start of a l${para}ong text here</p>` : `<p>${T3}</p>`;
    for (const [i, [op, key]] of steps.entries()) {
      if (op !== 'read' || !/^R1 .* held$/.test(key)) continue;
      const id = key.slice(0, -5);
      if (!walk || id === 'R1 wider 1') {
        const start = reads[walk ? 'R1 pasted' : id + ' written'];
        viewport(S, start.section.frame[0], 1000); await pause(150);
        loadText(S, { html, desktop: area(start.areas?.[0][0] ?? start.stack[0].desktop),
          mobile: [1, 2, 3, 10], rows: { desktop: start.section.rows, mobile: 6 }, bp: 'desktop' });
      } else evalJs(S, "fe.select('s', 't')");
      const step = steps[i - 1];
      if (step[0] !== 'drag' || step[3] !== 'e') throw Error(`Missing east pull for ${key}`);
      await resize(step[4], (when, got) => {
        const want = reads[id + ' ' + when], text = want.areas?.[0][0] ?? want.stack[0].desktop;
        groupCases.push({ name: `R2 CAP-R2${name} ${id} ${when}`, diffs: [
          got.areas.t !== text && `Text: oracle ${text}, ours ${got.areas.t}`,
          got.rows !== want.section.rows && `rows: oracle ${want.section.rows}, ours ${got.rows}`,
        ].filter(Boolean) });
      });
    }
  }

  const { steps, reads } = finding('SHAREDSHRINK');
  const text = steps.find(x => x[0] === 'keysFast')[1], dx = steps.find(x => x[0] === 'drag' && x[3] === 'e')[4];
  viewport(S, 1600, 1000); await pause(150);
  for (const id of ['s1', 's2', 's3', 's4', 's5', 's6']) {
    const start = reads[`R1 ${id} start`].areas;
    const blocks = start.map(([desktop, phone], i) => {
      const a = area(desktop), layout = (area) => ({ area, z: i + 1, justify: 'flex-start', align: 'flex-start' });
      return { id: i ? 'b' + i : 't', ...(i ? { type: a[2] - a[0] === 1 ? 'line' : 'shape' } : { type: 'text', html: `<p>${text}</p>` }),
        layout: { desktop: layout(a), mobile: layout(area(phone)) } };
    });
    const rows = (bp) => Math.max(...blocks.map(b => b.layout[bp].area[2])) - 1;
    const section = { id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11,
      rows: { desktop: rows('desktop'), mobile: rows('mobile') }, blocks };
    evalJs(S, `fe.load({ version: 1, title: 't', sections: [${JSON.stringify(section)}] })`);
    await pause(200); evalJs(S, "fe.select('s', 't')");
    // s5 changes phone order at the drop. The untouched neighbours keep
    // their desktop areas until Escape, so follow those identities through it.
    const drop = reads[`R1 ${id} dropped`].areas;
    const ids = drop.map(([d], i) => i ? blocks[start.findIndex(([a]) => a === d)].id : 't');
    await resize(dx, (when, got) => {
      const want = when === 'held' ? drop : reads[`R1 ${id} let go`].areas;
      groupCases.push({ name: `R2 CAP-R2SHAREDSHRINK ${id} ${when}`, diffs: want.map(([d, p]) => {
        const k = ids[drop.findIndex(([, phone]) => phone === p)];
        return got.areas[k] !== d && `${k}: oracle ${d}, ours ${got.areas[k]}`;
      }).filter(Boolean) });
    });
  }
}
